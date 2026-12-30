import { useEffect, useRef } from 'react';
import { Award, FolderGit2, Landmark, UtensilsCrossed } from 'lucide-react';

const ICONS = { certificate: Award, campus: Landmark, catering: UtensilsCrossed };

/* One project's picture: a real screenshot, or a branded placeholder when there is none.
   `active` fades in the demo video if one exists, otherwise the second screenshot. */
export default function ProjectPreview({ project, index = 0, active = false, eager = false, sizes = '(min-width: 1024px) 330px, 75vw', decorative = false }) {
  const video = useRef(null);
  const shot = project.screenshots[index];
  const second = project.screenshots[1];

  useEffect(() => {
    const v = video.current;
    if (!v) return undefined;
    v.play().catch(() => { /* the browser refused autoplay: the screenshot stays */ });
    return () => v.pause();
  }, [active]);

  if (!shot) {
    const Icon = ICONS[project.icon] ?? FolderGit2;
    return (
      <div className="pj-art" style={{ '--pj-accent': project.accent }} aria-hidden="true">
        <Icon strokeWidth={1.25} />
      </div>
    );
  }
  const image = (s, extra) => (
    <img src={s.src} srcSet={`${s.small} 640w, ${s.src} 1280w`} sizes={sizes} width="1280" height="720"
      loading={eager ? 'eager' : 'lazy'} decoding="async" draggable="false" style={{ objectPosition: s.position }} {...extra} />
  );
  return (
    <>
      {image(shot, { alt: decorative ? '' : shot.alt })}
      {active && project.video && <video ref={video} className="pj-second" src={project.video} muted loop playsInline preload="none" aria-hidden="true" />}
      {active && !project.video && second && image(second, { alt: '', className: 'pj-second' })}
    </>
  );
}
