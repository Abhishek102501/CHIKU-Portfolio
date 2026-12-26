// Builds the procedural robot. Everything outside this file talks to it only through
// `apply(params, dt)`, so a rigged GLB can replace it by exposing the same interface.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const HEAD = { w: 1.42, h: 1.06, d: 1.0, r: 0.36 };
const LEG = 0.21; // length of thigh and of shin
const ANKLE = 0.11;
const MOUTH_SEGMENTS = 28;

// z of the head's front surface at (x, y), so face parts hug the curve.
function faceZ(x, y) {
  const dx = Math.max(Math.abs(x) - (HEAD.w / 2 - HEAD.r), 0);
  const dy = Math.max(Math.abs(y) - (HEAD.h / 2 - HEAD.r), 0);
  return HEAD.d / 2 - HEAD.r + Math.sqrt(Math.max(HEAD.r ** 2 - dx * dx - dy * dy, 0));
}

function canvasTexture(size, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function irisTexture() {
  return canvasTexture(512, (g, s) => {
    const m = s / 2;
    g.fillStyle = '#031a2c';
    g.fillRect(0, 0, s, s);
    const iris = g.createRadialGradient(m, m * 1.12, s * 0.06, m, m, s * 0.41);
    iris.addColorStop(0, '#9ffcff');
    iris.addColorStop(0.35, '#2fe3ff');
    iris.addColorStop(0.7, '#0c93e6');
    iris.addColorStop(1, '#053a78');
    g.fillStyle = iris;
    g.beginPath(); g.arc(m, m, s * 0.41, 0, 7); g.fill();
    for (let i = 0; i < 90; i++) { // iris fibres
      const a = (i / 90) * Math.PI * 2;
      const r1 = s * (0.2 + 0.03 * Math.sin(i * 7.3));
      const r2 = s * (0.34 + 0.05 * Math.sin(i * 3.1));
      g.strokeStyle = i % 2 ? 'rgba(190,255,255,.28)' : 'rgba(0,50,120,.25)';
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(m + Math.cos(a) * r1, m + Math.sin(a) * r1);
      g.lineTo(m + Math.cos(a) * r2, m + Math.sin(a) * r2);
      g.stroke();
    }
    g.strokeStyle = '#7df9ff'; g.lineWidth = 5;
    g.beginPath(); g.arc(m, m, s * 0.4, 0, 7); g.stroke();
    const pupil = g.createRadialGradient(m, m, s * 0.1, m, m, s * 0.2);
    pupil.addColorStop(0, '#01060d'); pupil.addColorStop(0.85, '#01060d'); pupil.addColorStop(1, 'rgba(1,6,13,0)');
    g.fillStyle = pupil;
    g.beginPath(); g.arc(m, m, s * 0.2, 0, 7); g.fill();
  });
}

const glowTexture = (inner, outer) => canvasTexture(128, (g, s) => {
  const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  r.addColorStop(0, inner); r.addColorStop(1, outer);
  g.fillStyle = r; g.fillRect(0, 0, s, s);
});

// Soft blotches + fine scratches: tiny variation so the paint does not look computer-perfect.
const wearTexture = () => {
  const t = canvasTexture(256, (g, s) => {
    g.fillStyle = 'rgb(200,200,200)'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 260; i++) {
      const v = 165 + Math.random() * 85, r = 6 + Math.random() * 26;
      g.fillStyle = `rgba(${v},${v},${v},.13)`;
      g.beginPath(); g.arc(Math.random() * s, Math.random() * s, r, 0, 7); g.fill();
    }
    g.lineWidth = 0.6;
    for (let i = 0; i < 26; i++) {
      const x = Math.random() * s, y = Math.random() * s;
      g.strokeStyle = 'rgba(255,255,255,.35)';
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.random() * 24 - 12, y + Math.random() * 16 - 8); g.stroke();
    }
  }, false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

export function createRobot(palette) {
  const root = new THREE.Group();
  const wear = wearTexture();
  const mat = {
    shell: new THREE.MeshPhysicalMaterial({ color: palette.shell, roughness: 0.36, roughnessMap: wear, metalness: 0.05, clearcoat: 0.85, clearcoatRoughness: 0.14 }),
    gold: new THREE.MeshPhysicalMaterial({ color: palette.accent, roughness: 0.38, roughnessMap: wear, metalness: 0.08, clearcoat: 0.8, clearcoatRoughness: 0.16 }),
    rubber: new THREE.MeshPhysicalMaterial({ color: palette.shell, roughness: 0.62, sheen: 0.4, sheenColor: new THREE.Color('#ffd9a8') }),
    metal: new THREE.MeshStandardMaterial({ color: '#5b6472', roughness: 0.32, metalness: 0.9 }),
    dark: new THREE.MeshStandardMaterial({ color: '#161a22', roughness: 0.5, metalness: 0.45 }),
    mouth: new THREE.MeshStandardMaterial({ color: '#050507', roughness: 0.75, envMapIntensity: 0.25, side: THREE.DoubleSide }),
    tongue: new THREE.MeshStandardMaterial({ color: '#e2553d', roughness: 0.6, side: THREE.DoubleSide }),
    eye: null,
    glint: new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
    tip: new THREE.MeshStandardMaterial({ color: '#c44a00', emissive: palette.tip, emissiveIntensity: 1.6, roughness: 0.3 }),
    core: new THREE.MeshStandardMaterial({ color: '#0a2a33', emissive: '#19e3ff', emissiveIntensity: 1.3, roughness: 0.25 }),
  };
  const iris = irisTexture();
  mat.eye = new THREE.MeshPhysicalMaterial({
    map: iris, emissiveMap: iris, emissive: '#ffffff', emissiveIntensity: 0.55,
    roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 0.8,
  });

  const add = (parent, geo, material, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const group = (parent, x = 0, y = 0, z = 0, order) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    if (order) g.rotation.order = order;
    parent.add(g);
    return g;
  };
  const ball = (r, w = 28) => new THREE.SphereGeometry(r, w, Math.round(w * 0.7));
  const tube = (r1, r2, h, n = 28) => new THREE.CylinderGeometry(r1, r2, h, n);
  const ring = (r, t) => new THREE.TorusGeometry(r, t, 12, 40);

  // ── Torso ────────────────────────────────────────────────
  const pelvis = group(root, 0, 0.5, 0, 'YXZ');
  add(pelvis, ball(0.2), mat.dark, 0, 0.0, 0).scale.set(1.15, 0.6, 0.95);
  const chest = group(pelvis, 0, 0.04, 0, 'YXZ');
  add(chest, new RoundedBoxGeometry(0.68, 0.52, 0.52, 7, 0.21), mat.shell, 0, 0.28, 0);
  const bib = add(chest, new RoundedBoxGeometry(0.4, 0.28, 0.1, 5, 0.05), mat.gold, 0, 0.27, 0.228);
  bib.rotation.x = -0.02;
  const coreRing = add(chest, ring(0.075, 0.014), mat.metal, 0, 0.29, 0.28);
  coreRing.castShadow = false;
  add(chest, ball(0.066), mat.core, 0, 0.29, 0.27).scale.z = 0.4;
  [-1, 1].forEach((s) => { add(chest, ball(0.013, 10), mat.metal, s * 0.15, 0.37, 0.278); add(chest, ball(0.013, 10), mat.metal, s * 0.15, 0.18, 0.278); });

  // ── Head ─────────────────────────────────────────────────
  for (let i = 0; i < 3; i++) add(chest, ring(0.12 - i * 0.004, 0.022), mat.dark, 0, 0.53 + i * 0.035, 0).rotation.x = Math.PI / 2;
  add(chest, tube(0.09, 0.1, 0.16), mat.metal, 0, 0.57, 0);
  const neck = group(chest, 0, 0.6, 0, 'YXZ');
  const head = group(neck, 0, HEAD.h / 2 - 0.02, 0);
  add(head, new RoundedBoxGeometry(HEAD.w, HEAD.h, HEAD.d, 10, HEAD.r), mat.shell);

  { // moulded seam around the shell, behind the face
    const w = HEAD.w / 2 + 0.003, h = HEAD.h / 2 + 0.003, r = HEAD.r;
    const p = new THREE.Shape();
    p.moveTo(-w + r, -h); p.lineTo(w - r, -h); p.absarc(w - r, -h + r, r, -Math.PI / 2, 0);
    p.lineTo(w, h - r); p.absarc(w - r, h - r, r, 0, Math.PI / 2);
    p.lineTo(-w + r, h); p.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI);
    p.lineTo(-w, -h + r); p.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5);
    const seam = add(head, new THREE.ExtrudeGeometry(p, { depth: 0.012, bevelEnabled: false, curveSegments: 20 }), mat.dark, 0, 0, -0.1);
    seam.castShadow = false;
  }
  [-1, 1].forEach((s) => { // ear hubs
    const e = group(head, s * (HEAD.w / 2), 0.0, -0.02);
    e.rotation.z = -s * Math.PI / 2;
    add(e, tube(0.17, 0.2, 0.07, 36), mat.gold, 0, 0.02, 0);
    const er = add(e, ring(0.12, 0.018), mat.metal, 0, 0.056, 0); er.rotation.x = Math.PI / 2;
    add(e, ball(0.09), mat.dark, 0, 0.045, 0).scale.y = 0.35;
  });

  // Eyes: flattened sphere sockets; the eyeball turns inside, lids sweep over it.
  const eyeGeo = ball(0.255, 48);
  { // project the iris straight onto the front
    const pos = eyeGeo.attributes.position, uv = eyeGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 0.51 + 0.5, pos.getY(i) / 0.51 + 0.5);
  }
  const lidGeo = new THREE.SphereGeometry(0.272, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2);
  const lidMat = mat.shell.clone(); lidMat.side = THREE.DoubleSide;
  const eyes = [-1, 1].map((s) => {
    const socket = group(head, s * 0.315, 0.07, 0.44);
    const scaler = group(socket);
    const rim = add(scaler, ring(0.262, 0.026), mat.dark, 0, 0, 0.055); rim.scale.set(1, 1.12, 0.8);
    const squash = group(scaler); squash.scale.set(1, 1.12, 0.62);
    const eyeball = add(squash, eyeGeo, mat.eye); eyeball.castShadow = false; eyeball.receiveShadow = false;
    const lids = group(squash);
    const upper = add(lids, lidGeo, lidMat);
    const lower = add(lids, lidGeo, lidMat); lower.scale.y = -1;
    upper.castShadow = lower.castShadow = false;
    const g1 = add(squash, ball(0.05, 20), mat.glint, -0.085, 0.105, 0.222); g1.scale.set(1, 1.05, 0.25);
    const g2 = add(squash, ball(0.022, 14), mat.glint, 0.09, -0.085, 0.226); g2.scale.z = 0.25;
    g1.castShadow = g2.castShadow = false;
    const brow = group(head, s * 0.315, 0.42, 0);
    const browMesh = add(brow, new THREE.CapsuleGeometry(0.026, 0.17, 6, 14), mat.dark);
    browMesh.rotation.z = Math.PI / 2; browMesh.castShadow = false;
    return { s, scaler, eyeball, lids, upper, lower, glints: [g1, g2], brow };
  });

  // Mouth: two strips of vertices reshaped every frame.
  const strip = (material) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((MOUTH_SEGMENTS + 1) * 6), 3));
    const n = new Float32Array((MOUTH_SEGMENTS + 1) * 6);
    for (let i = 2; i < n.length; i += 3) n[i] = 1;
    g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
    const idx = [];
    for (let i = 0; i < MOUTH_SEGMENTS; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx);
    const m = add(head, g, material);
    m.frustumCulled = false; m.castShadow = false;
    return m;
  };
  const mouth = strip(mat.mouth), tongue = strip(mat.tongue);
  const shapeMouth = (p) => {
    const half = 0.2 * p.mouthW, open = Math.max(p.open, 0) * 0.2, curve = p.smile * 0.11, th = 0.017, y0 = -0.3;
    const round = p.mouthW < 0.85 ? 2 : 3.2; // small mouths are oval, wide ones are a fuller D
    const mp = mouth.geometry.attributes.position, tp = tongue.geometry.attributes.position;
    for (let i = 0; i <= MOUTH_SEGMENTS; i++) {
      const t = (i / MOUTH_SEGMENTS) * 2 - 1, x = t * half;
      const e = Math.sqrt(Math.max(1 - Math.abs(t) ** round, 0)), mid = y0 + curve * (t * t - 0.4);
      const top = mid + (th + open * 0.2) * e, bot = mid - (th + open * 0.8) * e;
      mp.setXYZ(i * 2, x, top, faceZ(x, top) + 0.008);
      mp.setXYZ(i * 2 + 1, x, bot, faceZ(x, bot) + 0.008);
      const k = Math.sqrt(Math.max(1 - (t * 1.02) ** 2, 0)), tx = x * 0.66;
      const tb = y0 + curve * ((t * 0.66) ** 2 - 0.4) - (th + open * 0.8) * Math.sqrt(1 - Math.abs(t * 0.66) ** round) + 0.012;
      const tt = tb + open * 0.42 * k;
      tp.setXYZ(i * 2, tx, tt, faceZ(tx, tt) + 0.013);
      tp.setXYZ(i * 2 + 1, tx, tb, faceZ(tx, tb) + 0.013);
    }
    mp.needsUpdate = tp.needsUpdate = true;
    tongue.visible = p.open > 0.22;
  };

  // Antennas: short chains that lag behind the head.
  const haloTex = glowTexture('rgba(255,170,60,.85)', 'rgba(255,120,20,0)');
  const haloMat = new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, toneMapped: false });
  const antennas = [-1, 1].map((s) => {
    const base = group(head, s * 0.3, HEAD.h / 2 - 0.035, -0.05);
    add(base, tube(0.05, 0.075, 0.07), mat.metal, 0, 0.03, 0);
    let parent = group(base, 0, 0.055, 0);
    const joints = [];
    for (let i = 0; i < 5; i++) {
      const j = group(parent, 0, i ? 0.072 : 0, 0);
      add(j, tube(0.012, 0.014, 0.076, 12), mat.metal, 0, 0.036, 0);
      joints.push(j); parent = j;
    }
    add(parent, ball(0.052, 24), mat.tip, 0, 0.105, 0);
    const halo = new THREE.Sprite(haloMat); halo.position.y = 0.105; halo.scale.setScalar(0.3); parent.add(halo);
    return { s, joints, halo, x: 0, z: 0, vx: 0, vz: 0 };
  });

  // ── Arms ─────────────────────────────────────────────────
  // Hanging arm runs along -y. shoulder: z = out to the side, x = forward, y = twist (turns the elbow plane).
  const segmented = (parent, r, len, n, material) => {
    add(parent, tube(r * 0.62, r * 0.62, len, 18), mat.metal, 0, -len / 2, 0);
    for (let i = 0; i < n; i++) {
      const b = add(parent, ring(r * 0.72, r * 0.34), material, 0, -len * ((i + 0.8) / (n + 0.6)), 0);
      b.rotation.x = Math.PI / 2;
    }
  };
  const arms = {};
  [['r', -1], ['l', 1]].forEach(([k, s]) => {
    const shoulder = group(chest, s * 0.37, 0.4, 0, 'ZXY');
    add(shoulder, ball(0.105), mat.gold);
    segmented(shoulder, 0.07, 0.36, 4, mat.dark);
    const elbow = group(shoulder, 0, -0.36, 0);
    add(elbow, ball(0.078), mat.metal);
    add(elbow, new THREE.CapsuleGeometry(0.088, 0.13, 8, 24), mat.shell, 0, -0.17, 0);
    const cuff = add(elbow, ring(0.075, 0.02), mat.metal, 0, -0.292, 0); cuff.rotation.x = Math.PI / 2;
    const wrist = group(elbow, 0, -0.31, 0, 'ZXY');
    add(wrist, ball(0.055, 18), mat.dark);
    add(wrist, ball(0.115), mat.rubber, 0, -0.09, 0).scale.set(0.72, 1, 1);
    const finger = (z, y, len, r) => {
      const a = group(wrist, 0, y, z, 'ZXY');
      add(a, new THREE.CapsuleGeometry(r, len, 6, 14), mat.rubber, 0, -len / 2, 0);
      const b = group(a, 0, -len - r * 0.4, 0);
      add(b, new THREE.CapsuleGeometry(r * 0.94, len * 0.6, 6, 14), mat.rubber, 0, -len * 0.3, 0);
      return { a, b };
    };
    const fingers = [finger(0.068, -0.155, 0.055, 0.034), finger(0, -0.17, 0.062, 0.035), finger(-0.066, -0.155, 0.05, 0.033)];
    fingers[0].a.rotation.x = -0.14; fingers[2].a.rotation.x = 0.14;
    const thumb = finger(0.095, -0.07, 0.045, 0.035);
    arms[k] = { s, shoulder, elbow, wrist, fingers, thumb };
  });

  // ── Legs (solved with two-bone IK so feet stay planted) ──
  const legs = [-1, 1].map((s) => {
    const hip = group(root, 0, 0, 0, 'ZXY');
    add(hip, ball(0.09), mat.metal);
    segmented(hip, 0.075, LEG, 2, mat.dark);
    const knee = group(hip, 0, -LEG, 0);
    add(knee, ball(0.08), mat.gold);
    add(knee, tube(0.075, 0.09, LEG * 0.72), mat.shell, 0, -LEG * 0.55, 0);
    const ankle = group(knee, 0, -LEG, 0, 'XZY');
    add(ankle, ball(0.06, 18), mat.dark);
    add(ankle, new RoundedBoxGeometry(0.27, 0.15, 0.38, 6, 0.074), mat.shell, 0, -0.035, 0.06);
    add(ankle, new RoundedBoxGeometry(0.28, 0.045, 0.39, 4, 0.022), mat.dark, 0, -0.092, 0.06);
    return { s, hip, knee, ankle };
  });

  // ── Ground contact ───────────────────────────────────────
  const padGeo = new THREE.PlaneGeometry(1, 1);
  const flat = (tex, size, y) => {
    const m = new THREE.Mesh(padGeo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
    m.rotation.x = -Math.PI / 2; m.scale.set(size, size * 0.8, 1); m.position.y = y;
    return m;
  };
  const ground = new THREE.Group();
  const glowPad = flat(glowTexture('rgba(0,245,255,.34)', 'rgba(0,245,255,0)'), 2.3, 0.001);
  const shadow = flat(glowTexture('rgba(0,0,0,.75)', 'rgba(0,0,0,0)'), 1.25, 0.004);
  const warmPad = flat(glowTexture('rgba(255,140,40,.42)', 'rgba(255,122,0,0)'), 2.6, 0.002); warmPad.visible = false; // entrance lighting
  ground.add(glowPad, warmPad, shadow);
  const setWarm = (v) => { warmPad.visible = v > 0.01; warmPad.material.opacity = v; glowPad.material.opacity = 1 - v; };

  let time = 0, lastYaw = 0, lastTilt = 0, lastPitch = 0, lastHop = 0;

  function apply(p, dt) {
    time += dt;
    root.position.y = p.hop;
    pelvis.position.set(p.shift, 0.5 + p.lift, 0);
    pelvis.rotation.set(p.bodyX * 0.4, p.bodyY * 0.5, p.bodyZ * 0.4);
    chest.rotation.set(p.bodyX * 0.6, p.bodyY * 0.5, p.bodyZ * 0.6);
    chest.scale.set(1 + p.breath * 0.012, 1 + p.breath * 0.016, 1 + p.breath * 0.022);
    neck.scale.set(1 / chest.scale.x, 1 / chest.scale.y, 1 / chest.scale.z);
    // the head keeps itself level when the body leans
    neck.rotation.set(p.headX - p.bodyX * 0.6, p.headY, p.headZ - p.bodyZ * 0.6);

    eyes.forEach((e) => {
      const closed = THREE.MathUtils.clamp(p.lid + (e.s > 0 ? p.lidAsym : -p.lidAsym), 0, 1);
      const low = THREE.MathUtils.clamp(p.lidLow, 0, 1);
      e.scaler.scale.set(p.eye, p.eye, 1);
      e.eyeball.rotation.set(-p.eyeY * 0.42, p.eyeX * 0.5, 0);
      e.upper.rotation.x = THREE.MathUtils.lerp(-1.12, 0.36, closed);
      e.lower.rotation.x = THREE.MathUtils.lerp(1.3, 0.34, Math.max(low * 0.72, closed));
      e.lids.rotation.z = -e.s * p.browIn * 0.22;
      e.glints.forEach((g) => { g.visible = closed < 0.42; });
      const by = 0.415 + p.browY * 0.07 + (e.s > 0 ? 1 : -1) * p.browAsym * 0.05 + (p.eye - 1) * 0.25;
      e.brow.position.set(e.s * 0.315, by, faceZ(0.315, by) + 0.012);
      e.brow.rotation.set(-0.55, e.s * 0.12, e.s * (-0.1 - p.browIn * 0.38));
    });
    mat.eye.emissiveIntensity = 0.55 * p.glow;
    mat.core.emissiveIntensity = 1.1 * p.glow + p.breath * 0.3;
    mat.tip.emissiveIntensity = 1.2 * p.glow + 0.35 * Math.sin(time * 2.1);
    haloMat.opacity = THREE.MathUtils.clamp(0.55 * p.glow + 0.12 * Math.sin(time * 2.1), 0, 1);
    shapeMouth(p);

    for (const k of ['r', 'l']) {
      const a = arms[k], s = a.s;
      a.shoulder.rotation.set(-p[k + 'Sw'], s * p[k + 'Tw'], s * p[k + 'Ab']);
      a.elbow.rotation.x = -p[k + 'El'];
      a.wrist.rotation.set(-p[k + 'Wr'], 0, -s * p[k + 'Roll']);
      const curl = p[k + 'Curl'];
      a.fingers.forEach((f, i) => {
        const c = i === 0 ? curl * (1 - p[k + 'Point']) : Math.max(curl, p[k + 'Point'] * 1.35);
        f.a.rotation.z = -s * c * (0.9 + i * 0.07); f.b.rotation.z = -s * c * 1.1;
      });
      a.thumb.a.rotation.set(-0.75, 0, -s * (0.15 + curl * 0.6)); a.thumb.b.rotation.z = -s * curl * 0.5;
    }

    legs.forEach((l) => {
      const hx = p.shift + l.s * 0.15, hy = 0.47 + p.lift;
      const lifted = Math.max(p.hop, 0);
      const fx = l.s * (0.19 - lifted * 0.12), fy = ANKLE - Math.min(lifted * 0.35, 0.06), fz = l.s * lifted * 0.25;
      const dx = fx - hx, dy = fy - hy, dz = fz;
      const len = Math.min(Math.hypot(dx, dy, dz), LEG * 2 - 0.001);
      const k = Math.acos(len / (LEG * 2));
      const z = Math.atan2(dx, -dy), x = -Math.atan2(dz, Math.hypot(dx, dy)) - k;
      l.hip.position.set(hx, hy, 0);
      l.hip.rotation.set(x, l.s * 0.12, z);
      l.knee.rotation.x = 2 * k;
      l.ankle.rotation.set(-(x + 2 * k) + lifted * 1.1, l.s * 0.12, -z);
    });

    // antenna springs, driven by head and hop acceleration
    const inv = dt > 0 ? 1 / dt : 0;
    const yawV = (p.headY + p.bodyY - lastYaw) * inv, tiltV = (p.headZ + p.bodyZ - lastTilt) * inv;
    const pitchV = (p.headX + p.bodyX - lastPitch) * inv, hopV = (p.hop + p.lift - lastHop) * inv;
    lastYaw = p.headY + p.bodyY; lastTilt = p.headZ + p.bodyZ; lastPitch = p.headX + p.bodyX; lastHop = p.hop + p.lift;
    antennas.forEach((a, i) => {
      const n = Math.sin(time * 1.3 + i * 2.2) * 0.02 + Math.sin(time * 2.9 + i) * 0.012 * (1 + p.antPerk * 2);
      const tz = -a.s * (0.055 + p.antSplay * 0.12) - tiltV * 0.05 + yawV * 0.02 + n;
      const tx = -pitchV * 0.05 - 0.02 + hopV * 0.05 + n + p.antDroop * 0.2;
      a.vz += ((tz - a.z) * 170 - a.vz * 8) * dt; a.z = THREE.MathUtils.clamp(a.z + a.vz * dt, -0.32, 0.32);
      a.vx += ((tx - a.x) * 170 - a.vx * 8) * dt; a.x = THREE.MathUtils.clamp(a.x + a.vx * dt, -0.32, 0.32);
      a.joints.forEach((j, q) => { j.rotation.z = a.z * (0.7 + q * 0.18) ; j.rotation.x = a.x * (0.7 + q * 0.18); });
    });

    const near = THREE.MathUtils.clamp(1 - p.hop * 2.2, 0.25, 1);
    shadow.material.opacity = near; shadow.scale.set(1.25 * (1.25 - near * 0.25), 1 * (1.25 - near * 0.25), 1);
    shadow.position.x = glowPad.position.x = p.shift * 0.4;
  }

  function dispose() {
    [root, ground].forEach((o) => o.traverse((m) => { m.geometry?.dispose(); m.material?.map?.dispose(); m.material?.dispose?.(); }));
    wear.dispose();
  }
  return { root, ground, apply, setWarm, dispose };
}
