import { gmail as gmailApi } from '@googleapis/gmail';
import { callGoogle, clientOptions } from './googleAuth.js';
import { settings } from './config.js';

export const SUBJECT = 'Meeting Confirmed | CHIKU AI Assistant';

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[c]);

const b64 = (s) =>
  Buffer.from(s, 'utf8')
    .toString('base64')
    .replace(/.{76}(?=.)/g, '$&\r\n');

export function compose(b) {
  const { hostName, hostEmail } = settings();

  const rows = [
    ['DATE', b.dateText],
    ['TIME', b.timeText],
    ['TIME ZONE', b.timeZone],
    ['MEETING WITH', hostName],
    ['PURPOSE', b.purpose]
  ];

  const change =
    `Need to reschedule or cancel? Reply to this email and ${hostName} will assist you.`;

  // Plain-text version for email clients
  const text = [
    'CHIKU | YOUR AI SIDEKICK',
    '',
    'MEETING CONFIRMED',
    '',
    `Hi ${b.name},`,
    '',
    `Your meeting with ${hostName} has been successfully scheduled.`,
    '',
    'MEETING DETAILS',
    '--------------------------',
    ...rows.map(([k, v]) => `${k}: ${v}`),
    '',
    `BOOKING REFERENCE: ${b.bookingId}`,
    '',
    b.meetLink
      ? `Join Google Meet: ${b.meetLink}`
      : 'Joining details are available in your calendar invitation.',
    ...(b.docUrl
      ? ['', `Confirmation document: ${b.docUrl}`]
      : []),
    '',
    'NEED TO RESCHEDULE OR CANCEL?',
    change,
    '',
    'Looking forward to connecting with you!',
    '',
    'CHIKU',
    `AI sidekick to ${hostName}`,
    '',
    'Automatically sent by CHIKU Booking Assistant.'
  ].join('\n');

  // Detail rows for the HTML email
  const detailRows = rows.map(([label, value]) => `
    <tr>
      <td style="
        padding:12px 0;
        border-bottom:1px solid #e2e8f0;
        vertical-align:top;
      ">
        <div style="
          color:#64748b;
          font-size:10px;
          font-weight:700;
          letter-spacing:1px;
          margin-bottom:5px;
        ">${esc(label)}</div>

        <div style="
          color:#0f172a;
          font-size:15px;
          line-height:1.5;
          font-weight:600;
        ">${esc(value)}</div>
      </td>
    </tr>
  `).join('');

  const meetButton = b.meetLink ? `
    <tr>
      <td style="padding:22px 28px 0;">
        <table role="presentation"
          width="100%"
          cellpadding="0"
          cellspacing="0">
          <tr>
            <td align="center"
              style="
                background:#ea580c;
                border-radius:10px;
              ">
              <a href="${esc(b.meetLink)}"
                style="
                  display:block;
                  padding:15px 20px;
                  color:#ffffff;
                  font-size:15px;
                  font-weight:700;
                  text-decoration:none;
                ">
                Join Google Meet &rarr;
              </a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  ` : `
    <tr>
      <td style="
        padding:20px 28px 0;
        color:#64748b;
        font-size:14px;
        line-height:1.6;
      ">
        Joining details are available in your calendar invitation.
      </td>
    </tr>
  `;

  const documentSection = b.docUrl ? `
    <tr>
      <td style="padding:16px 28px 0;">
        <table role="presentation"
          width="100%"
          cellpadding="0"
          cellspacing="0"
          style="
            border:1px solid #e2e8f0;
            border-radius:10px;
          ">
          <tr>
            <td style="padding:16px;">
              <div style="
                color:#0f172a;
                font-size:14px;
                font-weight:700;
                margin-bottom:6px;
              ">
                Meeting confirmation document
              </div>

              <div style="
                color:#64748b;
                font-size:12px;
                line-height:1.5;
                margin-bottom:10px;
              ">
                View your official booking details.
              </div>

              <a href="${esc(b.docUrl)}"
                style="
                  color:#c2410c;
                  font-size:13px;
                  font-weight:700;
                  text-decoration:none;
                ">
                View document &rarr;
              </a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  ` : '';

  // Responsive, inline-styled HTML email
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport"
    content="width=device-width, initial-scale=1.0">
  <title>Meeting Confirmed | CHIKU</title>
</head>

<body style="
  margin:0;
  padding:0;
  background:#f1f5f9;
  font-family:Arial,Helvetica,sans-serif;
  color:#0f172a;
">

<!-- Hidden inbox preview -->
<div style="
  display:none;
  font-size:1px;
  color:#f1f5f9;
  max-height:0;
  max-width:0;
  opacity:0;
  overflow:hidden;
">
  You're all set! Your meeting with ${esc(hostName)}
  has been successfully scheduled.
</div>

<table role="presentation"
  width="100%"
  cellpadding="0"
  cellspacing="0"
  style="background:#f1f5f9;">

  <tr>
    <td align="center" style="padding:30px 12px;">

      <!-- Main container -->
      <table role="presentation"
        width="100%"
        cellpadding="0"
        cellspacing="0"
        style="
          max-width:560px;
          background:#ffffff;
          border-radius:16px;
        ">

        <!-- Brand header -->
        <tr>
          <td style="
            background:#0b1120;
            padding:26px 28px;
            border-radius:16px 16px 0 0;
          ">
            <div style="
              font-size:28px;
              font-weight:800;
              letter-spacing:2px;
              color:#fb923c;
            ">
              CHIKU<span style="color:#ffffff;">.</span>
            </div>

            <div style="
              color:#94a3b8;
              font-size:10px;
              letter-spacing:2px;
              margin-top:6px;
            ">
              YOUR AI SIDEKICK
            </div>
          </td>
        </tr>

        <!-- Success status -->
        <tr>
          <td style="padding:30px 28px 0;">

            <table role="presentation"
              cellpadding="0"
              cellspacing="0">
              <tr>
                <td align="center"
                  valign="middle"
                  width="48"
                  height="48"
                  style="
                    background:#dcfce7;
                    border-radius:50%;
                    color:#15803d;
                    font-size:24px;
                    font-weight:bold;
                  ">
                  &#10003;
                </td>

                <td style="padding-left:14px;">
                  <div style="
                    font-size:25px;
                    font-weight:700;
                    color:#0f172a;
                    line-height:1.3;
                  ">
                    You're all set!
                  </div>

                  <div style="
                    color:#15803d;
                    font-size:13px;
                    font-weight:600;
                    margin-top:4px;
                  ">
                    Meeting confirmed
                  </div>
                </td>
              </tr>
            </table>

          </td>
        </tr>

        <!-- Greeting -->
        <tr>
          <td style="
            padding:24px 28px 0;
            font-size:15px;
            line-height:1.7;
            color:#334155;
          ">
            <p style="margin:0 0 12px;">
              Hi ${esc(b.name)},
            </p>

            <p style="margin:0;">
              Your meeting with
              <strong>${esc(hostName)}</strong>
              has been successfully scheduled.
              Here are your meeting details.
            </p>
          </td>
        </tr>

        <!-- Meeting detail card -->
        <tr>
          <td style="padding:22px 28px 0;">

            <table role="presentation"
              width="100%"
              cellpadding="0"
              cellspacing="0"
              style="
                background:#f8fafc;
                border:1px solid #e2e8f0;
                border-radius:12px;
              ">
              <tr>
                <td style="padding:18px;">

                  <div style="
                    font-size:11px;
                    font-weight:700;
                    letter-spacing:1.5px;
                    color:#c2410c;
                    margin-bottom:8px;
                  ">
                    MEETING DETAILS
                  </div>

                  <table role="presentation"
                    width="100%"
                    cellpadding="0"
                    cellspacing="0">
                    ${detailRows}
                  </table>

                  <!-- Booking reference -->
                  <div style="padding-top:15px;">

                    <div style="
                      font-size:10px;
                      color:#64748b;
                      font-weight:700;
                      letter-spacing:1px;
                      margin-bottom:6px;
                    ">
                      BOOKING REFERENCE
                    </div>

                    <div style="
                      font-size:13px;
                      color:#0f172a;
                      font-weight:700;
                      word-break:break-all;
                    ">
                      ${esc(b.bookingId)}
                    </div>

                  </div>

                </td>
              </tr>
            </table>

          </td>
        </tr>

        <!-- Google Meet button -->
        ${meetButton}

        <!-- Google Docs -->
        ${documentSection}

        <!-- Cancellation help -->
        <tr>
          <td style="padding:26px 28px 0;">

            <table role="presentation"
              width="100%"
              cellpadding="0"
              cellspacing="0">
              <tr>
                <td style="
                  border-top:1px solid #e2e8f0;
                  padding-top:22px;
                ">

                  <div style="
                    font-size:15px;
                    font-weight:700;
                    color:#0f172a;
                    margin-bottom:8px;
                  ">
                    Need to reschedule or cancel?
                  </div>

                  <div style="
                    font-size:13px;
                    color:#64748b;
                    line-height:1.7;
                  ">
                    ${esc(change)}
                  </div>

                </td>
              </tr>
            </table>

          </td>
        </tr>

        <!-- Signature -->
        <tr>
          <td style="
            padding:24px 28px 30px;
            font-size:14px;
            color:#334155;
            line-height:1.7;
          ">
            Looking forward to connecting with you!

            <div style="
              font-weight:700;
              color:#0f172a;
              margin-top:14px;
            ">
              CHIKU
            </div>

            <div style="
              font-size:12px;
              color:#64748b;
            ">
              AI sidekick to ${esc(hostName)}
            </div>
          </td>
        </tr>

        <!-- Branded footer -->
        <tr>
          <td align="center" style="
            background:#0b1120;
            padding:24px 20px;
            border-radius:0 0 16px 16px;
          ">

            <div style="
              font-size:18px;
              font-weight:800;
              letter-spacing:2px;
              color:#fb923c;
              margin-bottom:8px;
            ">
              CHIKU<span style="color:#ffffff;">.</span>
            </div>

            <div style="
              color:#cbd5e1;
              font-size:12px;
              margin-bottom:8px;
            ">
              Smart conversations. Meaningful connections.
            </div>

            <div style="
              color:#94a3b8;
              font-size:11px;
              line-height:1.6;
            ">
              Automatically sent by CHIKU Booking Assistant
            </div>

          </td>
        </tr>

      </table>

      <!-- Outside footer -->
      <div style="
        padding:16px 10px 0;
        font-size:11px;
        color:#64748b;
        line-height:1.6;
      ">
        This email confirms your scheduled meeting.
        Please keep it for future reference.
      </div>

    </td>
  </tr>
</table>

</body>
</html>`;

  // Multipart email: plain text + HTML
  const mark = `chiku-${b.eventId}`;

  return [
    `To: ${b.email}`,
    `Reply-To: ${hostEmail}`,
    `Subject: ${SUBJECT}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${mark}"`,
    '',

    ...[
      ['plain', text],
      ['html', html]
    ].flatMap(([type, body]) => [
      `--${mark}`,
      `Content-Type: text/${type}; charset="UTF-8"`,
      'Content-Transfer-Encoding: base64',
      '',
      b64(body)
    ]),

    `--${mark}--`,
    ''
  ].join('\r\n');
}

let api;

export const send = (b) =>
  callGoogle('email send', () =>
    (
      api ??= gmailApi({
        version: 'v1',
        ...clientOptions()
      })
    ).users.messages.send({
      userId: 'me',
      requestBody: {
        raw: Buffer.from(compose(b))
          .toString('base64url')
      }
    })
  );