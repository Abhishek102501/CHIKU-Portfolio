// Vercel entry point. vercel.json rewrites /api/booking/<path> here with
// ?__path=<path> because a plain rewrite to /api/booking strips the subpath
// and Express (mounted at /api/booking) then 404s every route.
import { app } from '../server/booking/bookingRoutes.js';

export default function handler(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const sub = url.searchParams.get('__path');
  if (sub !== null) {
    url.searchParams.delete('__path');
    const qs = url.searchParams.toString();
    req.url = `/api/booking/${sub}${qs ? `?${qs}` : ''}`;
  }
  return app(req, res);
}
