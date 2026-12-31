import { STATUS, categoriesOf } from '../../data/projects';
import ProjectLinks from './ProjectLinks';
import ProjectTechBadges from './ProjectTechBadges';

const List = ({ title, items }) => (items.length > 0 ? <section><h4>{title}</h4><ul className="pv-list">{items.map((t) => <li key={t}>{t}</li>)}</ul></section> : null);

/* Text data beside the open card's playing preview video. No screenshots. */
export default function VaultDetails({ project }) {
  return (
    <>
      <div className="pv-lead">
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
