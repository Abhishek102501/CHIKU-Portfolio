// Lets any part of the page hand CHIKU a short line, without knowing how he is built.
// chikuSay(text) says a line once; chikuSay(text, { point: true, sticky: true, accent })
// keeps it in his speech bubble while he points at what it describes, until chikuSay(null).
const EVENT = 'chiku:say', KEY = 'chiku-commentary';
export const commentaryOn = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } };
export const setCommentary = (on) => {
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* storage blocked: lasts until reload */ }
  if (!on) window.dispatchEvent(new CustomEvent(EVENT, { detail: null }));
};
export const chikuSay = (text, opts = {}) => {
  if (!text) { window.dispatchEvent(new CustomEvent(EVENT, { detail: null })); return; }
  if (commentaryOn()) window.dispatchEvent(new CustomEvent(EVENT, { detail: { text, point: !!opts.point, sticky: !!opts.sticky, accent: opts.accent } }));
};
export const onChikuSay = (fn) => { const f = (e) => fn(e.detail); window.addEventListener(EVENT, f); return () => window.removeEventListener(EVENT, f); };
