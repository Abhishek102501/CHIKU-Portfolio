// The calendar event is the booking. Its private properties also record which follow-up steps are done,
// which is what makes a retry safe on a serverless host with no database of its own.
import { calendar as calendarApi } from '@googleapis/calendar';
import { callGoogle, clientOptions } from './googleAuth.js';
import { settings } from './config.js';

const SOURCE = 'chiku';
let api;
const events = () => (api ??= calendarApi({ version: 'v3', ...clientOptions() })).events;
const where = () => ({ calendarId: settings().calendarId });
const iso = (ms) => new Date(ms).toISOString();

const toBooking = (e) => ({
  eventId: e.id, cancelled: e.status === 'cancelled', invited: !!e.attendees?.length, created: e.created ?? '',
  start: Date.parse(e.start?.dateTime ?? 0), end: Date.parse(e.end?.dateTime ?? 0),
  meetLink: e.hangoutLink ?? e.conferenceData?.entryPoints?.find((p) => p.entryPointType === 'video')?.uri ?? null,
  meetPending: e.conferenceData?.createRequest?.status?.statusCode === 'pending',
  props: e.extendedProperties?.private ?? {},
});

async function list(query) {
  const all = []; let pageToken, timeZone;
  do {
    const d = await callGoogle('calendar list', () => events().list({ ...where(), singleEvents: true, maxResults: 250, pageToken, ...query }));
    all.push(...(d.items ?? [])); pageToken = d.nextPageToken; timeZone = d.timeZone;
  } while (pageToken);
  return { items: all.filter((e) => e.status !== 'cancelled'), timeZone };
}

/** [start, end] of timed busy events between two instants. All-day reminders (date, no dateTime)
 *  and free/transparent events never block a slot; a daily all-day practice block must not hide
 *  every weekday. Only a timed, opaque event the host has not declined counts as busy. */
export async function busy(from, to, ignoreId) {
  const { items } = await list({ timeMin: iso(from), timeMax: iso(to) });
  return items.filter((e) => e.id !== ignoreId && e.start?.dateTime && e.end?.dateTime && e.transparency !== 'transparent' && !e.attendees?.some((a) => a.self && a.responseStatus === 'declined'))
    .map((e) => ({ id: e.id, start: Date.parse(e.start.dateTime), end: Date.parse(e.end.dateTime), created: e.created ?? '', ours: e.extendedProperties?.private?.source === SOURCE }));
}

export async function upcoming() {
  const { items } = await list({ timeMin: iso(Date.now()), privateExtendedProperty: [`source=${SOURCE}`] });
  return items.map(toBooking);
}

export async function find(eventId) {
  try { return toBooking(await callGoogle('calendar get', () => events().get({ ...where(), eventId }))); } catch (e) { if (e.code === 'not_found') return null; throw e; }
}

/** Reserves the time and asks for a Meet link. The visitor is not notified yet. */
export async function reserve(b) {
  const { hostName, rules } = settings();
  return toBooking(await callGoogle('calendar insert', () => events().insert({
    ...where(), conferenceDataVersion: 1, sendUpdates: 'none',
    requestBody: {
      id: b.eventId, summary: `${b.name}${b.company ? ` (${b.company})` : ''} and ${hostName}`,
      description: `Purpose: ${b.purpose}\nBooking ID: ${b.bookingId}\n\nBooked through CHIKU, the portfolio's AI sidekick.`,
      start: { dateTime: iso(b.start), timeZone: rules.timeZone }, end: { dateTime: iso(b.end), timeZone: rules.timeZone },
      guestsCanInviteOthers: false,
      extendedProperties: { private: { source: SOURCE, visitor: b.email, bookingId: b.bookingId } },
      conferenceData: { createRequest: { requestId: b.eventId, conferenceSolutionKey: { type: 'hangoutsMeet' } } },
    },
  })));
}

/** Adds the visitor as a guest; Google sends the calendar invitation. */
export const invite = async (b) => toBooking(await callGoogle('calendar invite', () => events().patch({
  ...where(), eventId: b.eventId, sendUpdates: 'all', requestBody: { attendees: [{ email: b.email, displayName: b.name }] },
})));

export const saveProgress = async (eventId, props) => toBooking(await callGoogle('calendar progress', () => events().patch({
  ...where(), eventId, sendUpdates: 'none', requestBody: { extendedProperties: { private: props } },
})));

export async function cancel(eventId, notify = true) {
  try { await callGoogle('calendar cancel', () => events().delete({ ...where(), eventId, sendUpdates: notify ? 'all' : 'none' })); } catch (e) { if (e.code !== 'not_found') throw e; }
}
