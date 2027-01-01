// Every behavior state in one table. `pose` = resting target for the state, `tick` adds motion over
// time, `for` = seconds before returning to the base state (omit it for states that hold).
// Arms: Ab out to the side, Sw forward, Tw elbow plane, El bend, Wr/Roll wrist. r/l are the robot's own.
const { sin, max, min, PI } = Math;
const ramp = (t, a, b) => { const x = min(max((t - a) / (b - a), 0), 1); return x * x * (3 - 2 * x); };
const pulse = (t, a, b, soft = 0.2) => ramp(t, a, a + soft) * (1 - ramp(t, b - soft, b));
const hop = (t, a, d, h) => (t > a && t < a + d ? sin(((t - a) / d) * PI) * h : 0);

const ARM = { Ab: 0.3, Sw: 0.06, Tw: 0.1, El: 0.42, Wr: 0.05, Roll: 0, Curl: 0.32, Point: 0 };
const arm = (k, o = {}) => Object.fromEntries(Object.entries({ ...ARM, ...o }).map(([n, v]) => [k + n, v]));

export const NEUTRAL = {
  headX: 0, headY: 0, headZ: 0, bodyX: 0, bodyY: 0, bodyZ: 0, shift: 0, lift: 0, hop: 0, breath: 0,
  eyeX: 0, eyeY: 0, eye: 1, lid: 0.06, lidLow: 0.08, lidAsym: 0, browY: 0, browIn: 0, browAsym: 0,
  mouthW: 1, smile: 0.55, open: 0, glow: 1, antSplay: 0, antPerk: 0, antDroop: 0,
  ...arm('r'), ...arm('l', { Ab: 0.27, El: 0.36, Tw: 0.05 }),
};

const RAISED = { Ab: 1.62, Tw: 1.45, El: 1.15, Curl: 0.05, Sw: 0.12 };
const wave = (t, p, end) => {
  p.lift -= 0.05 * pulse(t, 0, 0.32, 0.12); // small dip before the arm goes up
  const up = ramp(t, 0.16, 0.5) * (1 - ramp(t, end - 0.5, end));
  for (const [k, v] of Object.entries(RAISED)) p['r' + k] += (v - ARM[k]) * up;
  const w = pulse(t, 0.5, end - 0.35);
  p.rEl += sin((t - 0.5) * 11) * 0.34 * w;
  p.rRoll += sin((t - 0.5) * 11 - 0.8) * 0.28 * w; // wrist trails the forearm
  p.headZ += -0.1 * up; p.bodyZ += 0.05 * up; p.shift += 0.03 * up;
};

export const STATES = {
  idle: { pose: {} },
  greeting: {
    for: 2.9, look: 'visitor',
    pose: { smile: 1, open: 0.3, lidLow: 0.3, browY: 0.5, antPerk: 0.6 },
    tick: (t, p) => wave(t, p, 2.7),
  },
  attention: { for: 2.2, look: 'visitor', pose: { browY: 0.35, eye: 1.03, antPerk: 0.7, bodyX: 0.05, smile: 0.7 } },
  listening: {
    look: 'chat',
    pose: { headZ: 0.13, bodyX: 0.06, browY: 0.4, browAsym: 0.25, smile: 0.6, antPerk: 0.4 },
    tick: (t, p) => { p.headX += 0.05 * max(sin(t * 0.9), 0) ** 6; },
  },
  thinking: {
    look: 'custom',
    pose: {
      headZ: -0.12, headX: -0.1, smile: 0.12, mouthW: 0.62, browY: 0.3, browAsym: -0.5, lid: 0.12, antPerk: 0.5,
      ...arm('l', { Ab: 0.3, Sw: 1.25, Tw: -0.42, El: 1.95, Curl: 0.7, Wr: 0.1 }),
      ...arm('r', { Ab: 0.16, Sw: 0.3, Tw: -0.8, El: 1.35, Curl: 0.4 }),
    },
    tick: (t, p) => {
      const side = sin(t * 0.55) > -0.3 ? 1 : -1;
      p.eyeX = 0.55 * side; p.eyeY = 0.55; p.headY += 0.16 * side;
      p.lWr += sin(t * 5) * 0.1 * max(sin(t * 0.8), 0); // taps its chin now and then
    },
  },
  talking: {
    look: 'visitor',
    pose: { smile: 0.62, browY: 0.15, antPerk: 0.35, ...arm('r', { Ab: 0.36, Sw: 0.3, El: 1.05, Tw: 0.25, Curl: 0.22 }), ...arm('l', { Ab: 0.36, Sw: 0.25, El: 0.95, Tw: 0.2, Curl: 0.24 }) },
    tick: (t, p, c) => {
      const e = c.energy; // rises while words arrive, falls in pauses
      const a = max(sin(t * 1.7), 0) ** 2 * e, b = max(sin(t * 1.7 + 2.4), 0) ** 2 * e;
      p.rAb += 0.42 * a; p.rTw += 0.55 * a; p.rEl += 0.35 * a; p.rCurl -= 0.15 * a;
      p.lAb += 0.4 * b; p.lTw += 0.5 * b; p.lEl += 0.35 * b; p.lCurl -= 0.15 * b;
      p.headX += (0.05 * sin(t * 3.1) + 0.03 * sin(t * 5.3)) * e;
      p.headZ += 0.05 * sin(t * 1.1) * e; p.headY += 0.05 * sin(t * 0.8); p.browY += 0.35 * a;
    },
  },
  happy: {
    for: 1.9, look: 'visitor',
    pose: { smile: 1.15, open: 0.42, lidLow: 0.62, browY: 0.5, glow: 1.35, antPerk: 1, ...arm('r', { Ab: 0.8, Tw: 1, El: 1.5, Curl: 0.9 }), ...arm('l', { Ab: 0.75, Tw: 1, El: 1.45, Curl: 0.9 }) },
    tick: (t, p) => { p.lift -= 0.07 * pulse(t, 0.1, 0.42, 0.14) + 0.05 * pulse(t, 0.74, 1.05, 0.12); p.hop += hop(t, 0.38, 0.4, 0.13); p.bodyZ += sin(t * 7) * 0.035 * (1 - ramp(t, 1.2, 1.8)); },
  },
  excited: {
    for: 2.1, look: 'visitor',
    pose: { smile: 1.2, open: 0.65, eye: 1.05, lidLow: 0.3, browY: 0.9, glow: 1.5, antPerk: 1.6, antSplay: 0.7, ...arm('r', { ...RAISED, El: 0.95 }), ...arm('l', { ...RAISED, El: 0.95 }) },
    tick: (t, p) => { const s = 1 - ramp(t, 1.4, 2); p.rEl += sin(t * 13) * 0.22 * s; p.lEl += sin(t * 13 + 0.7) * 0.22 * s; p.lift -= 0.06 * pulse(t, 0, 0.3, 0.12); p.hop += hop(t, 0.28, 0.36, 0.12) + hop(t, 0.8, 0.32, 0.07); },
  },
  curious: { for: 2.4, look: 'visitor', pose: { headZ: 0.24, bodyX: 0.13, headX: -0.03, browAsym: 0.95, browY: 0.3, lidAsym: 0.09, lid: 0.12, smile: 0.35, mouthW: 0.72, antPerk: 0.9 } },
  confused: {
    for: 2.6, look: 'custom',
    pose: { headZ: -0.2, smile: -0.12, mouthW: 0.7, browAsym: -0.8, browIn: 0.35, ...arm('r', { Ab: 0.72, Tw: 0.75, El: 1.35, Curl: 0.08, Sw: 0.15 }), ...arm('l', { Ab: 0.72, Tw: 0.75, El: 1.35, Curl: 0.08, Sw: 0.15 }) },
    tick: (t, p) => { p.eyeX = t < 1.3 ? -0.7 : 0.1; p.eyeY = 0.15; p.lift += 0.02 * pulse(t, 0.25, 1.4, 0.3); },
  },
  surprised: {
    for: 1.6, look: 'visitor',
    pose: { eye: 1.12, lid: 0, lidLow: 0, browY: 1.15, open: 0.62, mouthW: 0.55, smile: 0, bodyX: -0.12, headX: -0.06, antPerk: 1.5, antSplay: 0.9, ...arm('r', { Ab: 0.78, Tw: 0.9, El: 1.6, Curl: 0.05 }), ...arm('l', { Ab: 0.78, Tw: 0.9, El: 1.6, Curl: 0.05 }) },
    tick: (t, p) => { p.hop += hop(t, 0.04, 0.3, 0.07); },
  },
  sad: { for: 2.8, look: 'visitor', pose: { headX: 0.2, headZ: 0.06, bodyX: 0.07, lid: 0.3, browIn: 1, browY: 0.2, smile: -0.42, mouthW: 0.72, glow: 0.7, antDroop: 1, ...arm('r', { Ab: 0.14, El: 0.2 }), ...arm('l', { Ab: 0.14, El: 0.2 }) } },
  error: {
    for: 3, look: 'visitor',
    pose: { headZ: 0.18, browIn: 0.8, browAsym: 0.4, smile: -0.1, mouthW: 0.8, lid: 0.12, antDroop: 0.6, ...arm('r', { Ab: 1.05, Tw: 1.5, El: 2.0, Curl: 0.35 }) }, // scratches its head
    tick: (t, p) => { p.rRoll += sin(t * 9) * 0.2 * pulse(t, 0.6, 2.2); },
  },
  sleeping: {
    look: 'none',
    pose: { lid: 1, headX: 0.26, headZ: 0.12, bodyX: 0.08, lift: -0.035, smile: 0.35, mouthW: 0.55, glow: 0.35, antDroop: 0.9, browY: -0.4, ...arm('r', { Ab: 0.14, El: 0.18 }), ...arm('l', { Ab: 0.14, El: 0.18 }) },
    tick: (t, p) => { if (t < 2.4) p.lid = 0.3 + 0.7 * ramp(t, 0.2, 2.2) - 0.35 * pulse(t, 0.9, 1.6, 0.3); p.open = 0.06 * max(sin(t * 1.15), 0); },
  },
  waking: {
    for: 2.5, look: 'visitor',
    pose: {},
    tick: (t, p) => {
      p.lid = 1 - 0.55 * ramp(t, 0, 0.5) + 0.35 * pulse(t, 0.55, 0.95, 0.15) - 0.42 * ramp(t, 0.9, 1.5);
      const s = pulse(t, 0.8, 2.1, 0.4); // stretch
      for (const k of ['r', 'l']) { p[k + 'Ab'] += 1.2 * s; p[k + 'Tw'] += 1.2 * s; p[k + 'El'] += 0.6 * s; p[k + 'Curl'] += 0.5 * s; }
      p.headX -= 0.16 * s; p.bodyX -= 0.08 * s; p.lift += 0.02 * s; p.open = 0.4 * s; p.antPerk = s;
    },
  },
  goodbye: { for: 2.9, look: 'visitor', pose: { smile: 1, lidLow: 0.35, browY: 0.3 }, tick: (t, p) => wave(t, p, 2.7) },
  pointing: {
    for: 3.2, look: 'custom',
    pose: { smile: 0.9, browY: 0.5, antPerk: 0.6 },
    tick: (t, p, c) => { // c.direction: {x: -1..1 toward the right of the screen, y: -1..1 up}
      const k = c.direction.x <= 0 ? 'r' : 'l', side = k === 'r' ? -1 : 1, u = ramp(t, 0.14, 0.5) * (1 - ramp(t, 2.7, 3.2));
      p[k + 'Ab'] += (1.5 + c.direction.y * 0.35 - 0.3) * u; p[k + 'El'] -= 0.32 * u; p[k + 'Point'] = u; p[k + 'Sw'] += 0.2 * u;
      p.lift -= 0.04 * pulse(t, 0, 0.3, 0.12); p.bodyY += side * 0.22 * u; p.bodyZ += side * 0.05 * u;
      const glance = t > 1.5 && t < 2.3 ? 0 : 1; // looks there, back at you, there again
      p.eyeX = side * 0.75 * u * glance; p.eyeY = 0.3 * c.direction.y * glance; p.headY += side * (0.12 + 0.3 * glance) * u;
      p[k + 'Ab'] += 0.05 * sin(t * 8) * pulse(t, 0.6, 1.4);
    },
  },
  celebrating: {
    for: 2.5, look: 'visitor', confetti: true,
    pose: { smile: 1.2, open: 0.7, lidLow: 0.5, browY: 0.8, glow: 1.6, antPerk: 1.5, ...arm('r', { ...RAISED, Curl: 0.9, El: 0.9 }), ...arm('l', { ...RAISED, Curl: 0.9, El: 0.9 }) },
    tick: (t, p) => { p.lift -= 0.08 * pulse(t, 0, 0.32, 0.14); p.hop += hop(t, 0.3, 0.46, 0.2) + hop(t, 1, 0.36, 0.09); p.bodyY += sin(t * 5) * 0.12 * (1 - ramp(t, 1.6, 2.3)); },
  },
  // Personality
  playful: {
    for: 2.1, look: 'visitor',
    pose: { smile: 1.1, browAsym: 0.8, browY: 0.4, antPerk: 0.9, ...arm('r', { Ab: 0.5, Tw: 0.7, El: 1.9, Curl: 0.9, Point: 1 }) },
    tick: (t, p) => {
      p.headZ += sin(t * 4.2) * 0.15 * (1 - ramp(t, 1.1, 1.7)) + 0.16 * ramp(t, 1.1, 1.5); p.shift += sin(t * 4.2) * 0.03;
      const wink = pulse(t, 1.15, 1.7, 0.1); p.lid += 0.44 * wink; p.lidAsym = 0.5 * wink;
    },
  },
  confident: { // hands on hips, chin up
    for: 2, look: 'visitor',
    pose: { smile: 0.95, mouthW: 0.85, headX: -0.09, headZ: -0.09, bodyX: -0.05, browAsym: 0.7, lid: 0.2, lidLow: 0.25, ...arm('r', { Ab: 0.95, Tw: -1.35, El: 1.75, Curl: 0.7 }), ...arm('l', { Ab: 0.95, Tw: -1.35, El: 1.75, Curl: 0.7 }) },
    tick: (t, p) => { p.headX += 0.07 * pulse(t, 0.7, 1.1, 0.15); p.lift += 0.012 * ramp(t, 0, 0.5); },
  },
  introWave: { // intro greeting: arm overhead, big side-to-side swing for a full 2s, readable on a phone
    for: 3.1, look: 'visitor',
    pose: { smile: 1.15, open: 0.4, browY: 0.6, lidLow: 0.3, antPerk: 0.9 },
    tick: (t, p) => {
      wave(t, p, 3.0);
      const w = pulse(t, 0.45, 2.75, 0.15);
      const swing = sin((t - 0.45) * 9); // ~3 full swings across the wave window
      p.rAb += (0.38 + swing * 0.34) * w; // hand sweeps side to side well above the head
      p.rEl += swing * 0.42 * w;
      p.rRoll += sin((t - 0.45) * 9 - 0.8) * 0.34 * w;
      p.headZ += swing * 0.07 * w;
      p.bodyZ += swing * 0.04 * w;
      p.hop += hop(t, 0.5, 0.45, 0.05);
    },
  },
  welcoming: { // one arm sweeps open, a small bow
    for: 2, look: 'visitor',
    pose: { smile: 1.1, browY: 0.5, lidLow: 0.3, antPerk: 0.6, ...arm('l', { Ab: 0.45, Tw: 0.6, El: 1.5, Curl: 0.2 }) },
    tick: (t, p) => { const u = ramp(t, 0.1, 0.7); p.rAb += 1.05 * u; p.rTw += 0.6 * u; p.rEl += 0.35 * (1 - u); p.rCurl = 0.02; p.bodyZ -= 0.07 * u; p.headX += 0.13 * pulse(t, 0.5, 1.4, 0.3); p.bodyX += 0.08 * pulse(t, 0.5, 1.4, 0.3); },
  },
  // Music. c.beats counts beats as a running number; c.groove (0..1) follows how lively the track is.
  headbob: {
    look: 'visitor', pose: { smile: 0.75, lidLow: 0.25, antPerk: 0.5 },
    tick: (t, p, c) => { const b = c.beats * PI; p.headX += 0.1 * Math.abs(sin(b)) - 0.03; p.headZ += 0.07 * sin(b); p.lift -= 0.018 * Math.abs(sin(b)); p.shift += 0.02 * sin(b); },
  },
  dancing: {
    look: 'visitor', pose: { smile: 1.05, open: 0.18, lidLow: 0.4, browY: 0.4, antPerk: 1, glow: 1.25 },
    tick: (t, p, c) => {
      const b = c.beats * PI, s = sin(b), bounce = Math.abs(s), g = 0.55 + 0.45 * c.groove;
      const put = (k, o, n = 1) => { for (const [q, v] of Object.entries(o)) p[k + q] += (v - ARM[q]) * n; };
      p.lift -= 0.075 * (1 - bounce) * g; p.shift += 0.085 * s * g; p.bodyZ += 0.09 * s * g; p.headZ -= 0.13 * s * g; p.headX += 0.05 * (1 - bounce);
      const move = Math.floor(c.beats / 8) % 4; // a new move every eight beats
      if (move === 0) { // side step, arms swinging
        put('r', { Ab: 0.55, El: 1.5, Curl: 0.9 }); put('l', { Ab: 0.55, El: 1.5, Curl: 0.9 });
        p.rSw += 0.6 * s * g; p.lSw -= 0.6 * s * g; p.bodyY += 0.16 * s * g;
      } else if (move === 1) { // raise the roof
        put('r', { ...RAISED, El: 1 }); put('l', { ...RAISED, El: 1 });
        p.rAb += 0.3 * bounce * g; p.lAb += 0.3 * bounce * g; p.open = 0.45;
      } else if (move === 2) { // twist
        put('r', { Ab: 0.85, Tw: 0.9, El: 1.4, Curl: 0.8 }); put('l', { Ab: 0.85, Tw: 0.9, El: 1.4, Curl: 0.8 });
        p.bodyY += 0.42 * s * g; p.headY -= 0.25 * s * g; p.rEl += 0.35 * s; p.lEl -= 0.35 * s;
      } else { // disco point, one side then the other
        const side = Math.floor(c.beats / 2) % 2;
        put(side ? 'r' : 'l', { Ab: 1.95, Tw: 1.2, El: 0.25, Curl: 0.9 }); p[(side ? 'r' : 'l') + 'Point'] = 1;
        put(side ? 'l' : 'r', { Ab: 0.7, Tw: -0.9, El: 1.7, Curl: 0.7 }); p.headY += side ? -0.2 : 0.2;
      }
    },
  },
  dragged: {
    look: 'visitor',
    pose: { hop: 0.2, eye: 1.08, browY: 0.9, open: 0.35, mouthW: 0.7, antPerk: 1.2, ...arm('r', { Ab: 1.05, Tw: 1, El: 0.9, Curl: 0.05 }), ...arm('l', { Ab: 1.05, Tw: 1, El: 0.9, Curl: 0.05 }) },
    tick: (t, p, c) => { p.bodyZ += c.drag * 0.3; p.headZ += c.drag * 0.18; p.rEl += sin(t * 9) * 0.2; p.lEl += sin(t * 9 + 1.5) * 0.2; },
  },
};
