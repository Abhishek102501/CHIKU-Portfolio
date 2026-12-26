// Runs the booking API on its own (`npm run server`), for hosts other than Vercel. Not needed for
// `npm run dev`, which serves the same routes.
import 'dotenv/config';
import { app } from './booking/bookingRoutes.js';
import { bookingMode } from './booking/config.js';

const port = Number(process.env.PORT) || 8787;
app.listen(port, () => console.log(`Booking API on http://localhost:${port}/api/booking (${bookingMode()})`));
