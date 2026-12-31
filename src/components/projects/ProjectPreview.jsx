import { useEffect, useRef, useState } from 'react';
import { Award, FolderGit2, Landmark, UtensilsCrossed } from 'lucide-react';

const ICONS = { certificate: Award, campus: Landmark, catering: UtensilsCrossed };

const reducedMotion = () => typeof window !== 'undefined'
  && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* One project's picture: a real screenshot, or a branded placeholder when there is none.
   `active` (card hover/focus, featured hero) fades in the 10s preview video if one exists,
   otherwise the second screenshot. The video only loads while active and on screen,
   never autoplays for reduced-motion visitors, and pauses when scrolled away. */
export default function ProjectPreview({ project, index = 0, active = false, eager = false, sizes = '(min-width: 1024px) 330px, 75vw', decorative = false, controls = false }) {
  const video = useRef(null);
  const wrap = useRef(null);
  const [visible, setVisible] = useState(false);
  const shot = project.screenshots[index];
  const second = project.screenshots[1];
  const showVideo = active && visible && project.video && (controls || !reducedMotion());

  useEffect(() => {
    const el = wrap.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setVisible(true); return undefined; }
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const v = video.current;
    if (!v) return undefined;
    if (showVideo) v.play().catch(() => { /* autoplay refused: the screenshot stays */ });
    else v.pause();
    return () => v.pause();
  }, [showVideo]);

  const image = (s, extra) => (
    <img src={s.src} srcSet={`${s.small} 640w, ${s.src} 1280w`} sizes={sizes} width="1280" height="720"
      loading={eager ? 'eager' : 'lazy'} decoding="async" draggable="false" style={{ objectPosition: s.position }} {...extra} />
  );
  const preview = showVideo && (
    <video ref={video} className={`pj-second${controls ? ' pj-video-controls' : ''}`} src={project.video} poster={shot?.small}
      muted loop playsInline preload={controls ? 'metadata' : 'none'} controls={controls}
      aria-hidden={controls ? undefined : 'true'} aria-label={controls ? `${project.title} preview video` : undefined} />
  );

  if (!shot) {
    const Icon = ICONS[project.icon] ?? FolderGit2;
    return (
      <span ref={wrap} className="pj-preview-wrap">
        <span className="pj-art" style={{ '--pj-accent': project.accent }} aria-hidden="true">
          <Icon strokeWidth={1.25} />
        </span>
        {preview}
      </span>
    );
  }
  return (
    <span ref={wrap} className="pj-preview-wrap">
      {image(shot, { alt: decorative ? '' : shot.alt })}
      {preview}
      {active && !project.video && second && image(second, { alt: '', className: 'pj-second' })}
    </span>
  );
}
