import { useEffect, useRef, useState } from 'react';
import { Award, FolderGit2, Landmark, UtensilsCrossed } from 'lucide-react';

const ICONS = { certificate: Award, campus: Landmark, catering: UtensilsCrossed };

const reducedMotion = () => typeof window !== 'undefined'
  && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Video-only project picture — no screenshots anywhere in the card UI.
   The front card plus its two neighbours are `near`: their <video> mounts
   immediately with preload="auto", so the first frame is already there when
   a card swings to the front — no plain art cover, no late pop-in. Only the
   front/open card actually plays; neighbours sit paused on frame one.
   Cards farther away mount no video at all, so at most three preview files
   ever load at once. */
export default function ProjectPreview({ project, active = false, near, controls = false }) {
  const video = useRef(null);
  const wrap = useRef(null);
  // Start optimistic so the front video plays on first paint instead of
  // waiting for IntersectionObserver; the observer then pauses it offscreen.
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);
  const isNear = (near ?? active) && project.video;
  const showVideo = isNear && (controls || !reducedMotion());
  const playing = active && visible && showVideo;

  useEffect(() => {
    const el = wrap.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting),
      { threshold: 0.05, rootMargin: '240px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const v = video.current;
    if (!v) return undefined;
    v.muted = true; // React's muted prop alone doesn't always reach the DOM; mobile autoplay needs it set
    if (playing) {
      v.play().catch(() => { /* autoplay refused: first frame still shows */ });
    } else {
      v.pause();
      // Park neighbours on an actual frame, not a black box.
      if (v.readyState >= 1 && v.currentTime === 0) {
        try { v.currentTime = 0.01; } catch { /* metadata not ready yet; onLoadedMetadata retries */ }
      }
    }
    return () => v.pause();
  }, [playing, showVideo]);

  const Icon = ICONS[project.icon] ?? FolderGit2;
  return (
    <span ref={wrap} className={`pj-preview-wrap${showVideo ? ' has-video' : ''}${ready ? ' is-ready' : ''}`}>
      {/* Plain art only for far cards / no-video projects — never as a cover
          that a near card's video has to replace a second later. */}
      {!showVideo && (
        <span className="pj-art" style={{ '--pj-accent': project.accent }} aria-hidden="true">
          <Icon strokeWidth={1.25} />
        </span>
      )}
      {showVideo && (
        <video ref={video} src={`${project.video}#t=0.01`}
          className={controls ? 'pj-video-controls' : undefined}
          autoPlay={playing} muted loop playsInline preload="auto" controls={controls}
          onLoadedMetadata={(e) => { if (!playing && e.currentTarget.currentTime === 0) e.currentTarget.currentTime = 0.01; }}
          onLoadedData={() => setReady(true)}
          onCanPlay={() => setReady(true)}
          aria-hidden={controls ? undefined : 'true'} aria-label={controls ? `${project.title} preview video` : undefined} />
      )}
    </span>
  );
}
