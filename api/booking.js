// Vercel entry point. vercel.json sends every /api/booking/... request here.
export { app as default } from '../server/booking/bookingRoutes.js';
