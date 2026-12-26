import { useEffect, useRef } from 'react';

const BARS = 20;

/** Small bar meter drawn straight to a canvas, so playing music never re-renders React. */
export default function AudioVisualizer({ controller, playing }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current, g = c.getContext('2d'), ratio = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.clientWidth * ratio; c.height = c.clientHeight * ratio;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const gap = 3 * ratio, w = (c.width - gap * (BARS - 1)) / BARS;
    let raf = 0;
    const draw = () => {
      const data = playing && !still ? controller.frequencies() : null;
      g.clearRect(0, 0, c.width, c.height); g.fillStyle = '#00f5ff';
      for (let i = 0; i < BARS; i++) {
        const v = data ? data[Math.floor((i / BARS) ** 1.7 * data.length * 0.6) + 1] / 255 : 0;
        const h = Math.max(2 * ratio, v * c.height);
        g.globalAlpha = 0.3 + v * 0.7; g.fillRect(i * (w + gap), c.height - h, w, h);
      }
      if (data) raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [controller, playing]);
  return <canvas ref={ref} aria-hidden="true" className="w-full h-8 block" />;
}
