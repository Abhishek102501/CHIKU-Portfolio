import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Babbler, CHIRP, createVoice, syllable } from './chikuSynth';

const LIMIT = 26; // syllables per chat reply: enough character without chattering through a long answer
const GAP = 0.085; // seconds between syllable starts, at least

/**
 * CHIKU's voice for chat replies. Off until the visitor turns it on, which is also the click
 * browsers require before any sound. `begin` starts a line, `babble` voices each piece of text as it appears.
 */
export function useChikuVoice() {
  const [enabled, setEnabled] = useState(false);
  const engine = useRef(null), on = useRef(false), free = useRef(0), talk = useRef(null);
  talk.current ??= new Babbler();
  const Ctx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);

  const play = useCallback((notes) => {
    const e = engine.current; if (!e) return;
    for (const n of notes) {
      const at = Math.max(e.ctx.currentTime + 0.01, free.current);
      if (at > e.ctx.currentTime + 0.25) return; // fell behind the text: drop it rather than trail after it
      syllable(e.ctx, e.voice, at, n); free.current = at + Math.max(GAP, n.length * 0.75);
    }
  }, []);
  const begin = useCallback((line = '') => talk.current.begin(line.trim().match(/[?!]$/)?.[0]), []);
  const babble = useCallback((text, progress) => { if (on.current && talk.current.count < LIMIT) play(talk.current.next(text, progress)); }, [play]);

  const set = useCallback((v) => {
    on.current = v; setEnabled(v);
    if (v) {
      if (!engine.current) { try { const ctx = new Ctx(); engine.current = { ctx, voice: createVoice(ctx) }; } catch { on.current = false; setEnabled(false); return; } }
      engine.current.ctx.resume(); play(CHIRP);
    } else engine.current?.ctx.suspend();
  }, [Ctx, play]);
  useEffect(() => () => { engine.current?.ctx.close().catch(() => {}); engine.current = null; }, []);
  return useMemo(() => ({ supported: !!Ctx, enabled, set, begin, babble }), [Ctx, enabled, set, begin, babble]);
}
