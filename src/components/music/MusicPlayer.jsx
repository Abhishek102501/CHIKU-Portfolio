import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Music, X } from 'lucide-react';
import AudioVisualizer from './AudioVisualizer';
import MusicControls, { PlayButton } from './MusicControls';
import './music.css';

const LABEL = { idle: 'Ready to play', loading: 'Loading…', playing: 'Now playing', paused: 'Paused' };
const surface = { background: 'rgba(4,11,18,.95)', border: '1px solid rgba(0,245,255,.28)', backdropFilter: 'blur(20px)' };

const PREVIEW_MS = 20000; // play this long, then ask whether to keep going
const CHOICE_KEY = 'chiku-music-choice';

/**
 * Tries to start music on visit. Browsers block sound until the visitor interacts,
 * so if autoplay is refused it starts on the first click/tap/keypress anywhere instead.
 * After 20s of playing it asks Continue / Stop (once per session).
 * `dancing`/`onDancing` is optional and only shown when a robot is listening.
 */
export default function MusicPlayer({ controller, dancing, onDancing, invite }) {
  const state = useSyncExternalStore(controller.subscribe, controller.snapshot);
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState(false);
  const root = useRef(null), toggle = useRef(null);
  const preview = useRef('pending'); // pending | timing | done
  const { status, error, index } = state, track = controller.track, tracks = controller.playlist;

  useEffect(() => () => controller.destroy(), [controller]);

  // Autoplay attempt + first-interaction fallback.
  useEffect(() => {
    if (!controller.playlist.length || sessionStorage.getItem(CHOICE_KEY)) { preview.current = 'done'; return undefined; }
    let alive = true;
    // No autoplay attempt on visit: browsers block sound anyway, and the attempt
    // would download the whole track competing with page load. Start on first interaction.
    const start = () => { if (alive && controller.snapshot().status === 'idle') controller.play(undefined, { silent: true }); };
    const onInteract = (e) => { if (!root.current?.contains(e.target)) start(); };
    const events = ['pointerdown', 'touchstart', 'keydown'];
    events.forEach((ev) => document.addEventListener(ev, onInteract, { passive: true }));
    return () => { alive = false; events.forEach((ev) => document.removeEventListener(ev, onInteract)); };
  }, [controller]);

  // 20s of actual playing, then ask. Pausing before that counts as the visitor's answer.
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (preview.current === 'done' || asking) return;
    if (status === 'playing' && preview.current === 'pending') {
      preview.current = 'timing';
      timer.current = setTimeout(() => { if (controller.snapshot().status === 'playing') setAsking(true); }, PREVIEW_MS);
    } else if ((status === 'paused' || status === 'idle') && preview.current === 'timing') {
      clearTimeout(timer.current); preview.current = 'done';
    }
  }, [status, asking, controller]);

  const choose = (keep) => {
    sessionStorage.setItem(CHOICE_KEY, keep ? 'continue' : 'stop');
    preview.current = 'done'; setAsking(false);
    if (!keep) controller.pause();
  };
  useEffect(() => {
    if (!open) return undefined;
    const outside = (e) => { if (!root.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  if (!tracks.length && !import.meta.env.DEV) return null; // nothing to play yet, so nothing to show visitors

  return (
    <div ref={root} className="fixed right-4 top-4 z-[44] flex flex-col items-end" onPointerEnter={() => controller.preload?.()} onFocus={() => controller.preload?.()}
      onKeyDown={(e) => { if (e.key === 'Escape' && open) { setOpen(false); toggle.current?.focus(); } }}>
      <div className="flex items-center gap-1 p-1 rounded-full" style={surface}>
        <PlayButton controller={controller} status={status} className="w-10 h-10" />
        {invite && !open && status === 'idle' && track && (
          <button type="button" onClick={() => controller.play()} className="hidden sm:block h-10 px-2 font-display text-[12px] font-semibold text-white hover:text-cyan-300 transition-colors">Drop the beat</button>
        )}
        <button ref={toggle} type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={open ? 'Close music player' : 'Open music player'}
          className="w-10 h-10 grid place-items-center rounded-full text-cyan-300 hover:bg-white/5 transition-colors">{open ? <X size={17} /> : <Music size={17} />}</button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.section aria-label="Music player" initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }} className="mt-2 p-4 rounded-2xl w-[min(290px,calc(100vw-2rem))] space-y-3"
            style={{ ...surface, transformOrigin: 'top right', boxShadow: '0 20px 50px rgba(0,0,0,.55), 0 0 24px rgba(0,245,255,.08)' }}>
            {track ? (
              <>
                <div>
                  <p className={`text-xs ${error ? 'text-orange-300' : 'text-slate-400'}`} role="status">{error ? `${error}${tracks.length > 1 ? ' Try the next one.' : ''}` : LABEL[status]}</p>
                  <h2 className="font-display text-[13px] font-semibold text-white mt-1 break-words">{track.title}</h2>
                  {track.artist && <p className="text-[13px] text-slate-300 break-words">{track.artist}</p>}
                </div>
                <AudioVisualizer controller={controller} playing={status === 'playing'} />
              </>
            ) : <p className="text-[13px] leading-relaxed text-slate-300">No tracks yet. Put audio files in <code>public/music</code> and list them in <code>playlist.js</code>. Visitors won't see this player until then.</p>}
            <MusicControls controller={controller} state={state} />
            {tracks.length > 1 && (
              <ol className="max-h-36 overflow-y-auto overscroll-contain border-t border-white/10 pt-2">
                {tracks.map((t, i) => (
                  <li key={t.src}><button type="button" onClick={() => controller.play(i)} aria-current={i === index ? 'true' : undefined}
                    className={`w-full text-left min-h-[36px] px-2 rounded-lg text-[13px] truncate hover:bg-white/5 ${i === index ? 'text-cyan-300' : 'text-slate-300'}`}>{t.title}</button></li>
                ))}
              </ol>
            )}
            {onDancing && track && (
              <label className="flex items-center justify-between min-h-[36px] text-[13px] text-slate-200 cursor-pointer border-t border-white/10 pt-2">
                CHIKU dances along
                <input type="checkbox" checked={dancing} onChange={(e) => onDancing(e.target.checked)} className="w-4 h-4 accent-cyan-400" />
              </label>
            )}
          </motion.section>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {asking && (
          <motion.div role="dialog" aria-label="Keep the music playing?" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-5 left-0 right-0 mx-auto z-[60] w-[min(340px,calc(100vw-2rem))] rounded-2xl p-4 text-center"
            style={{ ...surface, boxShadow: '0 20px 50px rgba(0,0,0,.55), 0 0 24px rgba(0,245,255,.12)' }}>
            <p className="font-display text-sm font-semibold text-white">Keep the music playing?</p>
            {track && <p className="text-[13px] text-slate-300 mt-1 truncate">{track.title}{track.artist ? ` — ${track.artist}` : ''}</p>}
            <div className="flex gap-2 mt-3">
              <button type="button" onClick={() => choose(true)} className="flex-1 min-h-[44px] rounded-full font-display text-[13px] font-semibold text-[#020408]" style={{ background: '#00f5ff' }}>Continue</button>
              <button type="button" onClick={() => choose(false)} className="flex-1 min-h-[44px] rounded-full font-display text-[13px] font-semibold text-slate-200 border border-white/20 hover:bg-white/5 transition-colors">Stop music</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
