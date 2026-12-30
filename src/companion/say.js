// Lets any part of the page hand CHIKU a short line, without knowing how he is built.
const EVENT = 'chiku:say', KEY = 'chiku-commentary';
export const commentaryOn = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } };
export const setCommentary = (on) => {
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* storage blocked: lasts until reload */ }
  if (!on) window.dispatchEvent(new CustomEvent(EVENT, { detail: null }));
};
export const chikuSay = (text) => { if (commentaryOn()) window.dispatchEvent(new CustomEvent(EVENT, { detail: text })); };
export const onChikuSay = (fn) => { const f = (e) => fn(e.detail); window.addEventListener(EVENT, f); return () => window.removeEventListener(EVENT, f); };
