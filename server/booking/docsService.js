import { docs as docsApi } from '@googleapis/docs';
import { callGoogle, clientOptions, driveUrl, googleAuth } from './googleAuth.js';
import { settings } from './config.js';

let api;
const documents = () => (api ??= docsApi({ version: 'v1', ...clientOptions() })).documents;
export const documentUrl = (id) => `https://docs.google.com/document/d/${id}/view`;

const ORANGE = { color: { rgbColor: { red: 0.88, green: 0.38, blue: 0 } } }, GREY = { color: { rgbColor: { red: 0.42, green: 0.42, blue: 0.42 } } };
const pt = (magnitude) => ({ magnitude, unit: 'PT' });

/** Creates the document empty and returns its ID straight away, so it can be recorded before it is filled. */
export const create = async (b) => (await callGoogle('doc create', () => documents().create({ requestBody: { title: `Meeting confirmation ${b.bookingId}` } }))).documentId;

/** Writes the confirmation. Private to the owner: a Google Doc has no other readers until it is shared. */
export async function fill(docId, b) {
  const { hostName, hostEmail } = settings();
  const requests = []; let at = 1;
  const add = (text, style = {}, space = 4) => {
    const range = { startIndex: at, endIndex: at + text.length + 1 };
    requests.push({ insertText: { location: { index: at }, text: `${text}\n` } });
    requests.push({ updateTextStyle: { range, textStyle: { weightedFontFamily: { fontFamily: 'Arial' }, fontSize: pt(11), bold: false, ...style }, fields: 'weightedFontFamily,fontSize,bold,foregroundColor' } });
    requests.push({ updateParagraphStyle: { range, paragraphStyle: { spaceBelow: pt(space) }, fields: 'spaceBelow' } });
    at = range.endIndex;
    return range;
  };
  add('CHIKU', { fontSize: pt(28), bold: true, foregroundColor: ORANGE }, 0);
  add('YOUR AI SIDEKICK', { fontSize: pt(9), foregroundColor: GREY }, 22);
  add('Meeting confirmation', { fontSize: pt(18), bold: true }, 12);
  const rows = [['Meeting ID', b.bookingId], ['Status', 'Confirmed'], ['Host', hostName], ['Guest', b.name], ['Company', b.company || 'Not given'], ['Purpose', b.purpose], ['Date', b.dateText], ['Time', b.timeText], ['Time zone', b.timeZone], ['Google Meet', b.meetLink || 'See the calendar invitation']];
  for (const [label, value] of rows) {
    const r = add(`${label}: ${value}`, {}, 6);
    requests.push({ updateTextStyle: { range: { startIndex: r.startIndex, endIndex: r.startIndex + label.length + 1 }, textStyle: { bold: true }, fields: 'bold' } });
    if (value === b.meetLink) requests.push({ updateTextStyle: { range: { startIndex: r.startIndex + label.length + 2, endIndex: r.endIndex - 1 }, textStyle: { link: { url: value } }, fields: 'link' } });
  }
  add('', {}, 10);
  add(`Prepared by CHIKU for ${hostName}. To change or cancel this meeting, write to ${hostEmail}.`, { fontSize: pt(9), foregroundColor: GREY });
  await callGoogle('doc fill', () => documents().batchUpdate({ documentId: docId, requestBody: { requests } }));
}

/** Read access for the visitor only. Called only when BOOKING_SHARE_DOCUMENT=true. */
export const shareWith = (docId, email) => callGoogle('doc share', () => googleAuth().request({ url: `${driveUrl(`files/${docId}/permissions`)}?sendNotificationEmail=false`, method: 'POST', data: { type: 'user', role: 'reader', emailAddress: email } }));

export const markCancelled = (docId) => callGoogle('doc update', () => documents().batchUpdate({ documentId: docId, requestBody: { requests: [{ replaceAllText: { containsText: { text: 'Status: Confirmed', matchCase: true }, replaceText: 'Status: Cancelled' } }] } }));
