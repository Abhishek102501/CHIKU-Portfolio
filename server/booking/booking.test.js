// Runs the real service code against a local stand-in for Google. It proves the logic, not Google itself.
import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';

const g = { events: new Map(), docs: new Map(), rows: [], mails: [], shares: [], calls: [], fail: {}, clock: 0 };
const google = createServer(async (req, res) => {
  let raw = ''; for await (const c of req) raw += c;
  const u = new URL(req.url, 'http://x'), p = u.pathname, json = (s, o) => { res.writeHead(s, { 'Content-Type': 'application/json' }); res.end(o === undefined ? '' : JSON.stringify(o)); };
  if (p === '/token') return json(200, { access_token: 'at', expires_in: 3600, token_type: 'Bearer' });
  const body = raw ? JSON.parse(raw) : {}, id = decodeURIComponent(p.split('/').pop());
  const kind = p.includes('/calendar/') ? `calendar.${req.method}` : p.includes('/permissions') ? 'share' : p.includes('/documents') ? (p.endsWith(':batchUpdate') ? 'docs.fill' : 'docs.create') : p.includes('/spreadsheets') ? `sheets.${req.method}` : 'gmail';
  g.calls.push(kind);
  if (g.fail[kind]) { const status = g.fail[kind].shift?.() ?? g.fail[kind]; if (status) return json(status, { error: { status: 'TEST' } }); }
  if (kind === 'calendar.GET' && p.endsWith('/events')) {
    const lo = Date.parse(u.searchParams.get('timeMin')), hi = Date.parse(u.searchParams.get('timeMax') ?? '2100-01-01'), prop = u.searchParams.get('privateExtendedProperty');
    const at = (t) => Date.parse(t.dateTime ?? `${t.date}T00:00:00+05:30`); // all-day events carry only a date, like Google
    return json(200, { timeZone: 'Asia/Kolkata', items: [...g.events.values()].filter((e) => e.status !== 'cancelled' && at(e.start) < hi && at(e.end) > lo && (!prop || e.extendedProperties?.private.source === 'chiku')) });
  }
  if (kind === 'calendar.GET') return g.events.has(id) ? json(200, g.events.get(id)) : json(404, {});
  if (kind === 'calendar.POST') {
    if (g.events.has(body.id)) return json(409, {});
    g.events.set(body.id, { ...body, status: 'confirmed', created: new Date(1e12 + g.clock++).toISOString(), hangoutLink: 'https://meet.google.com/abc-defg-hij' });
    g.onInsert?.(body); return json(200, g.events.get(body.id));
  }
  if (kind === 'calendar.PATCH') { const e = g.events.get(id); Object.assign(e, body, { extendedProperties: { private: { ...e.extendedProperties?.private, ...body.extendedProperties?.private } } }); return json(200, e); }
  if (kind === 'calendar.DELETE') { g.events.get(id).status = 'cancelled'; return json(204); }
  if (kind === 'docs.create') { const d = `doc${g.docs.size + 1}`; g.docs.set(d, []); return json(200, { documentId: d }); }
  if (kind === 'docs.fill') { g.docs.get(id.split(':')[0]).push(...body.requests); return json(200, {}); }
  if (kind === 'sheets.GET') return json(200, { values: g.rows.map((r) => [r[0]]) });
  if (kind === 'sheets.POST') { g.mode = u.searchParams.get('valueInputOption'); g.rows.push(...body.values); return json(200, {}); }
  if (kind === 'sheets.PUT') { g.rows[Number(id.match(/K(\d+)/)[1]) - 1][10] = body.values[0][0]; return json(200, {}); }
  if (kind === 'share') { g.shares.push(body.emailAddress); return json(200, {}); }
  g.mails.push(Buffer.from(body.raw, 'base64url').toString()); return json(200, { id: 'm' });
});

let api, server, days, n = 0;
const request = async (method, path, body, headers = {}) => { const r = await fetch(`${api}${path}`, { method, headers: { ...(body && { 'Content-Type': 'application/json' }), ...headers }, body: body && JSON.stringify(body) }); return { code: r.status, headers: r.headers, ...(await r.json().catch(() => ({}))) }; };
const form = (o = {}) => ({ requestId: `request-id-number-${n++}`, name: 'Test Guest', email: `guest${n}@example.com`, company: 'Acme', purpose: 'Java role', start: Object.values(days).flat()[0], ...o });
const create = (f) => request('POST', '/create', f, { 'x-forwarded-for': `10.0.${n % 250}.${Math.floor(Math.random() * 250)}` });

before(async () => {
  await new Promise((r) => google.listen(0, r));
  Object.assign(process.env, { GOOGLE_TEST_ROOT: `http://127.0.0.1:${google.address().port}`, GOOGLE_CLIENT_ID: 'a', GOOGLE_CLIENT_SECRET: 'b', GOOGLE_REFRESH_TOKEN: 'c', BOOKING_SECRET: 'test-secret', GOOGLE_SHEET_ID: 'sheet' });
  delete process.env.VERCEL;
  const { app } = await import('./bookingRoutes.js');
  server = app.listen(0); await new Promise((r) => server.once('listening', r));
  api = `http://127.0.0.1:${server.address().port}/api/booking`;
});
after(() => { server.close(); google.close(); google.closeAllConnections(); });
beforeEach(async () => {
  Object.assign(g, { events: new Map(), docs: new Map(), rows: [['Booking ID']], mails: [], shares: [], calls: [], fail: {}, onInsert: null });
  delete process.env.BOOKING_SHARE_DOCUMENT;
  ({ days } = await request('GET', '/availability', undefined, { 'x-forwarded-for': `10.1.1.${n}` }));
});

test('books across all four services', async () => {
  const f = form({ purpose: '=IMPORTXML("x") & <b>hi</b>' }), r = await create(f);
  assert.equal(r.code, 201); assert.equal(r.status, 'confirmed'); assert.equal(r.test, false); assert.match(r.bookingId, /^CHK-[0-9A-F]{8}$/);
  assert.equal(r.meetLink, 'https://meet.google.com/abc-defg-hij');
  assert.deepEqual([r.document.status, r.record.status, r.email.status], ['done', 'done', 'done']);
  const [e] = g.events.values(); assert.equal(e.attendees[0].email, f.email); assert.equal(e.start.timeZone, 'Asia/Kolkata');
  const row = g.rows[1]; assert.equal(row.length, 12); assert.equal(row[7], e.id); assert.equal(row[9], 'doc1'); assert.equal(g.mode, 'RAW');
  const mail = g.mails[0]; assert.match(mail, /Subject: Meeting Confirmed \| CHIKU AI Assistant\r\n/);
  const html = Buffer.from(mail.split('text/html')[1].split('\r\n\r\n')[1].replace(/\s|--.*/g, ''), 'base64').toString();
  assert.ok(html.includes('meet.google.com')); assert.ok(!html.includes('<b>hi'));
  assert.equal(r.document.url, null); assert.equal(g.shares.length, 0); // private by default
});
test('document indexes are contiguous', async () => {
  await create(form()); let at = 1;
  for (const { insertText: i } of g.docs.get('doc1').filter((x) => x.insertText)) { assert.equal(i.location.index, at); at += i.text.length; }
});
test('the same request twice, or at once, makes one of everything', async () => {
  const f = form(), [a, b] = await Promise.all([create(f), create(f)]), c = await create(f);
  assert.equal(a.bookingId, b.bookingId); assert.equal(a.bookingId, c.bookingId);
  assert.deepEqual([g.events.size, g.docs.size, g.rows.length, g.mails.length], [1, 1, 2, 1]);
});
test('sheet, document and email failures leave a confirmed meeting, and a retry finishes only those', async () => {
  g.fail = { 'docs.create': 500, 'sheets.POST': 403, gmail: 500 };
  const f = form(), a = await create(f);
  assert.equal(a.code, 201); assert.deepEqual([a.status, a.document.status, a.record.status, a.email.status], ['confirmed', 'failed', 'failed', 'failed']);
  g.fail = {}; const b = await create(f);
  assert.deepEqual([b.document.status, b.record.status, b.email.status], ['done', 'done', 'done']);
  assert.deepEqual([g.events.size, g.rows.length, g.mails.length], [1, 2, 1]);
});
test('no event means no confirmation and no follow-ups', async () => {
  g.fail = { 'calendar.POST': 500 }; const r = await create(form());
  assert.equal(r.code, 502); assert.equal(r.status, undefined); assert.deepEqual([g.docs.size, g.rows.length, g.mails.length], [0, 1, 0]);
});
test('a brief overload is retried', async () => { g.fail = { 'calendar.POST': [503, 0] }; assert.equal((await create(form())).code, 201); assert.equal(g.events.size, 1); });
test('taken times are refused and disappear from the list', async () => {
  const f = form(); await create(f);
  assert.equal((await create(form({ start: f.start }))).error, 'slot_taken');
  const next = await request('GET', '/availability', undefined, { 'x-forwarded-for': '10.2.2.2' }); assert.ok(!Object.values(next.days).flat().includes(f.start));
});
test('all-day and free events do not block slots, timed busy events do', async () => {
  const slots = Object.values(days).flat(), dates = Object.keys(days).sort();
  const dayAfterLast = new Date(Date.parse(dates.at(-1)) + 864e5).toISOString().slice(0, 10);
  // A daily all-day practice block spanning every candidate day, plus a free timed event on slot 0.
  g.events.set('allday', { id: 'allday', status: 'confirmed', summary: 'Accenture Practice', start: { date: dates[0] }, end: { date: dayAfterLast } });
  g.events.set('free', { id: 'free', status: 'confirmed', transparency: 'transparent', start: { dateTime: new Date(slots[0]).toISOString() }, end: { dateTime: new Date(slots[0] + 36e5).toISOString() } });
  g.events.set('busy', { id: 'busy', status: 'confirmed', transparency: 'opaque', start: { dateTime: new Date(slots[1]).toISOString() }, end: { dateTime: new Date(slots[1] + 18e5).toISOString() } });
  const next = await request('GET', '/availability', undefined, { 'x-forwarded-for': '10.3.3.3' });
  const offered = Object.values(next.days).flat();
  assert.ok(offered.includes(slots[0])); // all-day + free did not hide it
  assert.ok(!offered.includes(slots[1])); // timed busy still blocks
  assert.ok(offered.length > 1); // not days:{} despite the all-day block
});
test('two people racing for one time: the later one is undone and never emailed', async () => {
  const f = form(); g.onInsert = (b) => { g.onInsert = null; g.events.set('rival', { ...g.events.get(b.id), id: 'rival', created: '2000-01-01T00:00:00Z' }); };
  assert.equal((await create(f)).error, 'slot_taken'); assert.equal(g.mails.length, 0);
  assert.equal([...g.events.values()].filter((e) => e.status === 'confirmed').length, 1);
});
test('one upcoming meeting per email', async () => { const f = form(); await create(f); assert.equal((await create(form({ email: f.email, start: Object.values(days).flat()[3] }))).error, 'already_booked'); });
test('bad input', async () => {
  const r = await create(form({ name: '', email: 'a@b\r\nBcc: x@y.com', purpose: 'go to spam.ru', start: 5.5 }));
  assert.equal(r.code, 422); assert.deepEqual(Object.keys(r.fields).sort(), ['email', 'name', 'purpose', 'start']);
  assert.equal((await create(form({ start: Object.values(days).flat()[0] + 60000 }))).error, 'slot_taken');
  assert.equal((await create(form({ website: 'x' }))).code, 400); assert.equal((await create(form({ requestId: 'x' }))).code, 400);
  assert.equal((await create(form({ purpose: 'x'.repeat(9000) }))).code, 413); assert.equal(g.events.size, 0);
});
test('status and cancel need the token', async () => {
  const r = await create(form()), t = { 'X-Booking-Token': r.token };
  assert.equal((await request('GET', `/status/${r.bookingId}`)).code, 404);
  assert.equal((await request('GET', `/status/${r.bookingId}`, undefined, { 'X-Booking-Token': `${r.token.slice(0, -4)}AAAA` })).code, 404);
  assert.equal((await request('GET', `/status/${r.bookingId}`, undefined, t)).status, 'confirmed');
  assert.equal((await request('POST', `/cancel/${r.bookingId}`, undefined, t)).status, 'cancelled');
  assert.equal(g.rows[1][10], 'Cancelled'); assert.ok(g.docs.get('doc1').some((x) => x.replaceAllText));
});
test('document is shared with the guest only when switched on', async () => { process.env.BOOKING_SHARE_DOCUMENT = 'true'; const f = form(), r = await create(f); assert.deepEqual(g.shares, [f.email]); assert.match(r.document.url, /doc1/); });
test('other sites are refused, listed ones allowed', async () => {
  assert.equal((await request('GET', '/availability', undefined, { Origin: 'https://evil.example' })).code, 403);
  process.env.BOOKING_ALLOWED_ORIGINS = 'https://ok.example'; const r = await request('GET', '/availability', undefined, { Origin: 'https://ok.example' });
  assert.equal(r.code, 200); assert.equal(r.headers.get('access-control-allow-origin'), 'https://ok.example');
});
test('repeated booking attempts are limited', async () => { let last; for (let i = 0; i < 9; i++) last = await request('POST', '/create', {}, { 'x-forwarded-for': '10.9.9.9' }); assert.equal(last.code, 429); });
