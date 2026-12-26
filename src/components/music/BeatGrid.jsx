import { useEffect, useRef } from 'react';

const WAVE = { speed: 760, width: 95, push: 26, life: 2.3, max: 6 }; // px/s, px, px, s
const SHADES = 5;

/**
 * While music plays, the page's background grid becomes elastic: every beat sends a shockwave out from
 * the robot that bends the lines and lights them up. Draws to one canvas; React renders it once.
 */
export default function BeatGrid({ controller }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current, g = canvas.getContext('2d'), root = document.documentElement;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, gap = 60, step = 20, raf = 0, last = 0, on = false, fade = 0, hit = 0, swell = 0, energy = 0, waves = [], tint = '255,45,66', soft = 1;

    const resize = () => {
      const r = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth; h = window.innerHeight; step = w < 768 ? 15 : 20; soft = w < 768 ? 0.5 : 1; // text covers most of a phone screen, so go easier behind it
      canvas.width = w * r; canvas.height = h * r; g.setTransform(r, 0, 0, r, 0, 0);
      if (still && fade) draw(0);
    };
    const origin = () => {
      const b = document.querySelector('.companion-dock')?.getBoundingClientRect();
      return b ? [b.left + b.width / 2, b.top + b.height * 0.85] : [w - 90, h - 40];
    };

    // Where a grid point ends up, and how brightly it is lit (0..1), given every live wave.
    let px = 0, py = 0, lit = 0;
    const bend = (x, y) => {
      px = x; py = y; lit = 0;
      for (const v of waves) {
        const dx = x - v.x, dy = y - v.y, d = Math.sqrt(dx * dx + dy * dy) || 1, k = (d - v.r) / WAVE.width;
        if (k > 2.4 || k < -2.4) continue;
        const a = Math.exp(-k * k) * v.a, s = (a * WAVE.push * (1 - 0.6 * k)) / d;
        px += dx * s; py += dy * s; lit += a;
      }
      if (lit > 1) lit = 1;
    };

    const draw = (dt) => {
      g.clearRect(0, 0, w, h);
      for (const v of waves) { v.t += dt; v.r += WAVE.speed * dt * (1 - 0.18 * Math.min(v.t, 2)); v.a = v.power * (1 - v.t / WAVE.life) ** 1.4; }
      waves = waves.filter((v) => v.t < WAVE.life);
      const paths = Array.from({ length: SHADES }, () => new Path2D()), nodes = new Path2D();
      const shift = -(window.scrollY % gap);
      const line = (vertical, at, from, to) => {
        if (vertical) bend(at, from); else bend(from, at);
        let ax = px, ay = py, al = lit;
        for (let p = from + step; p <= to; p += step) {
          if (vertical) bend(at, p); else bend(p, at);
          const path = paths[Math.min(SHADES - 1, Math.floor(((al + lit) / 2) * SHADES))];
          path.moveTo(ax, ay); path.lineTo(px, py);
          if (vertical && lit > 0.45 && Math.round(p - from) % gap === 0) { const s = 1 + lit * 2.4; nodes.rect(px - s / 2, py - s / 2, s, s); }
          ax = px; ay = py; al = lit;
        }
      };
      for (let x = 0; x <= w + gap; x += gap) line(true, x, shift - gap, h + gap);
      for (let y = shift; y <= h + gap; y += gap) line(false, y, -gap, w + gap);
      paths.forEach((p, i) => { g.strokeStyle = `rgba(${tint},${(0.085 + swell * 0.05 + (i / (SHADES - 1)) * 0.6 * soft) * fade})`; g.lineWidth = 1 + i * 0.22; g.stroke(p); });
      g.fillStyle = `rgba(255,214,218,${0.85 * soft * fade})`; g.fill(nodes);
      // light pooling under the robot
      const [ox, oy] = origin(), glow = g.createRadialGradient(ox, oy, 0, ox, oy, 420);
      glow.addColorStop(0, `rgba(${tint},${(0.1 + swell * 0.16) * fade})`); glow.addColorStop(1, `rgba(${tint},0)`);
      g.fillStyle = glow; g.fillRect(0, 0, w, h);
    };

    const loop = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05); last = now;
      fade += ((on ? 1 : 0) - fade) * Math.min(dt * 5, 1);
      swell += (energy - swell) * Math.min(dt * 8, 1); hit *= Math.exp(-dt * 7);
      root.querySelector('.beat-title')?.style.setProperty('--beat', hit < 0.02 ? 0 : hit.toFixed(3));
      draw(dt);
      if (on || fade > 0.01) raf = requestAnimationFrame(loop);
      else { raf = 0; fade = 0; waves = []; g.clearRect(0, 0, w, h); root.classList.remove('beat-on'); }
    };
    const start = () => {
      tint = controller.track?.color ?? tint;
      on = true; root.classList.add('beat-on');
      if (still) { fade = 0.8; draw(0); } else if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    };
    const stop = () => { on = false; energy = 0; if (still) { fade = 0; g.clearRect(0, 0, w, h); root.classList.remove('beat-on'); } };
    const hear = ({ detail }) => {
      energy = detail.energy;
      if (!detail.accent || still || !on) return;
      hit = 1;
      const [x, y] = origin();
      waves.push({ x, y, r: 0, t: 0, a: 1, power: Math.min(0.45 + detail.bass * 0.7, 1) });
      if (waves.length > WAVE.max) waves.shift();
    };

    resize();
    window.addEventListener('resize', resize);
    const events = { MUSIC_PLAY: start, MUSIC_PAUSE: stop, MUSIC_STOP: stop, AUDIO_ENERGY_UPDATE: hear };
    Object.entries(events).forEach(([k, f]) => controller.addEventListener(k, f));
    return () => {
      cancelAnimationFrame(raf); window.removeEventListener('resize', resize); root.classList.remove('beat-on');
      Object.entries(events).forEach(([k, f]) => controller.removeEventListener(k, f));
    };
  }, [controller]);
  return <canvas ref={ref} aria-hidden="true" className="fixed inset-0 w-full h-full pointer-events-none" style={{ zIndex: 0 }} />;
}
