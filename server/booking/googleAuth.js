// Signs in as the portfolio owner with a stored refresh token. Visitors never see or use Google sign-in.
import { OAuth2Client } from 'google-auth-library';
import { BookingError } from './config.js';

/** The narrowest scopes that work. drive.file only reaches files this app created itself. */
export const SCOPES = [
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/gmail.send',
];

// Tests point this at a local stand-in for Google; it is ignored on Vercel.
const testRoot = () => (process.env.VERCEL ? undefined : process.env.GOOGLE_TEST_ROOT);

let client;
export function googleAuth() {
  if (!client) {
    client = new OAuth2Client({
      clientId: process.env.GOOGLE_CLIENT_ID.trim(), clientSecret: process.env.GOOGLE_CLIENT_SECRET.trim(),
      ...(testRoot() && { endpoints: { oauth2TokenUrl: `${testRoot()}/token` } }),
    });
    client.setCredentials({ refresh_token: process.env.GOOGLE_REFRESH_TOKEN.trim() });
  }
  return client;
}

export const clientOptions = () => ({ auth: googleAuth(), timeout: 10000, ...(testRoot() && { rootUrl: `${testRoot()}/` }) });
export const driveUrl = (path) => `${testRoot() ?? 'https://www.googleapis.com'}/drive/v3/${path}`;

const statusOf = (e) => Number(e?.response?.status ?? e?.status ?? e?.code) || 0;

/**
 * Runs one Google call. Retries once when Google says it did not process the request (429, 503), so
 * nothing can be created twice. 404/410 become 'not_found' and 409 'exists'. Logs never include visitor data.
 */
export async function callGoogle(what, fn) {
  for (let attempt = 0; ; attempt++) {
    try { return (await fn()).data; } catch (e) {
      const status = statusOf(e);
      if ((status === 429 || status === 503) && attempt === 0) { await new Promise((r) => setTimeout(r, 700)); continue; }
      if (status === 404 || status === 410) throw new BookingError('not_found', 404);
      if (status === 409) throw new BookingError('exists', 409);
      const reason = e?.response?.data?.error?.status ?? e?.response?.data?.error ?? e?.code ?? e?.name;
      console.error(`[booking] ${what} failed: ${status || 'no response'} ${typeof reason === 'string' ? reason : ''}`);
      throw new BookingError('google_failed');
    }
  }
}
