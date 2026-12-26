import { useEffect, useRef } from 'react';

const ease = (x) => 1 - (1 - x) ** 4;

/**
 * Brings CHIKU out of his corner to a place on screen, and home again when `target` becomes null.
 * It uses the companion's own renderer (the same way the entrance does), so there is still only one.
 */
export function useStage(robot, target, onHome) {
  const state = useRef({ k: 0, from: null }), home = useRef(onHome); home.current = onHome;
  const key = target ? [target.x, target.y, target.w, target.h].map(Math.round).join() : '';
  useEffect(() => {
    if (!robot) { if (!target) home.current?.(); return undefined; }
    const s = state.current, start = performance.now(), away = !!target, length = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : away ? 800 : 550;
    if (!away && !s.now) { home.current?.(); return undefined; }
    const from = s.now ?? { ...robot.dock(), warm: 0 };
    let raf = 0;
    const tick = (t) => {
      const p = Math.min(Math.max((t - start) / length, 0), 1), k = ease(p), to = target ? { ...target, warm: 1 } : { ...robot.dock(), warm: 0 };
      s.now = Object.fromEntries(['x', 'y', 'w', 'h', 'warm'].map((n) => [n, from[n] + (to[n] - from[n]) * k]));
      robot.setStage({ ...s.now, orbit: 0, light: 1, rim: 1 });
      if (p < 1) raf = requestAnimationFrame(tick);
      else if (!target) { s.now = null; robot.setStage(null); home.current?.(); }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [robot, key]); // eslint-disable-line react-hooks/exhaustive-deps -- key stands for target
  useEffect(() => () => { if (state.current.now) { state.current.now = null; robot?.setStage(null); } }, [robot]);
}
