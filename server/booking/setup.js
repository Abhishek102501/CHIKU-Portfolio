// One-time Google setup: npm run booking:setup
// Signs you in, creates the private booking sheet, and writes the results to .env (which git ignores).
import 'dotenv/config';
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { CodeChallengeMethod, OAuth2Client } from 'google-auth-library';
import { sheets } from '@googleapis/sheets';
import { SCOPES } from './googleAuth.js';
import { COLUMNS, TAB } from './sheetsService.js';

const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret } = process.env;
if (!clientId || !clientSecret) {
  console.error('Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env first. The README explains where to get them.');
  process.exit(1);
}
const save = (k, v) => {
  const text = existsSync('.env') ? readFileSync('.env', 'utf8') : '', line = `${k}=${v}`, re = new RegExp(`^${k}=.*$`, 'm');
  writeFileSync('.env', re.test(text) ? text.replace(re, () => line) : `${text}${text && !text.endsWith('\n') ? '\n' : ''}${line}\n`);
};

const server = createServer();
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const redirectUri = `http://127.0.0.1:${server.address().port}`;
const auth = new OAuth2Client({ clientId, clientSecret, redirectUri }), state = randomBytes(16).toString('hex');
const { codeVerifier, codeChallenge } = await auth.generateCodeVerifierAsync();
console.log(`\nOpen this link and sign in with the Google account that should host the meetings:\n\n${auth.generateAuthUrl({ access_type: 'offline', prompt: 'consent', scope: SCOPES, state, code_challenge: codeChallenge, code_challenge_method: CodeChallengeMethod.S256 })}\n`);

const code = await new Promise((resolve, reject) => server.on('request', (req, res) => {
  const q = new URL(req.url, redirectUri).searchParams;
  if (!q.has('state')) { res.statusCode = 404; return res.end(); }
  const good = q.get('state') === state && q.get('code');
  res.setHeader('Content-Type', 'text/plain');
  res.end(good ? 'Done. You can close this tab and go back to the terminal.' : 'Sign-in was not completed. Run the command again.');
  return good ? resolve(q.get('code')) : reject(new Error('Sign-in was not completed.'));
}));
server.close();

const { tokens } = await auth.getToken({ code, codeVerifier });
const missing = SCOPES.filter((s) => !tokens.scope?.split(' ').includes(s));
if (!tokens.refresh_token || missing.length) { console.error('Please run this again and tick every permission Google lists.', missing.join(' ')); process.exit(1); }
auth.setCredentials(tokens);
save('GOOGLE_REFRESH_TOKEN', tokens.refresh_token);
if (!process.env.BOOKING_SECRET) save('BOOKING_SECRET', randomBytes(32).toString('hex'));
if (!process.env.GOOGLE_SHEET_ID) {
  const row = COLUMNS.map((c) => ({ userEnteredValue: { stringValue: c }, userEnteredFormat: { textFormat: { bold: true } } }));
  const { data } = await sheets({ version: 'v4', auth }).spreadsheets.create({ requestBody: {
    properties: { title: 'CHIKU bookings', timeZone: 'Asia/Kolkata' },
    sheets: [{ properties: { title: TAB, gridProperties: { frozenRowCount: 1 } }, data: [{ startRow: 0, startColumn: 0, rowData: [{ values: row }] }] }],
  } });
  save('GOOGLE_SHEET_ID', data.spreadsheetId);
  console.log(`Created your private booking sheet: ${data.spreadsheetUrl}`);
}
console.log('\nSaved to .env. Restart `npm run dev` to try a real booking.\nFor the live site, copy these into Vercel > Settings > Environment Variables:\nGOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN, BOOKING_SECRET, GOOGLE_SHEET_ID');
process.exit(0);
