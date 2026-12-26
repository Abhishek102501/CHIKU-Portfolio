import * as bookings from './bookingService.js';
import { BookingError, bookingMode } from './config.js';

const token = (req) => req.get('x-booking-token');

export async function getAvailability(req, res) { res.json(bookingMode() === 'unavailable' ? { mode: 'unavailable' } : await bookings.availability()); }
export async function createBooking(req, res) { res.status(201).json(await bookings.book(req.body)); }
export async function getStatus(req, res) { res.json(await bookings.status(req.params.id, token(req))); }
export async function cancelBooking(req, res) { res.json(await bookings.cancel(req.params.id, token(req))); }

export function requireSetup(req, res, next) { next(bookingMode() === 'unavailable' ? new BookingError('unavailable', 503) : undefined); }

// eslint-disable-next-line no-unused-vars -- Express recognises error handlers by their four arguments
export function handleError(err, req, res, next) {
  if (err instanceof BookingError) return res.status(err.status).json({ error: err.code, ...err.extra });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'too_large' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'invalid' });
  console.error('[booking] unexpected:', err.name, err.message);
  return res.status(500).json({ error: 'server_error' });
}
