// Booking rules shared by the interface and the server. The server re-checks every one of them.
export const bookingRules = {
  timeZone: 'Asia/Kolkata',
  days: [1, 2, 3, 4, 5], // 0 = Sunday
  start: '10:00', end: '18:00',
  slotStep: 30, // minutes between start times
  duration: 30, // minutes; BOOKING_DURATION_MINUTES on the server overrides it
  minNoticeHours: 12,
  maxDaysAhead: 30,
};

const parts = (ms, timeZone) => Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(ms).map((p) => [p.type, p.value]));
/** Calendar date (YYYY-MM-DD) of an instant in a zone. */
export const dateIn = (ms, zone) => { const p = parts(ms, zone); return `${p.year}-${p.month}-${p.day}`; };
const offset = (ms, zone) => { const p = parts(ms, zone); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000; };
/** Instant of a wall-clock time in a zone. Runs twice so daylight-saving changes resolve correctly. */
export function zonedToUtc(date, time, zone) {
  const wall = Date.parse(`${date}T${time}:00Z`);
  return wall - offset(wall - offset(wall, zone), zone);
}
export const addDays = (date, n) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const weekday = (date) => new Date(`${date}T00:00:00Z`).getUTCDay();

/** Every allowed start time (ms), by date, before looking at the calendar. */
export function candidateDays(now = Date.now(), rules = bookingRules) {
  const earliest = now + rules.minNoticeHours * 36e5, days = {}, today = dateIn(now, rules.timeZone);
  for (let i = 0; i <= rules.maxDaysAhead; i++) {
    const date = addDays(today, i);
    if (!rules.days.includes(weekday(date))) continue;
    const close = zonedToUtc(date, rules.end, rules.timeZone), slots = [];
    for (let t = zonedToUtc(date, rules.start, rules.timeZone); t + rules.duration * 6e4 <= close; t += rules.slotStep * 6e4) if (t >= earliest) slots.push(t);
    if (slots.length) days[date] = slots;
  }
  return days;
}

const format = (options) => (ms, zone = bookingRules.timeZone) => new Intl.DateTimeFormat('en-GB', { timeZone: zone, ...options }).format(ms);
export const formatDate = format({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const formatTime = format({ hour: 'numeric', minute: '2-digit', hour12: true });

const plain = (v) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e<>]+/g, ' ').replace(/\s+/g, ' ').trim() : '');
const LINK = /https?:|www\.|\b[\w-]+\.(com|net|org|io|ru|xyz|top|link|info)\b/i;

const CHECKS = {
  name: (v) => (v.length < 2 || v.length > 80 ? 'Enter your name.' : LINK.test(v) ? 'Use a name without links.' : null),
  email: (v) => (v.length > 254 || !/^[a-z0-9._%+-]+@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(v) ? 'Enter a valid email, like name@example.com.' : null),
  company: (v) => (v.length > 100 ? 'Keep this under 100 characters.' : /https?:|www\./i.test(v) ? 'Just the name, without a link.' : null), // optional
  purpose: (v) => (v.length < 3 ? 'Say briefly what it is about.' : v.length > 300 ? 'Keep this under 300 characters.' : LINK.test(v) ? 'Leave links out. You can share them in the meeting.' : null),
};
export const clean = (field, value) => (field === 'email' ? plain(value).toLowerCase() : plain(value));
export const checkField = (field, value) => CHECKS[field]?.(clean(field, value)) ?? null;

/** Returns { details, errors }. `errors` maps a field to a message; empty means valid. */
export function validateBooking(input) {
  const details = { start: Number(input?.start) }, errors = {};
  for (const f of Object.keys(CHECKS)) { details[f] = clean(f, input?.[f]); const e = checkField(f, input?.[f]); if (e) errors[f] = e; }
  if (!Number.isSafeInteger(details.start) || details.start <= 0) errors.start = 'Choose a time.';
  return { details, errors };
}
