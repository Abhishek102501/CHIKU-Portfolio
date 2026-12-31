import { forwardRef, memo, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import ProjectPreview from './ProjectPreview';
import VaultDetails from './VaultDetails';

/* One physical card. Closed, it is a thumbnail in the orbit. Open, the same element holds the whole showcase;
   its size and position are written by the vault on every frame (see orbit.js). */
const VaultCard = forwardRef(function VaultCard({ project, index, total, front, open, dimmed, onPick, onClose, closeRef }, ref) {
  const [media, setMedia] = useState(0);
  const [hover, setHover] = useState(false);
  const timer = useRef(null);
  const leave = () => { clearTimeout(timer.current); setHover(false); };
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { if (open) leave(); else setMedia(0); }, [open]);
  const reflection = project.screenshots[0];

  return (
    <li ref={ref} className={`pv-card${front ? ' is-front' : ''}${open ? ' is-open' : ''}`} style={{ '--pj-accent': project.accent }} inert={dimmed ? '' : undefined}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse' && !open) timer.current = setTimeout(() => setHover(true), 900); }} onPointerLeave={leave}>
      <div className="pv-skin" role={open ? 'region' : undefined} aria-labelledby={open ? `pv-t-${project.id}` : undefined}>
        <div className="pv-img" data-part="img">
          <ProjectPreview key={media === 'video' ? 'video' : 'shot'} project={project} index={media === 'video' ? 0 : media} active={open ? media === 'video' : hover && front} decorative={!open} eager={open} controls={open && media === 'video'} sizes={open ? '(min-width: 1000px) 640px, 96vw' : '(min-width: 1000px) 520px, 88vw'} />
          <div className="pv-title" data-part="title" aria-hidden="true"><b>{project.title}</b><span>{project.tagline}</span></div>
        </div>
        {open && <div className="pv-details" data-part="details" onPointerDown={(e) => e.stopPropagation()} onWheel={(e) => e.stopPropagation()}><VaultDetails project={project} media={media} onMedia={setMedia} /></div>}
        {open && <button ref={closeRef} type="button" className="pv-close" onClick={onClose} aria-label={`Close ${project.title} and return it to the orbit`}><X size={20} aria-hidden="true" /></button>}
        <span className="pv-shade" data-part="shade" aria-hidden="true" />
      </div>
      <div className="pv-reflect" data-part="reflect" aria-hidden="true">{reflection && <img src={reflection.small} alt="" loading="lazy" decoding="async" draggable="false" style={{ objectPosition: reflection.position }} />}</div>
      {!open && <button type="button" className="pv-hit" tabIndex={front ? 0 : -1} aria-expanded="false" aria-label={`${project.title}, ${index + 1} of ${total}. ${project.tagline} Open details`} onClick={() => onPick(index)} />}
    </li>
  );
});
export default memo(VaultCard);
