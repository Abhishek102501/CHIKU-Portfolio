import { gmail as gmailApi } from '@googleapis/gmail';
import { callGoogle, clientOptions } from './googleAuth.js';
import { settings } from './config.js';

export const SUBJECT = 'Meeting Confirmed | CHIKU AI Assistant';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const b64 = (s) => Buffer.from(s, 'utf8').toString('base64').replace(/.{76}(?=.)/g, '$&\r\n');

/** The raw email. The only visitor text in a header is the address, which is validated to a strict pattern. */
export function compose(b) {
  const { hostName, hostEmail } = settings();
  const rows = [['Date', b.dateText], ['Time', b.timeText], ['Time zone', b.timeZone], ['About', b.purpose], ['Booking ID', b.bookingId]];
  const change = `Need to reschedule or cancel? Reply to this email and ${hostName} will sort it out.`;
  const text = [`Hi ${b.name},`, '', `Your meeting with ${hostName} is confirmed.`, '', ...rows.map(([k, v]) => `${k}: ${v}`), '',
    b.meetLink ? `Join with Google Meet: ${b.meetLink}` : 'The joining details are in your calendar invitation.', ...(b.docUrl ? [`Confirmation document: ${b.docUrl}`] : []), '', change, '', 'CHIKU', `AI sidekick to ${hostName}`].join('\n');
  const html = `<!doctype html><html lang="en"><body style="margin:0;padding:24px 12px;background:#f3f1ee;font-family:Arial,Helvetica,sans-serif;color:#1c1c1c">
<table role="presentation" align="center" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background:#fff;border-radius:14px;overflow:hidden">
<tr><td style="background:#0a0a0a;padding:24px 28px"><div style="font-size:26px;font-weight:bold;color:#ff7a00">CHIKU<span style="color:#fff">.</span></div><div style="font-size:12px;color:#b8b8b8;margin-top:4px">YOUR AI SIDEKICK</div></td></tr>
<tr><td style="padding:28px;font-size:16px;line-height:1.55"><p style="margin:0 0 14px">Hi ${esc(b.name)},</p><p style="margin:0 0 20px">Your meeting with ${esc(hostName)} is confirmed.</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="font-size:15px;line-height:1.5">${rows.map(([k, v]) => `<tr><td style="padding:4px 18px 4px 0;color:#666;vertical-align:top">${k}</td><td style="padding:4px 0">${esc(v)}</td></tr>`).join('')}</table>
${b.meetLink ? `<p style="margin:24px 0"><a href="${esc(b.meetLink)}" style="display:inline-block;background:#ff7a00;color:#140a00;font-weight:bold;text-decoration:none;padding:12px 22px;border-radius:9px">Join with Google Meet</a></p>` : '<p style="margin:20px 0">The joining details are in your calendar invitation.</p>'}
${b.docUrl ? `<p style="margin:0 0 18px"><a href="${esc(b.docUrl)}" style="color:#b34700">Open the confirmation document</a></p>` : ''}<p style="margin:0;color:#555;font-size:14px">${esc(change)}</p></td></tr></table></body></html>`;
  const mark = `chiku-${b.eventId}`;
  return [`To: ${b.email}`, `Reply-To: ${hostEmail}`, `Subject: ${SUBJECT}`, 'MIME-Version: 1.0', `Content-Type: multipart/alternative; boundary="${mark}"`, '',
    ...[['plain', text], ['html', html]].flatMap(([type, body]) => [`--${mark}`, `Content-Type: text/${type}; charset="UTF-8"`, 'Content-Transfer-Encoding: base64', '', b64(body)]), `--${mark}--`, ''].join('\r\n');
}

let api;
export const send = (b) => callGoogle('email send', () => (api ??= gmailApi({ version: 'v1', ...clientOptions() })).users.messages.send({ userId: 'me', requestBody: { raw: Buffer.from(compose(b)).toString('base64url') } }));
