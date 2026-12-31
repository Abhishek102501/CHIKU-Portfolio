import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, CalendarPlus, MessageCircle, Minus, X } from 'lucide-react';
import { companionConfig as cfg, SECTIONS } from './config';
import { useCompanionChat } from './useCompanionChat';
import ChatPanel from './ChatPanel';
import BookingExperience from './booking/BookingExperience';
import { useChikuVoice } from './voice/useChikuVoice';
import { connectMusic } from './robot/musicAdapter';
import { commentaryOn, onChikuSay } from './say';

const store = {
  get: (k) => { try { return sessionStorage.getItem(`companion:${k}`); } catch { return null; } },
  set: (k, v) => { try { sessionStorage.setItem(`companion:${k}`, v); } catch { /* private mode */ } },
};
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const NAVIGATE = /\b(show|take|go|open|scroll|see|where)\b/i;

function useViewport() {
  const read = () => {
    const v = window.visualViewport;
    const keyboard = v ? Math.max(0, window.innerHeight - v.height - v.offsetTop) : 0;
    return { w: document.documentElement.clientWidth, h: v?.height ?? window.innerHeight, keyboard: keyboard > 120 ? keyboard : 0 };
  };
  const [size, set] = useState(read);
  useEffect(() => {
    const f = () => set(read());
    window.addEventListener('resize', f); window.visualViewport?.addEventListener('resize', f); window.visualViewport?.addEventListener('scroll', f);
    return () => { window.removeEventListener('resize', f); window.visualViewport?.removeEventListener('resize', f); window.visualViewport?.removeEventListener('scroll', f); };
  }, []);
  return size;
}

export default function Companion({ activeSection, musicController, dancing = true, apiUrl = cfg.apiUrl, intro = false, onRobot, onReplay, booking = null, onBook, onBooked }) {
  const voice = useChikuVoice(); // chat replies only; the entrance is silent
  const view = useViewport();
  const mobile = view.w < cfg.mobileBreakpoint;
  const size = cfg.size[mobile ? 'mobile' : 'desktop'];
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(() => store.get('hidden') === '1');
  const [bubble, setBubble] = useState(null);
  const [menu, setMenu] = useState(false); // the choice shown when CHIKU is clicked
  const [webgl, setWebgl] = useState('loading'); // loading | ready | failed
  const [mood, setMood] = useState('idle');
  const [shift, setShift] = useState(0); // px moved left by dragging
  const [formFocus, setFormFocus] = useState(false);
  const [mounted, setMounted] = useState(0);

  const canvas = useRef(null), hit = useRef(null), robot = useRef(null), dock = useRef(null);
  const drag = useRef(null), suppressClick = useRef(false), openRef = useRef(open), introRef = useRef(intro), onRobotRef = useRef(onRobot), typing = useRef(false);
  openRef.current = open; introRef.current = intro; onRobotRef.current = onRobot;
  const act = () => robot.current?.controller;
  const busy = intro || !!booking; // CHIKU is performing on the full page
  const perform = useCallback((state, base) => { const c = robot.current?.controller; if (!c) return; if (base) c.setBase(base); if (state) c.play(state); }, []);
  const maxShift = Math.max(0, view.w - size.width - cfg.position.right * 2 - (mobile ? 0 : 80));
  const offset = mobile ? 0 : Math.min(shift, maxShift);

  const goTo = useCallback((id) => {
    const el = document.getElementById(id), me = canvas.current?.getBoundingClientRect();
    if (!el) return;
    el.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth' });
    const right = me ? me.left + me.width / 2 < window.innerWidth / 2 : false;
    act()?.play('pointing', { direction: { x: right ? 1 : -1, y: 0.55 } });
  }, []);

  const chat = useCompanionChat({
    thinking: () => { voice.begin(); act()?.play('thinking'); },
    talking: () => act()?.play('talking'),
    speak: (c) => { act()?.say(c); if (openRef.current) voice.babble(c); },
    error: () => { act()?.setBase('idle'); act()?.play('error'); },
    reply: ({ emotion, section, question, booking: hints }) => {
      const c = act();
      c?.setBase(openRef.current && typing.current ? 'listening' : 'idle');
      if (hints) { act()?.play('happy'); setTimeout(() => { if (openRef.current) startBooking(hints); }, 900); return; }
      if (section && NAVIGATE.test(question)) goTo(section);
      else if (emotion) c?.play(emotion);
    },
  }, apiUrl);

  // Three.js is fetched only here, after the page has rendered.
  useEffect(() => {
    if (hidden) return undefined;
    let dead = false, idleId, timer;
    const load = () => import('./robot/mountRobot').then(({ mountRobot }) => {
      if (dead) return;
      robot.current = mountRobot(canvas.current, { palette: cfg.palette, reducedMotion: reduced(), sleepAfter: cfg.sleepAfterSeconds, onChange: setMood });
      setWebgl('ready');
      if (!introRef.current) robot.current.controller.play('greeting');
      onRobotRef.current?.(robot.current);
      setMounted((n) => n + 1);
      if (!introRef.current && !store.get('greeted')) { store.set('greeted', '1'); if (!openRef.current) setBubble({ text: cfg.opening }); }
    }).catch(() => { if (!dead) { setWebgl('failed'); onRobotRef.current?.(null, true); } });
    if (window.requestIdleCallback) idleId = window.requestIdleCallback(load, { timeout: 2000 });
    else timer = setTimeout(load, 600);
    return () => { dead = true; if (idleId) window.cancelIdleCallback(idleId); clearTimeout(timer); onRobotRef.current?.(null); robot.current?.dispose(); robot.current = null; };
  }, [hidden]);

  useEffect(() => (musicController && act() ? connectMusic(musicController, act()) : undefined), [musicController, mounted]);
  useEffect(() => { if (act()) act().dance = dancing; }, [dancing, mounted]);

  // Notice the visitor
  useEffect(() => {
    let last = 0;
    const poke = () => act()?.poke();
    const move = (e) => {
      if (e.pointerType === 'touch' || e.timeStamp - last < 30 || drag.current?.moved) return;
      last = e.timeStamp;
      const r = canvas.current?.getBoundingClientRect();
      if (!r || !act()) return;
      const dx = e.clientX - (r.left + r.width / 2), dy = r.top + r.height * 0.36 - e.clientY;
      act().look(dx / (Math.abs(dx) + 220), dy / (Math.abs(dy) + 260)); // eases off with distance
      act().poke();
    };
    const focus = (e) => setFormFocus(e.type === 'focusin' && !dock.current?.contains(e.target) && !!e.target.matches?.('input,textarea'));
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('scroll', poke, { passive: true });
    window.addEventListener('keydown', poke);
    document.addEventListener('focusin', focus); document.addEventListener('focusout', focus);
    return () => {
      window.removeEventListener('pointermove', move); window.removeEventListener('scroll', poke); window.removeEventListener('keydown', poke);
      document.removeEventListener('focusin', focus); document.removeEventListener('focusout', focus);
    };
  }, []);

  // Entrance: start clean, and say one line when CHIKU lands in the corner
  const wasIntro = useRef(intro);
  useEffect(() => {
    if (intro) { setOpen(false); setBubble(null); setHidden(false); setShift(0); }
    else if (wasIntro.current) { store.set('greeted', '1'); store.set('hidden', '0'); setBubble({ text: cfg.afterIntro }); }
    wasIntro.current = intro;
  }, [intro]);

  const wasBooking = useRef(false);
  useEffect(() => {
    if (booking) { setOpen(false); setMenu(false); setBubble(null); setHidden(false); } else if (wasBooking.current) hit.current?.focus({ preventScroll: true });
    wasBooking.current = !!booking;
  }, [booking]);
  const startBooking = (hints) => onBook?.({ ...hints, greeted: true });

  // One remark per section per visit
  useEffect(() => {
    const line = cfg.remarks[activeSection];
    if (!line || (activeSection === 'projects' && !commentaryOn()) || hidden || busy || menu || openRef.current || webgl !== 'ready' || store.get(`seen-${activeSection}`)) return undefined;
    const t = setTimeout(() => {
      if (openRef.current || document.documentElement.dataset.projects) return; // the vault hands him each project's line itself
      store.set(`seen-${activeSection}`, '1'); setBubble({ text: line });
      if (!act()?.busy) act()?.play('curious');
    }, 1400);
    return () => clearTimeout(t);
  }, [activeSection, hidden, webgl, busy, menu]);

  useEffect(() => {
    if (!bubble || bubble.sticky) return undefined;
    const t = setTimeout(() => setBubble(null), activeSection === 'projects' ? 5000 : 9000); // short where cards sit behind it
    return () => clearTimeout(t);
  }, [bubble]);

  // Lines sent by the page, such as a remark about the project just picked. null clears the bubble.
  const free = !hidden && !busy && !menu && !open;
  const pointAtProject = useCallback(() => {
    const me = canvas.current?.getBoundingClientRect();
    act()?.play('pointing', { direction: { x: me && me.left + me.width / 2 < window.innerWidth / 2 ? 1 : -1, y: 0.55 } });
  }, []);
  useEffect(() => onChikuSay((line) => {
    if (!line) { setBubble(null); return; }
    if (!free) return;
    setBubble(typeof line === 'string' ? { text: line } : line);
    pointAtProject();
  }), [free, pointAtProject]);
  // While a project line is up he keeps gesturing at it: point, rest, point again.
  const pointing = !!bubble?.point && free;
  useEffect(() => {
    if (!pointing || reduced()) return undefined;
    const t = setInterval(() => { if (!act()?.busy) pointAtProject(); }, 4600);
    return () => clearInterval(t);
  }, [pointing, pointAtProject]);

  const openMenu = () => { setBubble(null); setMenu(true); act()?.poke(); act()?.play('greeting'); };
  const openChat = () => { setBubble(null); setMenu(false); setOpen(true); act()?.poke(); if (!act()?.busy) act()?.play('happy'); };
  const closeChat = () => {
    setOpen(false); typing.current = false;
    if (chat.status === 'ready') { act()?.setBase('idle'); if (chat.messages.length) act()?.play('goodbye'); }
    hit.current?.focus({ preventScroll: true });
  };
  const onTyping = (on) => {
    typing.current = on;
    if (chat.status === 'thinking' || chat.status === 'talking') return;
    const r = canvas.current?.getBoundingClientRect();
    if (r && act()) act().chat = { x: r.left + r.width / 2 > window.innerWidth / 2 ? -0.7 : 0.7, y: 0 };
    act()?.setBase(on ? 'listening' : 'idle');
  };
  const hide = () => { setOpen(false); setMenu(false); setBubble(null); setHidden(true); setWebgl('loading'); store.set('hidden', '1'); };
  const show = () => { store.set('hidden', '0'); setHidden(false); };

  // Mouse drag slides the robot along the bottom edge; touch is left alone so scrolling never breaks.
  const down = (e) => { if (e.pointerType !== 'mouse' || e.button || mobile) return; suppressClick.current = false; drag.current = { x: e.clientX, from: offset, lastX: e.clientX, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); };
  const moveDrag = (e) => {
    const d = drag.current; if (!d) return;
    if (!d.moved && Math.abs(e.clientX - d.x) < 6) return;
    if (!d.moved) { d.moved = true; setBubble(null); act()?.play('dragged'); }
    const c = act(); if (c) c.ctx.drag = Math.max(-1, Math.min(1, c.ctx.drag + (e.clientX - d.lastX) * 0.02));
    d.lastX = e.clientX; setShift(Math.min(Math.max(d.from + d.x - e.clientX, 0), maxShift));
  };
  const up = () => { if (drag.current?.moved) { suppressClick.current = true; act()?.setBase('idle'); act()?.play('surprised'); } drag.current = null; };

  if (hidden && !booking) {
    return (
      <button type="button" onClick={show} aria-label={`Bring back ${cfg.name}`} title={`Bring back ${cfg.name}`}
        className="fixed grid place-items-center w-12 h-12 rounded-full text-[#ff9a2e] border border-orange-400/50 hover:bg-orange-400/10 transition-colors"
        style={{ right: 16, bottom: 'calc(16px + env(safe-area-inset-bottom))', zIndex: cfg.zIndex, background: 'rgba(4,11,18,.94)' }}>
        <Bot size={22} />
      </button>
    );
  }

  const right = cfg.position.right + offset, onLeft = view.w - right - size.width / 2 < view.w / 2;
  const room = onLeft ? right - 24 : view.w - right - size.width - 24;
  const panel = mobile
    ? { left: 10, right: 10, bottom: view.keyboard ? view.keyboard + 8 : `calc(${size.height - 6}px + env(safe-area-inset-bottom))`, height: view.keyboard ? view.h - 20 : Math.min(460, view.h - size.height - 24) }
    : { [onLeft ? 'left' : 'right']: (onLeft ? view.w - right : right + size.width) - 4, bottom: 24, width: Math.min(372, room), height: Math.min(540, view.h - 48) };
  const away = mobile && !busy && (formFocus || (open && view.keyboard > 0));

  return (
    <div ref={dock} className="fixed inset-0 pointer-events-none" style={{ zIndex: busy ? 60 : cfg.zIndex }}>
      <AnimatePresence>
        {open && <ChatPanel key="panel" chat={chat} onBook={startBooking} style={panel} origin={mobile ? 'bottom right' : onLeft ? 'bottom left' : 'bottom right'} autoFocus={!mobile}
          voice={voice} onVoice={() => voice.set(!voice.enabled)} mood={mood} onReplay={onReplay} onClose={closeChat} onTyping={onTyping}
          onSection={(s) => { if (mobile) { setOpen(false); hit.current?.focus({ preventScroll: true }); } goTo(s); }} />}
      </AnimatePresence>

      {booking && <BookingExperience robot={webgl === 'ready' ? robot.current : null} act={perform} view={view} apiUrl={apiUrl} hints={booking} onClosed={onBooked} />}

      <div className="companion-dock absolute transition-[opacity,transform] duration-300"
        style={{ right, bottom: `calc(${cfg.position.bottom}px + env(safe-area-inset-bottom))`, width: size.width, height: size.height, opacity: away ? 0 : 1, transform: away ? 'translateY(40%)' : 'none', visibility: away ? 'hidden' : 'visible' }}>
        <AnimatePresence>
          {bubble && !open && !busy && !menu && (
            <motion.div key={bubble.text} initial={{ opacity: 0, y: 10, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 4 }}
              transition={reduced() ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 24 }}
              className={`companion-bubble${bubble.point ? ' companion-bubble--point' : ''} absolute flex items-start pointer-events-auto rounded-2xl w-[min(300px,80vw)]`}
              style={{ bottom: '102%', [onLeft ? 'left' : 'right']: 0, '--bubble-accent': bubble.accent || '#00f5ff', background: 'rgba(4,11,18,.96)', border: `1px solid ${bubble.point ? 'color-mix(in srgb, var(--bubble-accent) 55%, transparent)' : 'rgba(0,245,255,.3)'}`, boxShadow: '0 10px 30px rgba(0,0,0,.5)' }}>
              <button type="button" onClick={openChat} className="flex-1 text-left pl-4 py-3 text-[15px] leading-snug text-slate-100">{bubble.point && <b className="text-[#ffb266]">CHIKU: </b>}{bubble.text}</button>
              <button type="button" onClick={() => setBubble(null)} aria-label="Dismiss" className="w-9 h-9 grid place-items-center text-slate-400 hover:text-white shrink-0"><X size={14} /></button>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {menu && !open && !busy && (
            <motion.div key="menu" role="group" aria-label={cfg.menu} initial={{ opacity: 0, y: 8, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 4 }} transition={{ duration: 0.22 }}
              onKeyDown={(e) => { if (e.key === 'Escape') { setMenu(false); hit.current?.focus({ preventScroll: true }); } }}
              className="absolute pointer-events-auto rounded-2xl p-3.5 w-[min(260px,76vw)]"
              style={{ bottom: '94%', [onLeft ? 'left' : 'right']: 4, background: 'rgba(12,10,8,.96)', border: '1px solid rgba(255,122,0,.45)', boxShadow: '0 14px 36px rgba(0,0,0,.55)' }}>
              <p className="text-[14px] font-medium text-white pr-7 leading-snug">{cfg.menu}</p>
              <button type="button" onClick={() => setMenu(false)} aria-label="Dismiss" className="absolute right-1 top-1 w-9 h-9 grid place-items-center text-slate-400 hover:text-white"><X size={14} /></button>
              <button type="button" autoFocus onClick={() => startBooking({})} className="mt-3 w-full min-h-[44px] rounded-xl flex items-center justify-center gap-2 text-[14px] font-semibold text-[#160a00] bg-[#ff7a00] hover:bg-[#ff9430] transition-colors"><CalendarPlus size={16} /> Book a meeting</button>
              <button type="button" onClick={openChat} className="mt-2 w-full min-h-[44px] rounded-xl flex items-center justify-center gap-2 text-[14px] text-slate-200 border border-white/20 hover:border-[#ffb347] transition-colors"><MessageCircle size={16} /> Ask me something</button>
            </motion.div>
          )}
        </AnimatePresence>

        {bubble?.point && !open && !busy && !menu && <span aria-hidden="true" className={`companion-point-beam${onLeft ? ' is-flipped' : ''}`} style={{ '--bubble-accent': bubble.accent || '#00f5ff' }} />}
        <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 w-full h-full transition-opacity duration-700" style={{ opacity: webgl === 'ready' ? 1 : 0 }} />
        {webgl === 'failed' && !busy && <Bot aria-hidden="true" size={52} className="absolute right-4 bottom-6 text-[#ff8a1f]" />}
        {mood === 'sleeping' && !busy && <span aria-hidden="true" className="companion-zzz">z</span>}

        {/* Only the robot's silhouette catches the pointer, not the whole canvas */}
        <button ref={hit} type="button" aria-expanded={open || menu} aria-label={open ? 'Close chat' : `Talk to ${cfg.name}`}
          hidden={busy} onClick={() => { if (suppressClick.current) { suppressClick.current = false; return; } if (open) closeChat(); else if (menu) setMenu(false); else if (chat.messages.length) openChat(); else openMenu(); }}
          onPointerDown={down} onPointerMove={moveDrag} onPointerUp={up} onPointerCancel={up} onDragStart={(e) => e.preventDefault()}
          onPointerEnter={() => { if (act()?.state === 'idle') act().play('attention'); }}
          className="companion-hit absolute pointer-events-auto rounded-[28px] cursor-pointer" style={{ left: '18%', right: '18%', top: '19%', bottom: '8%' }} />
        {!open && !busy && !menu && (
          <button type="button" onClick={hide} aria-label={`Hide ${cfg.name}`} title="Hide"
            className="companion-hide absolute right-0 bottom-0 w-8 h-8 grid place-items-center rounded-full pointer-events-auto text-slate-300 border border-white/20 hover:text-white" style={{ background: 'rgba(4,11,18,.9)' }}>
            <Minus size={14} />
          </button>
        )}
      </div>
    </div>
  );
}
