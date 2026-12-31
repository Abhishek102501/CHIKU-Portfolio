import { useState } from 'react';
import { Image as ImageIcon, Play } from 'lucide-react';
import { STATUS, categoriesOf } from '../../data/projects';
import ProjectLinks from './ProjectLinks';
import ProjectTechBadges from './ProjectTechBadges';

const List = ({ title, items }) => (items.length > 0 ? <section><h4>{title}</h4><ul className="pv-list">{items.map((t) => <li key={t}>{t}</li>)}</ul></section> : null);

/* What the chosen card reveals around its own picture. `media` is a screenshot number or 'video'. */
export default function VaultDetails({ project, media, onMedia }) {
  const { screenshots: shots, video } = project;
  return (
    <>
      <div className="pv-lead">
        {shots.length + (video ? 1 : 0) > 1 && (
          <div className="pv-shots" role="group" aria-label="Screenshots and preview">
            {shots.map((s, i) => (
              <button key={s.src} type="button" aria-pressed={media === i} aria-label={`Show screenshot ${i + 1}: ${s.alt}`} onClick={() => onMedia(i)}><img src={s.small} alt="" loading="lazy" decoding="async" /></button>
            ))}
            {video && <button type="button" className="pv-shots-play" aria-pressed={media === 'video'} aria-label={media === 'video' ? `Back to ${project.title} screenshot` : `Play the ${project.title} preview video`} onClick={() => onMedia(media === 'video' ? 0 : 'video')}>{media === 'video' ? <><ImageIcon size={15} aria-hidden="true" /> Screenshot</> : <><Play size={15} fill="currentColor" aria-hidden="true" /> Preview</>}</button>}
          </div>
        )}
        <h3 id={`pv-t-${project.id}`}>{project.title}</h3>
        <p className="pv-tag">{project.tagline}</p>
        {(project.liveUrl || project.githubUrl) && <div className="pv-actions"><ProjectLinks project={project} /></div>}
        <p className="pv-scroll-hint" aria-hidden="true">Scroll for description, tech &amp; features ↓</p>
      </div>
      <div className="pv-text">
        <p className="pv-meta"><span className={`pj-status pj-status--${project.status}`}>{STATUS[project.status]}</span><span>{project.kind}</span></p>
        <p className="pv-desc">{project.description}</p>
        {project.problem && <section><h4>The problem</h4><p>{project.problem}</p></section>}
        <section><h4>Technology</h4><ProjectTechBadges items={project.technologies} /></section>
        <List title="Key features" items={project.features} />
        <List title="Under the hood" items={project.highlights} />
        {project.shotNote && <p className="pv-note">{project.shotNote}</p>}
        <p className="pv-note">Filed under {categoriesOf(project.id).join(', ')}</p>
      </div>
    </>
  );
}
