// What a booking is, start to finish. Order matters: the calendar event comes first and decides whether
// the meeting exists. Document, sheet and email follow; each is recorded on the event when it succeeds,
// so running the same request again finishes only what is missing and never books twice.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { candidateDays, dateIn, formatDate, formatTime, validateBooking } from '../../src/companion/booking/rules.js';
import { BookingError, bookingMode, settings } from './config.js';
import * as mock from './mockServices.js';
import * as calendarService from './calendarService.js';
import * as sheetsService from './sheetsService.js';
import * as docsService from './docsService.js';
import * as gmailService from './gmailService.js';

const services = () => (bookingMode() === 'google' ? { calendar: calendarService, sheets: sheetsService, docs: docsService, gmail: gmailService } : mock);
const testSecret = randomBytes(32).toString('hex');
const mac = (text) => createHmac('sha256', process.env.BOOKING_SECRET || testSecret).update(text).digest();

// The token lets whoever booked, and nobody else, look the booking up or cancel it.
const tokenFor = (eventId) => `${eventId}.${mac(`manage:${eventId}`).toString('base64url')}`;
function eventFrom(token) {
  const [eventId, given = ''] = typeof token === 'string' && token.length < 200 ? token.split('.') : [''];
  const a = Buffer.from(given, 'base64url'), b = mac(`manage:${eventId}`);
  if (a.length !== b.length || !timingSafeEqual(a, b)) throw new BookingError('not_found', 404);
  return eventId;
}

export async function availability() {
  const { rules } = settings(), ms = rules.duration * 6e4, days = candidateDays(Date.now(), rules), all = Object.values(days).flat();
  if (all.length) {
    const blocked = await services().calendar.busy(all[0], all.at(-1) + ms);
    for (const [date, slots] of Object.entries(days)) {
      days[date] = slots.filter((s) => !blocked.some((e) => s < e.end && s + ms > e.start));
      if (!days[date].length) delete days[date];
    }
  }
  return { mode: bookingMode(), timeZone: rules.timeZone, duration: rules.duration, days };
}

const running = new Map(); // a double click shares one run

export function book(input) {
  if (input?.website) throw new BookingError('invalid', 400); // hidden field that only bots fill in
  if (typeof input?.requestId !== 'string' || !/^[\w-]{16,64}$/.test(input.requestId)) throw new BookingError('invalid', 400);
  const { details, errors } = validateBooking(input);
  if (Object.keys(errors).length) throw new BookingError('invalid', 422, { fields: errors });
  const id = mac(`booking:${input.requestId}`).toString('hex'); // same request, same event id
  const eventId = `chiku${id.slice(0, 32)}`;
  if (!running.has(eventId)) running.set(eventId, run({ ...details, eventId, bookingId: `CHK-${id.slice(0, 8).toUpperCase()}` }).finally(() => running.delete(eventId)));
  return running.get(eventId);
}

async function run(b) {
  const s = services(), { rules } = settings(), ms = rules.duration * 6e4;
  let event = await s.calendar.find(b.eventId);
  if (event?.cancelled) throw new BookingError('cancelled', 409);
  if (event && (event.props.visitor !== b.email || event.start !== b.start)) throw new BookingError('invalid', 400);
  if (!event) event = await reserve(s, b, rules, ms);

  // From here the meeting exists. Nothing below may turn it into an error.
  const soft = async (fn) => { try { return await fn(); } catch (e) { if (!(e instanceof BookingError)) console.error('[booking] follow-up failed:', e.name, e.message); return null; } };
  if (!event.invited) event = (await soft(() => s.calendar.invite(b))) ?? event;
  if (event.meetPending || (!event.meetLink && bookingMode() === 'google')) { await new Promise((r) => setTimeout(r, 900)); event = (await soft(() => s.calendar.find(b.eventId))) ?? event; }

  const progress = { ...event.props };
  const save = (props) => { Object.assign(progress, props); return soft(() => s.calendar.saveProgress(b.eventId, progress)); };
  const full = { ...b, end: b.start + ms, meetLink: event.meetLink, ...describe(b.start, ms, rules) };

  if (progress.doc !== 'done') {
    if (!progress.docId) { const id = await soft(() => s.docs.create(full)); if (id) await save({ docId: id }); }
    if (progress.docId && (await soft(async () => { await s.docs.fill(progress.docId, full); return true; }))) await save({ doc: 'done' });
  }
  full.docId = progress.docId;
  if (progress.doc === 'done' && settings().shareDocument && progress.docShared !== 'yes' && (await soft(async () => { await s.docs.shareWith(progress.docId, b.email); return true; }))) await save({ docShared: 'yes' });
  full.docUrl = progress.docShared === 'yes' ? s.docs.documentUrl(progress.docId) : null;

  if (progress.sheet !== 'done' && sheetReady() && (await soft(async () => { await s.sheets.record(full); return true; }))) await save({ sheet: 'done' });

  // Marked before sending: if the outcome is ever unknown, a retry reports that instead of emailing twice.
  if (!progress.email || progress.email === 'failed') {
    await save({ email: 'sending' });
    await save({ email: (await soft(async () => { await s.gmail.send(full); return true; })) ? 'sent' : 'failed' });
  }
  return present({ ...event, props: progress });
}

const sheetReady = () => bookingMode() === 'mock' || !!settings().sheetId;

async function reserve(s, b, rules, ms) {
  if (!candidateDays(Date.now(), rules)[dateIn(b.start, rules.timeZone)]?.includes(b.start)) throw new BookingError('slot_taken', 409);
  const [blocked, future] = await Promise.all([s.calendar.busy(b.start, b.start + ms), s.calendar.upcoming()]);
  if (blocked.length) throw new BookingError('slot_taken', 409);
  if (future.some((e) => e.props.visitor === b.email)) throw new BookingError('already_booked', 409);
  if (future.length >= settings().maxUpcoming) throw new BookingError('fully_booked', 409);
  let event;
  try { event = await s.calendar.reserve({ ...b, end: b.start + ms }); } catch (e) {
    if (e.code !== 'exists') throw e;
    return s.calendar.find(b.eventId); // an earlier attempt got through after all
  }
  // Two people can pass the check at the same moment. The earlier event keeps the time; the later one is undone unseen.
  const rivals = await s.calendar.busy(b.start, b.start + ms, b.eventId).catch(() => []);
  if (rivals.some((r) => !r.ours || r.created < event.created || (r.created === event.created && r.id < event.eventId))) {
    await s.calendar.cancel(b.eventId, false);
    throw new BookingError('slot_taken', 409);
  }
  return event;
}

const describe = (start, ms, rules) => ({ dateText: formatDate(start, rules.timeZone), timeText: `${formatTime(start, rules.timeZone)} to ${formatTime(start + ms, rules.timeZone)}`, timeZone: `${rules.timeZone} (IST)` });

function present(e) {
  const p = e.props, step = (v) => (v === 'done' || v === 'sent' ? 'done' : v === 'sending' ? 'unknown' : 'failed');
  return {
    status: e.cancelled ? 'cancelled' : 'confirmed', test: bookingMode() === 'mock', bookingId: p.bookingId, start: e.start, end: e.end, meetLink: e.meetLink,
    document: { status: step(p.doc), url: p.docShared === 'yes' ? services().docs.documentUrl(p.docId) : null },
    record: { status: sheetReady() ? step(p.sheet) : 'off' }, email: { status: step(p.email) }, token: tokenFor(e.eventId),
  };
}

async function load(bookingId, token) {
  const event = await services().calendar.find(eventFrom(token));
  if (!event || event.props.bookingId !== bookingId) throw new BookingError('not_found', 404);
  return event;
}
export const status = async (bookingId, token) => present(await load(bookingId, token));

export async function cancel(bookingId, token) {
  const s = services(), event = await load(bookingId, token);
  if (event.cancelled) return present(event);
  if (event.start < Date.now()) throw new BookingError('too_late', 409);
  await s.calendar.cancel(event.eventId); // Google emails the guest
  await Promise.allSettled([sheetReady() && s.sheets.setStatus(bookingId, 'Cancelled'), event.props.docId && s.docs.markCancelled(event.props.docId)]);
  return present({ ...event, cancelled: true });
}
