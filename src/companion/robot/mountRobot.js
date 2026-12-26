// Renderer, lighting and frame loop. Loaded on demand so three.js never delays the page itself.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createRobot } from './createRobot.js';
import { BehaviorController } from './BehaviorController.js';
import { STATES } from './states.js';

export function mountRobot(canvas, { palette, reducedMotion, sleepAfter, onChange }) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.toneMapping = THREE.NeutralToneMapping; // keeps the orange saturated
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.03);
  scene.environment = env.texture; scene.environmentIntensity = 0.42;
  room.dispose?.(); pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(26, 0.8, 0.1, 30);
  camera.position.set(0, 1.62, 7.1); camera.lookAt(0, 1.27, 0);

  const key = new THREE.DirectionalLight('#fff1de', 2.3);
  key.position.set(-2.2, 4.2, 4); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.normalBias = 0.03; key.shadow.bias = -0.0004;
  Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 2, bottom: -1.8, near: 1, far: 10 });
  key.target.position.set(0, 1.1, 0);
  const fill = new THREE.DirectionalLight('#a9d8ff', 0.55); fill.position.set(3.5, 1.2, 3);
  const rimCool = new THREE.DirectionalLight('#25e6ff', 3); rimCool.position.set(3, 2.4, -3.2);
  const rimWarm = new THREE.DirectionalLight('#ffb46b', 1.8); rimWarm.position.set(-3, 2.8, -3);
  scene.add(key, key.target, fill, rimCool, rimWarm);

  const robot = createRobot(palette);
  scene.add(robot.root, robot.ground);

  // Confetti for the celebrating state
  const COUNT = 26, confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.05, 0.028), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), COUNT);
  const bits = Array.from({ length: COUNT }, () => ({})), dummy = new THREE.Object3D();
  ['#ff8a1f', '#00f5ff', '#ffd166', '#00ff87'].forEach((c, i, all) => { for (let k = i; k < COUNT; k += all.length) confetti.setColorAt(k, new THREE.Color(c)); });
  confetti.visible = false; confetti.frustumCulled = false; scene.add(confetti);
  let confettiT = 9;
  const burst = () => {
    if (reducedMotion) return;
    confettiT = 0; confetti.visible = true;
    bits.forEach((b) => Object.assign(b, { x: 0, y: 1.9, z: 0.3, vx: (Math.random() - 0.5) * 2.6, vy: 1 + Math.random() * 1.7, r: Math.random() * 6, s: 4 + Math.random() * 6 }));
  };

  const controller = new BehaviorController({
    reducedMotion, sleepAfter,
    onChange: (s) => { if (STATES[s].confetti) burst(); onChange?.(s); },
  });

  // Entrance staging. The same canvas is stretched over the page and the dock camera is kept, shown through a
  // view offset: `stage` is where the dock-shaped frame sits on screen. When it reaches the dock's own
  // rectangle, dropping the stage draws the identical picture, so the hand-over cannot be seen.
  let stage = null, stageRatio = 1.5, lag = 0;
  const lights = [key, fill, rimCool, rimWarm].map((l) => [l, l.intensity]), ambient = scene.environmentIntensity;
  const light = () => {
    const s = stage ?? { light: 1, rim: 1, warm: 0, orbit: 0 };
    lights.forEach(([l, v], i) => { l.intensity = v * (i < 2 ? s.light : s.rim); });
    rimWarm.intensity *= 1 + s.warm * 1.2; rimCool.intensity *= 1 - s.warm * 0.65;
    scene.environmentIntensity = ambient * (0.06 + 0.94 * s.light);
    robot.setWarm(s.warm);
    camera.position.set(Math.sin(s.orbit) * 7.1, 1.62, Math.cos(s.orbit) * 7.1); camera.lookAt(0, 1.27, 0);
  };

  let ratio = Math.min(window.devicePixelRatio || 1, 2);
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(stage ? Math.min(ratio, stageRatio) : ratio); renderer.setSize(w, h, false);
    if (!stage) { camera.aspect = w / h; camera.updateProjectionMatrix(); }
  };
  const ro = new ResizeObserver(resize); ro.observe(canvas); resize();

  const step = (dt) => {
    robot.apply(controller.update(dt), dt);
    if (confetti.visible) {
      confettiT += dt;
      bits.forEach((b, i) => {
        b.vy -= 3.4 * dt; b.vx *= 0.985; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.s * dt;
        dummy.position.set(b.x, b.y, b.z); dummy.rotation.set(b.r, b.r * 0.7, 0); dummy.scale.setScalar(Math.max(1 - confettiT / 1.9, 0)); dummy.updateMatrix(); confetti.setMatrixAt(i, dummy.matrix);
      });
      confetti.instanceMatrix.needsUpdate = true;
      if (confettiT > 1.9) confetti.visible = false;
    }
  };

  let raf = 0, last = 0, slow = 0, frames = 0, paused = false, lost = false;
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const dt = (now - last) / 1000;
    if (dt < (controller.state === 'sleeping' ? 1 / 21 : 0)) return; // a sleeping robot costs very little
    last = now;
    step(Math.min(dt, 0.05)); renderer.render(scene, camera);
    if (stage) { // a full page of pixels: react within a few frames so the entrance keeps its pace
      lag = dt > 0.045 ? lag + 1 : Math.max(lag - 0.5, 0);
      if (lag > 6 && stageRatio > 0.5) { lag = 0; stageRatio = stageRatio > 1 ? 1 : 0.5; key.castShadow = stageRatio === 1 && key.castShadow; resize(); }
      return;
    }
    // Slow device: lower resolution first, then drop shadows.
    if (dt < 0.2 && ++frames > 60 && controller.state !== 'sleeping') {
      slow = slow * 0.96 + dt * 0.04;
      if (slow > 0.03 && frames > 180) {
        if (ratio > 1) { ratio = 1; resize(); } else if (key.castShadow) key.castShadow = false;
        frames = 60; slow = 0.016;
      }
    }
  };
  const sync = () => {
    cancelAnimationFrame(raf); raf = 0;
    if (!paused && !lost && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); }
  };
  const onLost = (e) => { e.preventDefault(); lost = true; sync(); };
  const onRestored = () => { lost = false; sync(); };
  document.addEventListener('visibilitychange', sync);
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);
  sync();

  return {
    controller,
    /** Where the canvas normally lives, in screen pixels. */
    dock() { const r = canvas.parentElement.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; },
    /** { x, y, w, h, orbit, light, rim, warm } to perform on the full page; null to go home. */
    setStage(next) {
      const switching = !next !== !stage; stage = next;
      if (switching) { canvas.classList.toggle('companion-stage', !!next); if (!next) camera.clearViewOffset(); resize(); }
      if (next) camera.setViewOffset(next.w, next.h, -next.x, -next.y, canvas.clientWidth, canvas.clientHeight);
      light();
      if (switching) renderer.render(scene, camera); // resizing cleared the canvas; redraw before the browser paints
    },
    setPaused(v) { paused = v; sync(); },
    /** Advance and draw by hand; used for tests and stills. */
    renderAt(seconds) { paused = true; sync(); for (let t = 0; t < seconds; t += 1 / 60) step(1 / 60); renderer.render(scene, camera); },
    dispose() {
      paused = true; sync(); ro.disconnect();
      document.removeEventListener('visibilitychange', sync);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      robot.dispose(); confetti.geometry.dispose(); confetti.material.dispose(); env.dispose(); renderer.dispose();
    },
  };
}
