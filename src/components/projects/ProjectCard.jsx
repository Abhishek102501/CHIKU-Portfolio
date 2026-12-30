import { memo, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Github, Maximize2 } from 'lucide-react';
import { STATUS } from '../../data/projects';
import ProjectPreview from './ProjectPreview';
import ProjectTechBadges from './ProjectTechBadges';

const PREVIEW_DELAY = 1000;

/* The whole card opens the details; the GitHub link sits above that button, so nothing interactive is nested. */
function ProjectCard({ project, onOpen, wide = false }) {
  const [active, setActive] = useState(false);
  const timer = useRef(null);
  const start = (e) => { if (e.pointerType === 'mouse') timer.current = setTimeout(() => setActive(true), PREVIEW_DELAY); };
  const stop = () => { clearTimeout(timer.current); setActive(false); };
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <motion.article className={`pj-card${wide ? ' pj-card--wide' : ''}`} style={{ '--pj-accent': project.accent }}
      whileHover={{ scale: wide ? 1.01 : 1.04 }} transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      onPointerEnter={start} onPointerLeave={stop}
      onFocus={() => setActive(true)} onBlur={stop}>
      <div className="pj-thumb">
        <ProjectPreview project={project} active={active} decorative sizes={wide ? '(min-width: 768px) 560px, 90vw' : undefined} />
        <span className="pj-thumb-shade" aria-hidden="true" />
        <span className={`pj-status pj-status--${project.status}`}>{STATUS[project.status]}</span>
        <span className="pj-expand" aria-hidden="true"><Maximize2 size={15} /></span>
        {!wide && <div className="pj-thumb-tech"><ProjectTechBadges items={project.technologies} max={3} /></div>}
      </div>
      <div className="pj-card-body">
        <h4>{project.title}</h4>
        <p>{project.tagline}</p>
        {wide && <><p className="pj-card-desc">{project.description}</p><ProjectTechBadges items={project.technologies} /></>}
      </div>
      <button type="button" className="pj-card-open" data-card onClick={() => { stop(); onOpen(project.id); }} aria-haspopup="dialog" aria-label={`${project.title}: view details`} />
      {project.githubUrl && (
        <a className="pj-card-git" href={project.githubUrl} target="_blank" rel="noreferrer" aria-label={`${project.title} on GitHub`} title="GitHub"><Github size={17} aria-hidden="true" /></a>
      )}
    </motion.article>
  );
}
export default memo(ProjectCard);
