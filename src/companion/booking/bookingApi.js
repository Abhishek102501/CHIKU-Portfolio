/** Errors carry the server's `code`, or 'offline' when no usable answer came back. */
export async function bookingRequest(apiUrl, path, { body, token } = {}) {
  let res, data;
  try {
    res = await fetch(`${apiUrl}/booking/${path}`, {
      method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(55000),
      headers: { ...(body && { 'Content-Type': 'application/json' }), ...(token && { 'X-Booking-Token': token }) }, body: body && JSON.stringify(body),
    });
    data = await res.json();
  } catch { throw Object.assign(new Error('offline'), { code: 'offline', missing: !!res }); }
  if (!res.ok) throw Object.assign(new Error(data.error), { code: data.error, fields: data.fields });
  return data;
}
export const newRequestId = () => crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
