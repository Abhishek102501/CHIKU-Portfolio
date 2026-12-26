// Shared request guards. Files under api/_lib are not exposed as endpoints by Vercel.
export const fail = (status, error, extra) => Response.json({ error, ...extra }, { status, headers: { 'Cache-Control': 'no-store' } });
export const ok = (data) => Response.json(data, { headers: { 'Cache-Control': 'no-store' } });

const buckets = new Map(); // per server instance: slows casual abuse, not a hard quota
export function limited(request, name, max, windowMs) {
  const id = `${name}:${request.headers.get('x-real-ip') ?? 'local'}`, now = Date.now();
  if (buckets.size > 5000) buckets.clear();
  const recent = (buckets.get(id) ?? []).filter((t) => now - t < windowMs);
  recent.push(now); buckets.set(id, recent);
  return recent.length > max;
}

// No CORS headers are ever sent, so other sites cannot read replies; this also refuses their requests.
export function sameOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try { return new URL(origin).host === request.headers.get('host'); } catch { return false; }
}

/** Parsed JSON object, or null when missing, malformed or larger than `max` bytes. */
export async function readJson(request, max) {
  if (Number(request.headers.get('content-length') ?? 0) > max) return null;
  try {
    const text = await request.text();
    const body = text.length <= max ? JSON.parse(text) : null;
    return body && typeof body === 'object' && !Array.isArray(body) ? body : null;
  } catch { return null; }
}
