import express from 'express';
import { BookingError, settings } from './config.js';
import { cancelBooking, createBooking, getAvailability, getStatus, handleError, requireSetup } from './bookingController.js';

// Counts per server instance: slows abuse. The per-email and total limits in bookingService hold everywhere.
function limit(max, minutes) {
  const seen = new Map();
  return (req, res, next) => {
    const now = Date.now(), recent = (seen.get(req.ip) ?? []).filter((t) => now - t < minutes * 6e4);
    if (seen.size > 5000) seen.clear();
    seen.set(req.ip, [...recent, now]);
    next(recent.length >= max ? new BookingError('rate_limited', 429) : undefined);
  };
}

// Same site by default. BOOKING_ALLOWED_ORIGINS adds others if the API is hosted apart from the site.
function trustedOrigin(req, res, next) {
  const origin = req.get('origin');
  res.set({ 'Cache-Control': 'no-store', Vary: 'Origin' });
  if (!origin) return next();
  let same = false;
  try { same = new URL(origin).host === req.get('host'); } catch { /* malformed */ }
  if (!same && !settings().origins.includes(origin)) return next(new BookingError('forbidden', 403));
  if (!same) res.set({ 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'Content-Type, X-Booking-Token', 'Access-Control-Allow-Methods': 'GET, POST' });
  return req.method === 'OPTIONS' ? res.sendStatus(204) : next();
}

const routes = express.Router();
routes.use(trustedOrigin);
routes.get('/availability', limit(40, 1), getAvailability);
routes.post('/create', limit(8, 10), requireSetup, express.json({ limit: '8kb' }), createBooking);
routes.get('/status/:id', limit(30, 1), requireSetup, getStatus);
routes.post('/cancel/:id', limit(10, 10), requireSetup, cancelBooking);
routes.use((req, res, next) => next(new BookingError('not_found', 404)));
routes.use(handleError);

export const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use('/api/booking', routes);
