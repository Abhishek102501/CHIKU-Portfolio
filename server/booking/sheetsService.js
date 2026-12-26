import { sheets as sheetsApi } from '@googleapis/sheets';
import { callGoogle, clientOptions } from './googleAuth.js';
import { settings } from './config.js';

export const TAB = 'Bookings';
export const COLUMNS = ['Booking ID', 'Full name', 'Email', 'Company', 'Purpose', 'Meeting date', 'Meeting time', 'Calendar event ID', 'Google Meet link', 'Document ID', 'Status', 'Created timestamp'];

let api;
const values = () => (api ??= sheetsApi({ version: 'v4', ...clientOptions() })).spreadsheets.values;
const sheet = () => ({ spreadsheetId: settings().sheetId });

async function rowOf(bookingId) {
  const { values: rows = [] } = await callGoogle('sheet read', () => values().get({ ...sheet(), range: `${TAB}!A:A` }));
  return rows.findIndex((r) => r[0] === bookingId) + 1; // 0 when absent
}

/** Appends one row unless this booking already has one. RAW keeps visitor text from being read as a formula. */
export async function record(b) {
  if (await rowOf(b.bookingId)) return;
  await callGoogle('sheet append', () => values().append({
    ...sheet(), range: `${TAB}!A:L`, valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS',
    requestBody: { values: [[b.bookingId, b.name, b.email, b.company, b.purpose, b.dateText, b.timeText, b.eventId, b.meetLink ?? '', b.docId ?? '', 'Confirmed', new Date().toISOString()]] },
  }));
}

export async function setStatus(bookingId, status) {
  const row = await rowOf(bookingId);
  if (row) await callGoogle('sheet update', () => values().update({ ...sheet(), range: `${TAB}!K${row}`, valueInputOption: 'RAW', requestBody: { values: [[status]] } }));
}
