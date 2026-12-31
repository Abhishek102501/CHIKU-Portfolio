import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { animate, useInView, useMotionValue, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { projects } from '../../data/projects';
import { chikuSay } from '../../companion/say';
import VaultCard from './VaultCard';
import { clamp, measure, mod, offset, pose } from './orbit';

const N = projects.length;
const TURN = { type: 'spring', stiffness: 85, damping: 18, restDelta: 0.002, restSpeed: 0.01 };
const OPEN = { type: 'spring', stiffness: 62, damping: 16.5, restDelta: 0.001, restSpeed: 0.01 };
const CLOSE = { type: 'spring', stiffness: 80, damping: 19, restDelta: 0.001, restSpeed: 0.01 };
const DRAG_SLOP = 7;

export default function ProjectVault({ commentary }) {
  const still = useReducedMotion();
  const stage = useRef(null), cards = useRef([]), geo = useRef(null), closeRef = useRef(null);
  const rot = useMotionValue(still ? 0 : -2.4); // starts a little off so the ring turns into place on arrival
  const p = useMotionValue(0);
  const aim = useRef(0);          // where the ring is heading, in cards
  const waiting = useRef(null);   // a card on its way to the front, about to open
  const chosen = useRef(null);
  const [front, setFront] = useState(() => mod(Math.round(still ? 0 : -2.4), N)); // match the ring's starting pose so its visible cards preload first
  const [openIndex, setOpenIndex] = useState(null);
  const [leaving, setLeaving] = useState(false);
  const [said, setSaid] = useState('');

  /* Every frame goes straight to the DOM; React only hears about a new front card or an open or closed one. */
  const draw = useCallback(() => {
    const g = geo.current;
    if (!g) return;
    const r = rot.get(), t = p.get();
    cards.current.forEach((el, i) => {
      if (!el) return;
      const c = pose(i, N, r, t, i === chosen.current, g);
      const part = el.parts ??= Object.fromEntries([...el.querySelectorAll('[data-part]')].map((n) => [n.dataset.part, n]));
      el.style.transform = `translate(-50%,-50%) perspective(${g.persp}px) translate3d(${c.x.toFixed(2)}px,${c.y.toFixed(2)}px,${c.z.toFixed(2)}px) rotateY(${c.ry.toFixed(2)}deg) scale(${c.scale.toFixed(4)})`;
      el.style.zIndex = c.order;
      const size = `${c.w.toFixed(1)}|${c.h.toFixed(1)}`;
      if (el.size !== size) {
        el.size = size;
        el.style.width = `${c.w}px`; el.style.height = `${c.h}px`;
        part.img.style.width = `${c.iw}px`; part.img.style.height = `${c.ih}px`;
      }
      if (el.blur !== c.blur) { el.blur = c.blur; el.style.filter = c.blur ? `blur(${c.blur}px)` : 'none'; }
      part.shade.style.opacity = c.shade.toFixed(3);
      part.title.style.opacity = c.front * (1 - clamp(c.e * 3)); // side cards are half covered, so only the front one is captioned
      part.reflect.style.opacity = (0.26 * (1 - clamp(c.e * 4)) * (1 - c.shade)).toFixed(3);
      if (i === chosen.current) {
        const d = el.querySelector('.pv-details');
        if (d) { const k = clamp((c.e - 0.62) / 0.38); d.style.opacity = k; d.style.transform = `translateY(${(1 - k) * 16}px)`; el.querySelector('.pv-close').style.opacity = k; }
      }
    });
    stage.current.style.setProperty('--open', clamp(t).toFixed(3));
  }, [rot, p]);

  const expand = useCallback((i) => {
    waiting.current = null; chosen.current = i;
    setLeaving(false); setOpenIndex(i);
    animate(p, 1, still ? { duration: 0 } : OPEN);
  }, [p, still]);

  const turnTo = useCallback((target, velocity) => {
    aim.current = target;
    return animate(rot, target, still ? { duration: 0 } : { ...TURN, ...(velocity === undefined ? {} : { velocity }) });
  }, [rot, still]);

  useLayoutEffect(() => {
    const el = stage.current;
    const size = () => {
      geo.current = measure(el.clientWidth, el.clientHeight);
      const g = geo.current;
      el.classList.toggle('is-small', g.small);
      for (const k of ['pw', 'ph', 'iw', 'ih']) el.style.setProperty(`--${k}`, `${g[k]}px`);
      draw();
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);
    return () => ro.disconnect();
  }, [draw]);
  useLayoutEffect(draw); // a card that has just opened gets its place before the browser paints

  useEffect(() => {
    const a = rot.on('change', (r) => {
      draw();
      setFront(mod(Math.round(r), N));
      if (waiting.current !== null && Math.abs(offset(waiting.current, r, N)) < 0.06) expand(waiting.current);
    });
    const b = p.on('change', draw);
    return () => { a(); b(); };
  }, [rot, p, draw, expand]);

  const seen = useInView(stage, { once: true, amount: 0.35 });
  const inView = useInView(stage, { amount: 0.25 });
  useEffect(() => { // CHIKU shrinks aside while the vault is on screen (projects.css, mobile)
    if (inView) document.documentElement.dataset.projects = 'inview'; else delete document.documentElement.dataset.projects;
    return () => { delete document.documentElement.dataset.projects; };
  }, [inView]);
  useEffect(() => { if (seen && !still && aim.current === 0) turnTo(0); }, [seen, still, turnTo]);

  /* CHIKU points at the selected project and says its line himself: the front card in the
     orbit, the open card in the showcase, and back to the front card when it closes.
     Settled first, so spinning the ring does not make him stutter through every card. */
  const saidLine = useRef(false);
  useEffect(() => {
    if (!commentary || !inView) {
      if (saidLine.current) { saidLine.current = false; chikuSay(null); }
      return undefined;
    }
    const project = projects[openIndex ?? front];
    const t = setTimeout(() => { saidLine.current = true; chikuSay(project.chiku, { point: true, sticky: true, accent: project.accent }); }, openIndex !== null ? 200 : 450);
    return () => clearTimeout(t);
  }, [commentary, inView, front, openIndex]);
  useEffect(() => () => { if (saidLine.current) chikuSay(null); }, []);

  // Tell screen readers which project is in front once the ring settles
  useEffect(() => {
    if (!seen) return undefined;
    const t = setTimeout(() => setSaid(`${projects[front].title}, ${front + 1} of ${N}`), 500);
    return () => clearTimeout(t);
  }, [front, seen]);

  const locked = openIndex !== null;
  const move = useCallback((by) => { if (chosen.current === null) { waiting.current = null; turnTo(Math.round(aim.current) + by); } }, [turnTo]);
  const pick = useCallback((i) => {
    if (chosen.current !== null) return;
    const box = stage.current.getBoundingClientRect();
    if (box.top < 84 || box.bottom > window.innerHeight - 8) stage.current.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
    const by = offset(i, rot.get(), N);
    if (Math.abs(by) < 0.06) { turnTo(rot.get() + by); expand(i); return; }
    waiting.current = i;
    turnTo(Math.round(rot.get() + by));
    if (still) expand(i);
  }, [rot, turnTo, expand, still]);

  const close = useCallback(() => {
    if (chosen.current === null) return;
    const i = chosen.current;
    setLeaving(true);
    animate(p, 0, { ...(still ? { duration: 0 } : CLOSE), onComplete: () => {
      chosen.current = null; setOpenIndex(null); setLeaving(false);
      requestAnimationFrame(() => cards.current[i]?.querySelector('.pv-hit')?.focus({ preventScroll: true }));
    } });
  }, [p, still]);

  useEffect(() => {
    if (!locked) return undefined;
    closeRef.current?.focus({ preventScroll: true });
    document.documentElement.dataset.vault = 'open'; // CHIKU steps aside on narrower screens (projects.css)
    const key = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', key);
    return () => { delete document.documentElement.dataset.vault; document.removeEventListener('keydown', key); };
  }, [locked, close]);

  /* Drag and swipe: the ring follows the finger, then carries on with its momentum and settles on a card. */
  const drag = useRef(null), dragged = useRef(false);
  const down = (e) => {
    if (chosen.current !== null || e.button > 0 || !e.isPrimary) return;
    dragged.current = false;
    drag.current = { id: e.pointerId, x: e.clientX, from: rot.get(), on: false, last: e.clientX, at: e.timeStamp, v: 0 };
  };
  const drift = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!d.on) {
      if (Math.abs(e.clientX - d.x) < DRAG_SLOP) return;
      d.on = true; dragged.current = true; d.x = e.clientX; d.from = rot.get(); waiting.current = null; rot.stop();
      stage.current.setPointerCapture(e.pointerId); stage.current.classList.add('is-dragging');
    }
    const dt = Math.max(1, e.timeStamp - d.at);
    d.v = d.v * 0.6 + (-(e.clientX - d.last) / geo.current.step / dt) * 1000 * 0.4;
    d.last = e.clientX; d.at = e.timeStamp;
    rot.set(d.from - (e.clientX - d.x) / geo.current.step);
  };
  const drop = (e) => {
    const d = drag.current;
    drag.current = null;
    stage.current.classList.remove('is-dragging');
    if (!d?.on) return;
    const v = e.timeStamp - d.at > 90 ? 0 : clamp(d.v, -14, 14); // held still before letting go: no throw
    turnTo(Math.round(rot.get() + v * 0.28), v);
  };

  /* Wheel. Sideways always turns the ring. Up and down turns it only when the visitor has moved the pointer onto a card,
     so scrolling down the page never gets stuck here, and one full lap hands the wheel back to the page. */
  useEffect(() => {
    const el = stage.current;
    let armed = false, spun = 0, idle, last = 0, sx = 0, sy = 0;
    const onMove = (e) => { if (e.pointerType === 'mouse' && Math.hypot(e.clientX - sx, e.clientY - sy) > 4) { armed = !!e.target.closest?.('.pv-card'); sx = e.clientX; sy = e.clientY; } };
    const onScroll = () => { armed = false; };
    const onWheel = (e) => {
      if (chosen.current !== null || e.ctrlKey) return;
      if (e.timeStamp - last > 600) spun = 0; // a new scroll, not more of the last one
      last = e.timeStamp;
      const side = Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey;
      if (!side && (!armed || Math.abs(spun) >= N)) return;
      e.preventDefault();
      const px = (side && e.deltaX ? e.deltaX : e.deltaY) * (e.deltaMode === 1 ? 33 : 1);
      const by = clamp(px / 240, -1, 1);
      waiting.current = null; spun += by;
      turnTo(aim.current + by);
      clearTimeout(idle);
      idle = setTimeout(() => turnTo(Math.round(aim.current + 0.32 * Math.sign(by))), 150);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { clearTimeout(idle); el.removeEventListener('wheel', onWheel); el.removeEventListener('pointermove', onMove); window.removeEventListener('scroll', onScroll); };
  }, [turnTo]);

  const onKeyDown = (e) => {
    if (locked) return;
    const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!by) return;
    e.preventDefault(); move(by);
    if (e.target.matches('.pv-hit')) cards.current[mod(Math.round(aim.current), N)]?.querySelector('.pv-hit')?.focus({ preventScroll: true });
  };

  const now = projects[front];
  return (
    <div className={`pv${locked && !leaving ? ' is-open' : ''}`} style={{ '--pj-accent': now.accent }} role="group" aria-roledescription="carousel" aria-label="Projects" onKeyDown={onKeyDown}>
      <div ref={stage} className="pv-stage" onPointerDown={down} onPointerMove={drift} onPointerUp={drop} onPointerCancel={drop}
        onClickCapture={(e) => { if (dragged.current) { e.preventDefault(); e.stopPropagation(); dragged.current = false; } }}
        onClick={(e) => { if (locked && !e.target.closest('.pv-card.is-open')) close(); }}>
        <div className="pv-floor" aria-hidden="true" />
        <ul className="pv-ring">
          {projects.map((project, i) => {
            // Front + both neighbours preload their video (3 files max), so a
            // card arrives at the front already showing its first frame.
            const dist = Math.min(mod(i - front, N), mod(front - i, N));
            return (
              <VaultCard key={project.id} ref={(el) => { cards.current[i] = el; }} project={project} index={i} total={N} front={i === front} near={openIndex === null && dist <= 1} open={i === openIndex} dimmed={locked && i !== openIndex}
                onPick={pick} onClose={close} closeRef={closeRef} />
            );
          })}
        </ul>
      </div>
      <div className="pv-hud" inert={locked ? '' : undefined}>
        <div className="pv-nav">
          <button type="button" onClick={() => move(-1)} aria-label="Previous project"><ChevronLeft size={22} aria-hidden="true" /></button>
          <p><b>{now.title}</b><span>{now.kind}</span><span className="pv-count" aria-hidden="true">{front + 1} / {N}</span></p>
          <button type="button" onClick={() => move(1)} aria-label="Next project"><ChevronRight size={22} aria-hidden="true" /></button>
        </div>
        <div className="pv-index" role="group" aria-label="Jump to a project">
          {projects.map((project, i) => <button key={project.id} type="button" aria-current={i === front ? 'true' : undefined} onClick={() => { waiting.current = null; turnTo(Math.round(rot.get() + offset(i, rot.get(), N))); }}>{project.title}</button>)}
        </div>
      </div>
      <p className="pv-sr" aria-live="polite">{said}</p>
    </div>
  );
}
