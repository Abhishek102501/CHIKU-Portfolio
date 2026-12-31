import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Github, X } from 'lucide-react';
import { STATUS, byId, projects, rows } from '../../data/projects';
import { chikuSay } from '../../companion/say';
import ProjectPreview from './ProjectPreview';
import ProjectTechBadges from './ProjectTechBadges';
import './orbital.css';

/* 3D Orbital Project Vault.
   Cards sit on a horizontal circle: offset angle -> x = R*sin, z = R*(cos-1),
   rotateY toward viewer. Rotation is a free float (infinite, wraps naturally);
   release applies inertia then a spring snap to the nearest card. Selecting a
   card rotates it to the front, then the SAME element pulls toward the viewer
   and expands in place into the detail showcase (no modal, no navigation);
   closing reverses it back to its exact orbit slot. */

const FILTERS = [
  { id: 'all', label: 'All projects', items: projects.map((p) => p.id) },
  ...rows.map((r) => ({ id: r.id, label: r.title.replace(' Projects', ''), items: [...new Set(r.items)] })),
];
const wrap180 = (a) => ((a + 180) % 360 + 360) % 360 - 180;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const reduced = () => typeof window !== 'undefined'
  && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function OrbitalVault({ commentary }) {
  const [filter, setFilter] = useState('all');
  const items = useMemo(
    () => (FILTERS.find((f) => f.id === filter)?.items ?? []).map((id) => byId[id]).filter(Boolean),
    [filter],
  );
  const n = items.length;
  const step = 360 / Math.max(n, 1);
  const [angle, setAngle] = useState(0);
  const [expandedId, setExpandedId] = useState(null);
  const [closingId, setClosingId] = useState(null);
  const [width, setWidth] = useState(960);
  const stageRef = useRef(null);
  const angleRef = useRef(0);
  const animRef = useRef(null);
  const dragRef = useRef(null);
  const pendingRef = useRef(null); // project id to expand once rotation lands
  const cardRefs = useRef({});
  const closeRef = useRef(null);

  const setA = useCallback((a) => { angleRef.current = a; setAngle(a); }, []);
  const stopAnim = () => { if (animRef.current) cancelAnimationFrame(animRef.current); animRef.current = null; };

  /* Spring-animate angle to target (deg), then run cb. */
  const animateTo = useCallback((target, cb) => {
    stopAnim();
    if (reduced()) { setA(target); cb?.(); return; }
    let v = 0; let last = performance.now();
    const tick = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05); last = now;
      const x = angleRef.current;
      v += ((target - x) * 90 - v * 16) * dt; // stiff, slightly underdamped spring
      const nx = x + v * dt;
      if (Math.abs(target - nx) < 0.05 && Math.abs(v) < 2) { setA(target); animRef.current = null; cb?.(); return; }
      setA(nx);
      animRef.current = requestAnimationFrame(tick);
    };
    animRef.current = requestAnimationFrame(tick);
  }, [setA]);

  const frontIndex = ((Math.round(-angle / step) % n) + n) % n;
  const front = items[frontIndex];

  const rotateBy = useCallback((dir) => {
    if (expandedId) return;
    const target = Math.round(angleRef.current / step) * step + dir * step;
    animateTo(target);
  }, [animateTo, expandedId, step]);

  const expand = useCallback((project) => {
    setExpandedId(project.id);
    if (commentary) chikuSay(project.chiku);
    requestAnimationFrame(() => closeRef.current?.focus());
  }, [commentary]);

  /* Click: side card rotates to front first, then expands; front expands now. */
  const select = useCallback((project, index) => {
    if (expandedId) return;
    const offset = wrap180(index * step + angleRef.current);
    if (Math.abs(offset) < 1) { expand(project); return; }
    pendingRef.current = project.id;
    animateTo(angleRef.current - offset, () => {
      if (pendingRef.current === project.id) { pendingRef.current = null; expand(project); }
    });
  }, [animateTo, expand, expandedId, step]);

  const close = useCallback(() => {
    const id = expandedId;
    if (!id) return;
    if (reduced()) { setExpandedId(null); requestAnimationFrame(() => cardRefs.current[id]?.focus()); return; }
    setClosingId(id); // detail shrinks back toward the orbit slot, then unmounts
    setTimeout(() => {
      setClosingId(null); setExpandedId(null);
      requestAnimationFrame(() => cardRefs.current[id]?.focus());
    }, 380);
  }, [expandedId]);

  /* Drag / swipe with inertia. */
  const onPointerDown = (e) => {
    if (expandedId || e.button > 0) return;
    stopAnim(); pendingRef.current = null;
    dragRef.current = { x: e.clientX, a: angleRef.current, v: 0, t: performance.now(), moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e) => {
    const d = dragRef.current; if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 6) d.moved = true;
    const now = performance.now();
    const na = d.a + dx * (step / Math.max(width * 0.34, 180));
    d.v = ((na - angleRef.current) / Math.max(now - d.t, 1)) * 1000; // deg/s
    d.t = now;
    setA(na);
  };
  const onPointerUp = () => {
    const d = dragRef.current; dragRef.current = null;
    if (!d) return;
    if (d.moved) dragRef.current = { suppressClick: true };
    const glide = reduced() ? 0 : clamp(d.v * 0.22, -step * 3, step * 3);
    animateTo(Math.round((angleRef.current + glide) / step) * step);
  };

  /* Wheel: horizontal/trackpad + shift-wheel rotate; plain vertical scroll
     still scrolls the page so recruiters are never trapped in the section. */
  useEffect(() => {
    const el = stageRef.current; if (!el) return undefined;
    let acc = 0; let cool = 0;
    const onWheel = (e) => {
      if (expandedId) return;
      const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
      if (!dx) return;
      e.preventDefault();
      acc += dx;
      const now = performance.now();
      if (Math.abs(acc) > 40 && now > cool) {
        cool = now + 320;
        rotateBy(acc > 0 ? -1 : 1);
        acc = 0;
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [expandedId, rotateBy]);

  useEffect(() => {
    const el = stageRef.current; if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => () => stopAnim(), []);

  const pickFilter = (id) => {
    stopAnim(); pendingRef.current = null;
    setExpandedId(null); setFilter(id); setA(0);
  };

  const onKey = (e) => {
    if (e.key === 'Escape' && expandedId) { close(); return; }
    if (expandedId) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); rotateBy(-1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); rotateBy(1); }
    if (e.key === 'Home') { e.preventDefault(); animateTo(Math.round(angleRef.current / 360) * 360); }
  };

  const R = clamp(width * 0.44, 210, 580);
  const cardW = clamp(width * 0.34, 218, 400);

  return (
    <div className="ov" onKeyDown={onKey}>
      <div className="ov-filters" role="tablist" aria-label="Project categories">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" role="tab" aria-selected={filter === f.id}
            className={filter === f.id ? 'is-on' : ''} onClick={() => pickFilter(f.id)}>{f.label}</button>
        ))}
      </div>

      <div ref={stageRef} className={`ov-stage${expandedId ? ' is-open' : ''}`}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove}
        onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
        aria-label="3D project orbit. Drag, swipe or use arrow keys to rotate.">
        <div className="ov-ring" aria-hidden="true" />
        <div className="ov-floor" aria-hidden="true" />
        {items.map((project, i) => {
          const offset = wrap180(i * step + angle);
          const rad = (offset * Math.PI) / 180;
          const depth = Math.cos(rad); // 1 front, -1 back
          const isFront = i === frontIndex;
          const isOpen = expandedId === project.id;
          const dimmed = expandedId && !isOpen;
          const style = isOpen ? undefined : {
            width: cardW,
            transform: `translate(-50%,-50%) translate3d(${Math.sin(rad) * R}px,0,${(depth - 1) * R}px) rotateY(${clamp(-offset * 0.62, -52, 52)}deg) scale(${0.72 + 0.28 * ((depth + 1) / 2)})`,
            zIndex: Math.round(depth * 100) + 100,
            opacity: dimmed ? 0.35 : 0.28 + 0.72 * ((depth + 1) / 2),
            filter: dimmed ? 'blur(4px) brightness(.45)' : `brightness(${0.45 + 0.55 * ((depth + 1) / 2)})`,
            pointerEvents: Math.abs(offset) > 105 ? 'none' : 'auto',
          };
          return (
            <article key={project.id} style={{ '--pj-accent': project.accent, ...style }}
              className={`ov-card${isFront ? ' is-front' : ''}${isOpen ? ' is-open' : ''}${closingId === project.id ? ' is-closing' : ''}`}>
              <button type="button" className="ov-face" ref={(el) => { cardRefs.current[project.id] = el; }}
                tabIndex={isFront && !expandedId ? 0 : -1}
                aria-label={isFront ? `Open ${project.title} details` : `Rotate to ${project.title}`}
                aria-hidden={isOpen || undefined}
                onClick={() => {
                  if (dragRef.current?.suppressClick) { dragRef.current = null; return; }
                  select(project, i);
                }}>
                <span className="ov-thumb">
                  <ProjectPreview project={project} active={isFront && !expandedId}
                    sizes="(min-width:1024px) 400px, 70vw" decorative />
                  <span className="ov-shade" aria-hidden="true" />
                  <span className={`pj-status pj-status--${project.status}`}>{STATUS[project.status]}</span>
                </span>
                <span className="ov-meta">
                  <strong>{project.title}</strong>
                  <span>{project.tagline}</span>
                </span>
              </button>

              {isOpen && (
                <div className="ov-detail" role="region" aria-label={`${project.title} details`}>
                  <button type="button" className="ov-close" ref={closeRef} onClick={close}
                    aria-label={`Close ${project.title} and return to orbit`}><X size={19} aria-hidden="true" /></button>
                  <div className="ov-detail-media">
                    <ProjectPreview project={project} active sizes="(min-width:1024px) 860px, 94vw" />
                    <span className={`pj-status pj-status--${project.status}`}>{STATUS[project.status]}</span>
                  </div>
                  <div className="ov-detail-body">
                    <p className="ov-kind">{project.kind}</p>
                    <h3>{project.title}</h3>
                    <p className="ov-tag">{project.tagline}</p>
                    {project.description && <p className="ov-desc">{project.description}</p>}
                    {project.problem && <p className="ov-desc ov-problem"><strong>Problem:</strong> {project.problem}</p>}
                    {project.features?.length > 0 && (
                      <ul className="ov-features">
                        {project.features.map((f) => <li key={f}>{f}</li>)}
                      </ul>
                    )}
                    {project.highlights?.length > 0 && (
                      <ul className="ov-highlights">
                        {project.highlights.map((h) => <li key={h}>{h}</li>)}
                      </ul>
                    )}
                    <ProjectTechBadges items={project.technologies} />
                    <div className="pj-actions">
                      {project.liveUrl && (
                        <a className="pj-btn pj-btn--main" href={project.liveUrl} target="_blank" rel="noreferrer">
                          <ExternalLink size={17} aria-hidden="true" /> {project.liveLabel ?? 'Live Demo'}
                        </a>
                      )}
                      {project.githubUrl && (
                        <a className="pj-btn" href={project.githubUrl} target="_blank" rel="noreferrer">
                          <Github size={17} aria-hidden="true" /> GitHub
                        </a>
                      )}
                      {!project.liveUrl && !project.githubUrl && (
                        <span className="ov-private">Private project — ask Abhishek for a walkthrough.</span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      <div className="ov-controls">
        <button type="button" className="ov-arrow" onClick={() => rotateBy(1)}
          disabled={!!expandedId} aria-label="Previous project"><ChevronLeft size={22} aria-hidden="true" /></button>
        <div className="ov-now" aria-live="polite">
          <strong>{front?.title}</strong>
          <span>{String(frontIndex + 1).padStart(2, '0')} / {String(n).padStart(2, '0')} · drag or tap a card to open</span>
        </div>
        <button type="button" className="ov-arrow" onClick={() => rotateBy(-1)}
          disabled={!!expandedId} aria-label="Next project"><ChevronRight size={22} aria-hidden="true" /></button>
      </div>
      <div className="ov-dots" aria-hidden="true">
        {items.map((p, i) => <span key={p.id} className={i === frontIndex ? 'is-on' : ''} />)}
      </div>
    </div>
  );
}
