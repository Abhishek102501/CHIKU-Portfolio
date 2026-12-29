import { useEffect, useRef, useState } from 'react';

export const PHASES = ['INTRO_LOADING', 'AWAKENING', 'GREETING', 'INTRODUCTION', 'PLAYFUL_REVEAL', 'ENTERING_PORTFOLIO'];
const LOAD_LIMIT = 2; // seconds to wait for the 3D robot before starting without him

const phaseAt = (t, revealAt) => (t >= revealAt ? 5 : t >= 4 ? 4 : t >= 2.5 ? 3 : t >= 1 ? 2 : 1);

/**
 * A single clock runs the whole entrance; everything else is a function of its time, so nothing can
 * drift apart.
 * Phases only ever move forward and `onEnd` fires once.
 */
export function useChikuTimeline({ lines, ready, revealAt, length, onLine, onFrame, onReveal, onEnd }) {
  const [phase, setPhase] = useState('INTRO_LOADING');
  const live = useRef(); live.current = { lines, ready, onLine, onFrame, onReveal, onEnd };

  useEffect(() => {
    let raf = 0, last = performance.now(), waited = 0, t = 0, index = -1, stage = 0, revealed = false;
    const tick = (now) => {
      const dt = Math.min((now - last) / 1000, 0.4), c = live.current; last = now;
      raf = requestAnimationFrame(tick);
      if (stage === 0) {
        waited += dt;
        if (!c.ready && waited < LOAD_LIMIT) return;
      }
      t += dt;
      const next = phaseAt(t, revealAt);
      if (next > stage) { stage = next; setPhase(PHASES[stage]); }
      while (index + 1 < c.lines.length && t >= c.lines[index + 1].start) { index += 1; c.onLine(c.lines[index]); }
      if (t >= revealAt && !revealed) { revealed = true; c.onReveal(); }
      c.onFrame(t, dt);
      if (t >= revealAt + length) { cancelAnimationFrame(raf); c.onEnd(); }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [revealAt, length]);
  return phase;
}
