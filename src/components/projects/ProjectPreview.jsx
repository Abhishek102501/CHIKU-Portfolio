import { useEffect, useRef, useState } from 'react';
import { Award, FolderGit2, Landmark, UtensilsCrossed } from 'lucide-react';

const ICONS = { certificate: Award, campus: Landmark, catering: UtensilsCrossed };

const reducedMotion = () => typeof window !== 'undefined'
  && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Video-only project picture — no screenshots anywhere in the card UI.
   Only the front/selected (or open) card is `active`: it autoplays its muted,
   looping preview video inline (mobile-safe). Non-selected cards render just
   branded accent art and load zero video bytes; the video pauses and unloads
   when the card leaves the front or scrolls off screen. */
export default function ProjectPreview({ project, active = false, controls = false }) {
  const video = useRef(null);
  const wrap = useRef(null);
  const [visible, setVisible] = useState(false);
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
    v.muted = true; // React's muted prop alone doesn't always reach the DOM; mobile autoplay needs it set
    if (showVideo) v.play().catch(() => { /* autoplay refused: accent art stays behind */ });
    else v.pause();
    return () => v.pause();
  }, [showVideo]);

  const Icon = ICONS[project.icon] ?? FolderGit2;
  return (
    <span ref={wrap} className="pj-preview-wrap">
      <span className="pj-art" style={{ '--pj-accent': project.accent }} aria-hidden="true">
        <Icon strokeWidth={1.25} />
      </span>
      {showVideo && (
        <video ref={video} className={`pj-second${controls ? ' pj-video-controls' : ''}`} src={project.video}
          autoPlay muted loop playsInline preload="auto" controls={controls}
          aria-hidden={controls ? undefined : 'true'} aria-label={controls ? `${project.title} preview video` : undefined} />
      )}
    </span>
  );
}
