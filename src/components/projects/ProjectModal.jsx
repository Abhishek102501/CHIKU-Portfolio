import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { STATUS } from '../../data/projects';
import ChikuProjectComment from './ChikuProjectComment';
import ProjectLinks from './ProjectLinks';
import ProjectPreview from './ProjectPreview';
import ProjectTechBadges from './ProjectTechBadges';

const List = ({ title, items }) => (items.length > 0 ? <section><h4>{title}</h4><ul className="pj-list">{items.map((t) => <li key={t}>{t}</li>)}</ul></section> : null);

function Panel({ project, commentary, onClose }) {
  const [shot, setShot] = useState(0);
  const close = useRef(null);
  useEffect(() => { close.current?.focus({ preventScroll: true }); }, []);
  const { screenshots, video } = project;
  return (
    <motion.div className="pj-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}
      onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <motion.div role="dialog" aria-modal="true" aria-labelledby="pj-modal-title" className="pj-modal" style={{ '--pj-accent': project.accent }}
        initial={{ y: 40, scale: 0.95 }} animate={{ y: 0, scale: 1 }} exit={{ y: 24, scale: 0.97 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}>
        <button ref={close} type="button" className="pj-close" onClick={onClose} aria-label="Close project details"><X size={20} aria-hidden="true" /></button>
        <div className="pj-modal-scroll">
          <div className="pj-banner">
            {video && shot === 0
              ? <video src={video} poster={screenshots[0]?.small} controls autoPlay={!window.matchMedia('(prefers-reduced-motion: reduce)').matches} loop muted playsInline preload="none" aria-label={`${project.title} preview video`} />
              : <ProjectPreview project={project} index={shot} eager sizes="(min-width: 1024px) 960px, 100vw" />}
          </div>
          <div className="pj-modal-body">
            {screenshots.length > 1 && (
              <div className="pj-shots" role="group" aria-label="Screenshots">
                {screenshots.map((s, i) => (
                  <button key={s.src} type="button" aria-pressed={i === shot} aria-label={`Show screenshot ${i + 1}: ${s.alt}`} onClick={() => setShot(i)}><img src={s.small} alt="" loading="lazy" decoding="async" /></button>
                ))}
              </div>
            )}
            {project.shotNote && <p className="pj-note">{project.shotNote}</p>}
            <p className="pj-hero-meta"><span className={`pj-status pj-status--${project.status}`}>{STATUS[project.status]}</span><span className="pj-kind">{project.kind}</span></p>
            <h3 id="pj-modal-title">{project.title}</h3>
            <p className="pj-hero-tag">{project.tagline}</p>
            {(project.liveUrl || project.githubUrl) && <div className="pj-actions"><ProjectLinks project={project} /></div>}
            <p className="pj-modal-desc">{project.description}</p>
            {project.problem && <section><h4>The problem</h4><p>{project.problem}</p></section>}
            <div className="pj-cols">
              <List title="Key features" items={project.features} />
              <List title="Under the hood" items={project.highlights} />
            </div>
            <section><h4>Technology</h4><ProjectTechBadges items={project.technologies} /></section>
          </div>
        </div>
        {commentary && <ChikuProjectComment text={project.chiku} />}
      </motion.div>
    </motion.div>
  );
}

/* Rendered on <body>, so the page behind it can be made inert: focus stays inside and nothing else can be clicked. */
export default function ProjectModal({ project, commentary, opener, onClose }) {
  const open = !!project;
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return undefined;
    const page = document.getElementById('root'), html = document.documentElement;
    const before = { overflow: html.style.overflow, pad: html.style.paddingRight };
    html.style.paddingRight = `${window.innerWidth - html.clientWidth}px`; // no sideways jump when the scrollbar goes
    html.style.overflow = 'hidden';
    page.inert = true;
    const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); closeRef.current(); } };
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('keydown', key);
      page.inert = false; html.style.overflow = before.overflow; html.style.paddingRight = before.pad;
      opener.current?.focus?.({ preventScroll: true });
    };
  }, [open, opener]);
  return createPortal(
    <MotionConfig reducedMotion="user"><AnimatePresence>{project && <Panel key={project.id} project={project} commentary={commentary} onClose={onClose} />}</AnimatePresence></MotionConfig>,
    document.body,
  );
}
