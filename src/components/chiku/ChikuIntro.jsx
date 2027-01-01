import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { chikuDialogue, REVEAL_AT, REVEAL_LENGTH, shortDialogue } from './chikuDialogue';
import { useChikuTimeline } from './useChikuTimeline';
import { ChikuMark, ChikuTitle } from './ChikuBrand';
import { SkipButton } from './ChikuControls';
import './ChikuIntro.css';

const clamp = (v) => Math.min(Math.max(v, 0), 1);
const smooth = (t, a, b) => { const x = clamp((t - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); };

// CHIKU's framing: centre and height as fractions of the screen, blended between keys.
const WIDE = [[0, 0.5, 0.54, 0.58], [0.9, 0.5, 0.49, 0.62], [2.2, 0.5, 0.44, 0.74], [3.1, 0.7, 0.55, 1.08], [3.9, 0.7, 0.55, 1.08], [4.8, 0.5, 0.45, 0.8], [6.2, 0.5, 0.44, 0.72]];
const TALL = [[0, 0.5, 0.44, 0.66], [0.9, 0.5, 0.43, 0.72], [2.6, 0.5, 0.43, 0.74], [3.4, 0.5, 0.5, 0.68], [6.2, 0.5, 0.49, 0.62]];
function framing(t, w, h) {
  const tall = w < 768 || w < h, keys = tall ? TALL : WIDE;
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i += 1;
  const a = keys[i], b = keys[i + 1], k = smooth(t, a[0], b[0]), at = (n) => a[n] + (b[n] - a[n]) * k;
  const fh = tall ? Math.min(at(3) * h, w * 1.65) : at(3) * h, fw = fh * 0.8; // on phones his arms must fit the width
  return { x: at(1) * w - fw / 2, y: at(2) * h - fh / 2, w: fw, h: fh };
}

/**
 * The entrance: silent, told in text and movement. It owns no 3D and no audio of its own. `robot` is the
 * companion's handle (null while loading or when WebGL is missing) and this only moves its frame and picks
 * its states. `onReveal` lets the page start to appear; `onDone` ends it, exactly once, finished or skipped.
 */
export default function ChikuIntro({ robot, robotFailed, onReveal, onDone }) {
  const calm = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const lines = useMemo(() => (calm ? shortDialogue() : chikuDialogue), [calm]);
  const revealAt = calm ? lines.at(-1).end - 0.3 : REVEAL_AT, length = calm ? 0.6 : REVEAL_LENGTH;
  const dust = useMemo(() => Array.from({ length: window.innerWidth < 768 ? 7 : 16 }, () => ({ left: `${8 + Math.random() * 84}%`, top: `${35 + Math.random() * 60}%`, animationDelay: `${-Math.random() * 9}s`, animationDuration: `${7 + Math.random() * 6}s` })), []);
  const [line, setLine] = useState(null), [leaving, setLeaving] = useState(false);
  const backdrop = useRef(null), ui = useRef(null), done = useRef(false), woke = useRef(false), current = useRef(null);
  const bot = useRef(robot); bot.current = robot;

  const finish = useCallback((skipped) => { if (!done.current) { done.current = true; onDone(skipped); } }, [onDone]);
  const skip = useCallback(() => finish(true), [finish]);

  // Asleep in the dark before the first frame is drawn
  useEffect(() => { if (robot) { robot.controller.settle('sleeping'); woke.current = false; if (current.current) robot.controller.play(current.current.animation); } }, [robot]);
  useEffect(() => { ui.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    const key = (e) => { if (e.key === 'Escape') skip(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [skip]);

  const phase = useChikuTimeline({
    lines, ready: !!robot || robotFailed, revealAt, length,
    onLine: (l) => { current.current = l; setLine(l); setLeaving(false); bot.current?.controller.play(l.animation); },
    onFrame: (t) => {
      const r = bot.current, W = document.documentElement.clientWidth, H = window.innerHeight;
      if (current.current && t > current.current.end - 0.22) setLeaving(true); // no-op once set
      const light = calm ? 1 : smooth(t, 0.1, 1.5), reveal = smooth(t, revealAt, revealAt + length * 0.8);
      const f = framing(calm ? 3.5 : t, W, H);
      for (const el of [backdrop.current, ui.current]) {
        el?.style.setProperty('--reveal', reveal.toFixed(3)); el?.style.setProperty('--light', light.toFixed(3));
        el?.style.setProperty('--cx', `${f.x + f.w / 2}px`); el?.style.setProperty('--cy', `${f.y + f.h * 0.5}px`);
      }
      if (!r) return;
      if (!woke.current && (calm || t > 0.1)) { woke.current = true; r.controller.setBase('idle'); if (!current.current) r.controller.play('waking'); }
      const home = r.dock(), k = calm ? (reveal > 0.5 ? 1 : 0) : smooth(t, revealAt, revealAt + length);
      const mix = (a, b) => a + (b - a) * k, lift = Math.sin(k * Math.PI) * -0.07 * H; // a little arc on the way down
      r.setStage({
        x: mix(f.x, home.x), y: mix(f.y, home.y) + lift, w: mix(f.w, home.w), h: mix(f.h, home.h),
        orbit: calm ? 0 : (0.4 * (1 - smooth(t, 0, 2.2)) - 0.14 * Math.sin(clamp((t - 2.2) / 5) * Math.PI)) * (1 - k),
        light, rim: calm ? 1 : smooth(t, 0, 0.7), warm: 1 - k,
      });
    },
    onReveal,
    onEnd: () => finish(false),
  });

  return (
    <>
      <div ref={backdrop} className="chiku-layer chiku-backdrop" aria-hidden="true">
        <div className="chiku-light" /><div className="chiku-floor" />
        {dust.map((s, i) => <i key={i} className="chiku-dust" style={s} />)}
        <div className="chiku-vignette" />
      </div>
      <div ref={ui} role="dialog" aria-modal="true" aria-label="CHIKU welcomes you" tabIndex={-1} data-phase={phase}
        className="chiku-layer chiku-ui flex flex-col justify-between outline-none"
        style={{ padding: 'calc(20px + env(safe-area-inset-top)) clamp(16px, 3vw, 36px) calc(6vh + env(safe-area-inset-bottom))' }}>
        <div className="flex items-start justify-between relative z-10"><ChikuMark /><SkipButton onSkip={skip} /></div>
        <ChikuTitle show={!!line?.brand && !leaving} />
        <div className="relative z-10 text-center">
          {phase === 'INTRO_LOADING' && <p className="chiku-wait text-sm text-[#A0A0A0]">Waking CHIKU…</p>}
          {line && (
            <p key={line.id} className="chiku-say" data-leaving={leaving} aria-hidden="true">
              {line.text.split(' ').map((w, i) => <span key={i} className={/chiku/i.test(w) ? 'text-[#FF7A00]' : undefined} style={{ animationDelay: `${i * 0.09}s` }}>{w}{' '}</span>)}
            </p>
          )}
          <p className="sr-only" aria-live="polite">{line?.text}</p>
        </div>
      </div>
    </>
  );
}
