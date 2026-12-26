import { Loader2, Pause, Play, Repeat, Repeat1, SkipBack, SkipForward, Volume1, Volume2, VolumeX } from 'lucide-react';

const icon = 'w-10 h-10 grid place-items-center rounded-lg text-slate-300 hover:text-white hover:bg-white/5 transition-colors disabled:opacity-35';
const LOOP = { all: 'Repeat: all tracks', one: 'Repeat: this track', off: 'Repeat: off' };

export function PlayButton({ controller, status, className = '' }) {
  const on = status === 'playing' || status === 'loading';
  return (
    <button type="button" onClick={() => controller.toggle()} disabled={!controller.playlist.length} aria-label={on ? 'Pause music' : 'Play music'}
      className={`grid place-items-center rounded-full text-[#020408] disabled:opacity-35 ${className}`} style={{ background: '#00f5ff' }}>
      {status === 'loading' ? <Loader2 size={18} className="animate-spin" /> : on ? <Pause size={18} /> : <Play size={18} className="translate-x-px" />}
    </button>
  );
}

export default function MusicControls({ controller, state }) {
  const { status, volume, muted, loop } = state, empty = !controller.playlist.length;
  const Volume = muted || !volume ? VolumeX : volume < 0.5 ? Volume1 : Volume2;
  return (
    <>
      <div className="flex items-center justify-center gap-2">
        <button type="button" className={icon} disabled={empty} onClick={() => controller.previous()} aria-label="Previous track"><SkipBack size={18} /></button>
        <PlayButton controller={controller} status={status} className="w-12 h-12" />
        <button type="button" className={icon} disabled={empty} onClick={() => controller.next()} aria-label="Next track"><SkipForward size={18} /></button>
        <button type="button" className={`${icon} ${loop === 'off' ? '' : '!text-cyan-300'}`} onClick={() => controller.cycleLoop()} aria-label={LOOP[loop]} title={LOOP[loop]}>
          {loop === 'one' ? <Repeat1 size={17} /> : <Repeat size={17} />}
        </button>
      </div>
      <div className="flex items-center gap-1">
        <button type="button" className={icon} onClick={() => controller.toggleMute()} aria-pressed={muted} aria-label="Mute"><Volume size={18} /></button>
        <input type="range" min="0" max="100" value={muted ? 0 : Math.round(volume * 100)} onChange={(e) => controller.setVolume(e.target.value / 100)}
          aria-label="Volume" className="music-range flex-1 min-w-0" style={{ '--level': `${muted ? 0 : volume * 100}%` }} />
      </div>
    </>
  );
}
