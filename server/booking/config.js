import { profile } from '../../src/companion/knowledge.js';
import { bookingRules } from '../../src/companion/booking/rules.js';

const env = (k) => process.env[k]?.trim() || '';

/** google: real bookings. mock: labelled test data in memory. unavailable: live site that is not set up yet. */
export function bookingMode() {
  if (['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REFRESH_TOKEN', 'BOOKING_SECRET'].every(env)) return 'google';
  if (env('VERCEL_ENV') === 'production' || env('NODE_ENV') === 'production') return 'unavailable';
  return !env('VERCEL') || env('BOOKING_MODE') === 'mock' ? 'mock' : 'unavailable';
}

export const settings = () => ({
  hostName: env('BOOKING_HOST_NAME') || profile.name,
  hostEmail: env('BOOKING_HOST_EMAIL') || profile.email,
  calendarId: env('GOOGLE_CALENDAR_ID') || 'primary',
  sheetId: env('GOOGLE_SHEET_ID'),
  shareDocument: env('BOOKING_SHARE_DOCUMENT') === 'true',
  origins: env('BOOKING_ALLOWED_ORIGINS').split(',').map((o) => o.trim().replace(/\/$/, '')).filter(Boolean),
  maxUpcoming: Number(env('BOOKING_MAX_UPCOMING')) || 20,
  rules: { ...bookingRules, duration: Math.min(Math.max(Number(env('BOOKING_DURATION_MINUTES')) || bookingRules.duration, 10), 180) },
});

/** An expected problem with a code the interface understands. Anything else is a 500. */
export class BookingError extends Error {
  constructor(code, status = 502, extra) { super(code); Object.assign(this, { code, status, extra }); }
}
