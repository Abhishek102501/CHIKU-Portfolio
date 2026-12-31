import { forwardRef, memo } from 'react';
import { X } from 'lucide-react';
import ProjectPreview from './ProjectPreview';
import VaultDetails from './VaultDetails';

/* One physical card. Closed, it is a tile in the orbit — only the front card
   plays its preview video. Open, the same element holds the whole showcase
   (video + text, no screenshots); its size and position are written by the
   vault on every frame (see orbit.js). */
const VaultCard = forwardRef(function VaultCard({ project, index, total, front, near, open, dimmed, onPick, onClose, closeRef }, ref) {
  return (
    <li ref={ref} className={`pv-card${front ? ' is-front' : ''}${open ? ' is-open' : ''}`} style={{ '--pj-accent': project.accent }} inert={dimmed ? '' : undefined}>
      <div className="pv-skin" role={open ? 'region' : undefined} aria-labelledby={open ? `pv-t-${project.id}` : undefined}>
        <div className="pv-img" data-part="img">
          <ProjectPreview project={project} active={front || open} near={near || open} controls={open} />
          <div className="pv-title" data-part="title" aria-hidden="true"><b>{project.title}</b><span>{project.tagline}</span></div>
        </div>
        {open && <div className="pv-details" data-part="details" onPointerDown={(e) => e.stopPropagation()} onWheel={(e) => e.stopPropagation()}><VaultDetails project={project} /></div>}
        {open && <button ref={closeRef} type="button" className="pv-close" onClick={onClose} aria-label={`Close ${project.title} and return it to the orbit`}><X size={20} aria-hidden="true" /></button>}
        <span className="pv-shade" data-part="shade" aria-hidden="true" />
      </div>
      <div className="pv-reflect" data-part="reflect" aria-hidden="true" />
      {!open && <button type="button" className="pv-hit" tabIndex={front ? 0 : -1} aria-expanded="false" aria-label={`${project.title}, ${index + 1} of ${total}. ${project.tagline} Open details`} onClick={() => onPick(index)} />}
    </li>
  );
});
export default memo(VaultCard);
