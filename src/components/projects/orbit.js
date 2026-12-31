/* Geometry of the vault. `rot` counts cards, not degrees, and is never reset: 13 is simply one lap past 1. */
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
export const mod = (v, n) => ((v % n) + n) % n;
/* Shortest signed distance from the front, in cards. */
export const offset = (i, rot, n) => mod(i - rot + n / 2, n) - n / 2;

export function measure(W, H) {
  const small = W < 860;
  const compact = W <= 640; // phones: panel, CHIKU's bubble and the robot share one screen
  const w = Math.round(small ? Math.min(W * 0.86, 430) : clamp(Math.min(W * 0.38, H * 0.82), 340, 560));
  const pw = Math.round(compact ? Math.min(W * 0.92, 400) : small ? W - 24 : W >= 1180 ? Math.min(W - 380, 1120) : W - 48); // wide screens leave CHIKU his corner
  // compact: shorter panel, lifted (openY) so a clear strip stays below it for the bubble + robot
  const ph = Math.round(compact ? Math.min(H - 116, 620) : H - (small ? 96 : 36));
  const iw = small ? pw : Math.round(pw * 0.56);
  return {
    small, compact, openY: compact ? -34 : 0, w, h: Math.round((w * 9) / 16), pw, ph, iw, ih: Math.round(compact ? Math.min((iw * 9) / 16, H * 0.24) : small ? Math.min((iw * 9) / 16, H * 0.36) : (iw * 9) / 16),
    rx: small ? W * 0.8 : W * 0.56, rz: small ? 540 : 640, lift: small ? 205 : 370,
    cy: H * (small ? 0.52 : 0.61), H, persp: 1500, step: small ? W * 0.5 : W * 0.2,
  };
}

/* Where card `i` is drawn. `p` runs 0 → 1 as the chosen card leaves the orbit and becomes the showcase. */
export function pose(i, n, rot, p, chosen, g) {
  const d = offset(i, rot, n), a = (d / n) * Math.PI * 2, s = Math.sin(a), back = (1 - Math.cos(a)) / 2;
  const front = Math.max(0, 1 - Math.abs(d));
  const o = {
    x: s * g.rx, y: g.cy - g.H / 2 - back * g.lift, z: -2 * back * g.rz, ry: s * 30,
    scale: g.small ? 0.56 + 0.44 * front : 0.82 + 0.18 * front, w: g.w, h: g.h, iw: g.w, ih: g.h,
    shade: g.small ? Math.min(0.94, back * 0.9 + (1 - front) * 0.3) : back * 0.8 + (1 - front) * 0.14, blur: back > 0.75 ? 2 : back > 0.2 ? 1 : 0, order: Math.round((1 - back) * 100), front, e: 0,
  };
  if (!chosen) { o.shade = Math.min(0.92, o.shade + clamp(p) * 0.4); if (p > 0.25) o.blur = 5; return o; }
  // First it comes towards the viewer, then it opens out
  const e = smooth(clamp((p - 0.18) / 0.82));
  o.e = e; o.order = 200; o.blur = 0;
  o.x = lerp(o.x, 0, e); o.y = lerp(o.y, g.openY || 0, e); o.ry *= 1 - e;
  o.z = lerp(o.z, 0, clamp(p * 3)) + Math.sin(Math.PI * clamp(p)) * 190;
  o.scale = lerp(o.scale, 1, clamp(p * 3)); o.shade *= 1 - clamp(p * 3);
  o.w = lerp(g.w, g.pw, e); o.h = lerp(g.h, g.ph, e); o.iw = lerp(g.w, g.iw, e); o.ih = lerp(g.h, g.ih, e);
  return o;
}
