import { AnimatePresence, motion } from 'framer-motion';
import { Play } from 'lucide-react';
import { FEATURED, STATUS, byId } from '../../data/projects';
import ProjectLinks from './ProjectLinks';
import ProjectPreview from './ProjectPreview';
import ProjectTechBadges from './ProjectTechBadges';

const ease = [0.16, 1, 0.3, 1];

export default function FeaturedProject({ project, onSelect, onOpen }) {
  return (
    <div className="pj-hero" style={{ '--pj-accent': project.accent }}>
      <AnimatePresence initial={false}>
        <motion.div key={project.id} className="pj-hero-bg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7 }} aria-hidden="true">
          <img src={project.screenshots[0].small} alt="" loading="lazy" decoding="async" />
        </motion.div>
      </AnimatePresence>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={project.id} className="pj-hero-grid" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35, ease }}>
          <div className="pj-hero-copy">
            <p className="pj-hero-meta"><span className="pj-featured">Featured</span><span className={`pj-status pj-status--${project.status}`}>{STATUS[project.status]}</span></p>
            <h3>{project.title}</h3>
            <p className="pj-hero-tag">{project.tagline}</p>
            <p className="pj-hero-desc">{project.description}</p>
            <ProjectTechBadges items={project.technologies} max={6} />
            <div className="pj-actions">
              <button type="button" className="pj-btn pj-btn--main" onClick={() => onOpen(project.id)} aria-haspopup="dialog"><Play size={17} fill="currentColor" aria-hidden="true" /> Explore Project</button>
              <ProjectLinks project={project} />
            </div>
          </div>
          <div className="pj-hero-shot"><ProjectPreview project={project} active={!!project.video} sizes="(min-width: 1024px) 640px, 92vw" /></div>
        </motion.div>
      </AnimatePresence>

      <div className="pj-picker" role="group" aria-label="Choose the featured project">
        {FEATURED.map((id) => (
          <button key={id} type="button" aria-pressed={id === project.id} onClick={() => onSelect(id)}>{byId[id].title}</button>
        ))}
      </div>
    </div>
  );
}
