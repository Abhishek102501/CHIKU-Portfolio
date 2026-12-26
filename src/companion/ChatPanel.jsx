import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, CalendarPlus, Clapperboard, RotateCcw, Send, Volume2, VolumeX, X } from 'lucide-react';
import { companionConfig, SECTIONS } from './config';

const STATUS = { thinking: 'CHIKU is thinking…', talking: 'CHIKU is talking…', error: 'Something went wrong' };
const MOOD = { listening: 'CHIKU is listening', dancing: 'CHIKU is dancing', headbob: 'CHIKU is vibing', sleeping: 'CHIKU is taking a break' };

// Turn plain URLs and emails into links; everything else stays text (no HTML injection).
function RichText({ text }) {
  return text.split(/(https?:\/\/[^\s)]+[^\s).,]|[\w.+-]+@[\w-]+\.[\w.]*\w)/g).map((part, i) => {
    if (i % 2 === 0) return part;
    const web = part.startsWith('http');
    return (
      <a key={i} href={web ? part : `mailto:${part}`} target={web ? '_blank' : undefined} rel={web ? 'noreferrer' : undefined}
        className="text-cyan-300 underline decoration-cyan-300/40 underline-offset-2 hover:decoration-cyan-300 break-all">
        {web ? part.replace(/^https?:\/\//, '') : part}
      </a>
    );
  });
}

export default function ChatPanel({ chat, onBook, mood, onReplay, style, origin, voice, onVoice, onClose, onTyping, onSection, autoFocus }) {
  const { messages, status, spoken, ask, retry } = chat;
  const [draft, setDraft] = useState('');
  const input = useRef(null), log = useRef(null);
  const busy = status === 'thinking' || status === 'talking';

  useEffect(() => { if (autoFocus) input.current?.focus({ preventScroll: true }); }, [autoFocus]);
  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; }, []); // reopen at the latest message
  useEffect(() => {
    const el = log.current; // follow new text unless the reader has scrolled up
    if (el && el.scrollHeight - el.scrollTop - el.clientHeight < 140) el.scrollTop = el.scrollHeight;
  }, [messages, status]);

  const submit = (e) => {
    e.preventDefault();
    if (busy || !draft.trim()) return;
    ask(draft); setDraft(''); onTyping(false);
    requestAnimationFrame(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; });
  };

  return (
    <motion.section
      role="dialog" aria-label={`Chat with ${companionConfig.name}`}
      initial={{ opacity: 0, scale: 0.94, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: 8 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }}
      className="fixed flex flex-col overflow-hidden rounded-2xl pointer-events-auto text-left"
      style={{
        ...style, transformOrigin: origin, background: 'rgba(4, 11, 18, 0.96)', backdropFilter: 'blur(20px)',
        border: '1px solid rgba(0,245,255,0.28)', boxShadow: '0 24px 60px rgba(0,0,0,.6), 0 0 28px rgba(0,245,255,.1)',
      }}
    >
      <header className="flex items-center gap-2 pl-4 pr-2 py-2.5 border-b border-cyan-500/15">
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-[13px] font-semibold text-white truncate">{companionConfig.name}</h2>
          <p className="text-xs text-slate-400 truncate">{STATUS[status] ?? MOOD[mood] ?? 'Your AI sidekick'}</p>
        </div>
        <button type="button" onClick={() => onBook({})} aria-label="Book a meeting" title="Book a meeting" className="w-10 h-10 grid place-items-center rounded-lg text-[#ff9a2e] hover:bg-white/5 transition-colors"><CalendarPlus size={18} /></button>
        {onReplay && (
          <button type="button" onClick={onReplay} aria-label="Replay CHIKU's intro" title="Replay CHIKU's intro" className="w-10 h-10 grid place-items-center rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"><Clapperboard size={17} /></button>
        )}
        {voice.supported && (
          <button type="button" onClick={onVoice} aria-pressed={voice.enabled} aria-label="CHIKU's voice" title="CHIKU's voice"
            className={`w-10 h-10 grid place-items-center rounded-lg transition-colors hover:bg-white/5 ${voice.enabled ? 'text-cyan-300' : 'text-slate-400'}`}>
            {voice.enabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
        )}
        <button type="button" onClick={onClose} aria-label="Close chat" className="w-10 h-10 grid place-items-center rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors">
          <X size={18} />
        </button>
      </header>

      <div ref={log} className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-4 space-y-3 text-[14px] leading-relaxed">
        <p className="text-slate-200 max-w-[92%]">{companionConfig.opening}</p>
        {messages.map((m) => (m.role === 'user' ? (
          <p key={m.id} className="ml-auto w-fit max-w-[85%] px-3.5 py-2 rounded-2xl rounded-br-md text-cyan-50 whitespace-pre-wrap break-words" style={{ background: 'rgba(0,245,255,.14)' }}>{m.text}</p>
        ) : (
          <div key={m.id} className="max-w-[94%] text-slate-200">
            <p className="whitespace-pre-wrap break-words"><RichText text={m.text} /></p>
            {m.booking && (
              <button type="button" onClick={() => onBook(m.booking)} className="mt-2 inline-flex items-center gap-2 min-h-[40px] px-4 rounded-lg text-[13px] font-semibold text-[#160a00] bg-[#ff7a00] hover:bg-[#ff9430] transition-colors"><CalendarPlus size={15} /> Book a meeting</button>
            )}
            {m.section && (
              <button type="button" onClick={() => onSection(m.section)} className="mt-2 inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg text-[13px] text-cyan-300 border border-cyan-400/30 hover:bg-cyan-400/10 transition-colors">
                Go to {SECTIONS[m.section]} <ArrowRight size={14} />
              </button>
            )}
            {m.retry && !busy && (
              <button type="button" onClick={() => retry(m.id, m.retry)} className="mt-2 inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg text-[13px] text-orange-300 border border-orange-400/40 hover:bg-orange-400/10 transition-colors">
                <RotateCcw size={13} /> Try again
              </button>
            )}
          </div>
        )))}
        {status === 'thinking' && <p className="text-slate-400">Hmm, let me think about that…</p>}
        {messages.length === 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {companionConfig.suggestions.map((s) => (
              <button key={s} type="button" onClick={() => ask(s)} className="min-h-[36px] px-3 rounded-lg text-[13px] text-slate-300 border border-white/15 hover:border-cyan-400/50 hover:text-white transition-colors">{s}</button>
            ))}
          </div>
        )}
      </div>
      <p className="sr-only" role="status">{spoken}</p>

      <form onSubmit={submit} className="flex items-center gap-2 p-2.5 border-t border-cyan-500/15">
        <input
          ref={input} value={draft} maxLength={600} aria-label="Your question" placeholder="Type a question" autoComplete="off" enterKeyHint="send"
          onChange={(e) => { setDraft(e.target.value); onTyping(!!e.target.value); }} onBlur={() => onTyping(false)}
          className="flex-1 min-w-0 h-11 px-3.5 rounded-xl bg-white/5 border border-white/10 text-white text-base md:text-sm placeholder:text-slate-400 focus:border-cyan-400/60"
        />
        <button type="submit" disabled={busy || !draft.trim()} aria-label="Send" className="w-11 h-11 grid place-items-center rounded-xl text-[#020408] transition-opacity disabled:opacity-35" style={{ background: '#00f5ff' }}>
          <Send size={17} />
        </button>
      </form>
    </motion.section>
  );
}
