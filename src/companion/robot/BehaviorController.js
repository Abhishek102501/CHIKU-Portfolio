// Decides what the robot is doing and turns it into smooth motion.
// Targets come from states.js; each value then chases its target on a damped spring, which gives
// acceleration, overshoot and blending between any two states without cross-fade bookkeeping.
import { NEUTRAL, STATES } from './states.js';

const KEYS = Object.keys(NEUTRAL);
// [stiffness (rad/s), damping ratio]: eyes snap, head follows, body is last.
const SPRING = { default: [9, 0.82], eyeX: [34, 1], eyeY: [34, 1], lid: [42, 1], open: [32, 0.9], headX: [8.5, 0.78], headY: [7.5, 0.82], headZ: [7, 0.72], bodyX: [5.5, 0.8], bodyY: [5, 0.82], bodyZ: [5.5, 0.75], shift: [4, 0.9], lift: [17, 0.62], hop: [48, 1], eye: [15, 0.6], breath: [20, 1] };
const FAST_ARM = [11.5, 0.7];
const spring = (k) => SPRING[k] ?? (/^[rl](Ab|Sw|Tw|El|Wr|Roll|Curl|Point)$/.test(k) ? FAST_ARM : SPRING.default);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

const MOUTH = { a: 0.75, e: 0.5, i: 0.38, o: 0.8, u: 0.5, y: 0.35, m: 0, b: 0.02, p: 0.02, f: 0.1, v: 0.1, w: 0.4 };

export class BehaviorController {
  constructor({ reducedMotion = false, sleepAfter = 75, onChange } = {}) {
    Object.assign(this, { reducedMotion, sleepAfter, onChange });
    this.base = 'idle'; this.state = 'idle'; this.queue = [];
    this.t = 0; this.time = rand(0, 100); this.quiet = 0;
    this.value = { ...NEUTRAL }; this.velocity = Object.fromEntries(KEYS.map((k) => [k, 0]));
    this.target = { ...NEUTRAL };
    this.springs = KEYS.map((k) => [k, ...spring(k)]);
    this.pointer = { x: 0, y: 0, age: 99 };
    this.chat = { x: -0.5, y: 0.25 };
    this.ctx = { energy: 0, direction: { x: -1, y: 0.4 }, drag: 0, beats: 0, groove: 0 };
    this.music = false; this.dance = true; this.resetTempo();
    this.mouth = 0;
    this.blinkAt = rand(1.5, 4); this.blinkT = -1; this.blinkAgain = false;
    this.saccade = { x: 0, y: 0, next: 1 };
    this.idle = { next: rand(3, 6), kind: null, t: 0, len: 0, side: 1 };
  }

  /** Play a state. States with a duration run once, then fall back to the base state. */
  play(name, { direction, then } = {}) {
    const def = STATES[name];
    if (!def) return;
    if (direction) this.ctx.direction = direction;
    this.queue = then ? [].concat(then) : [];
    if (!def.for) this.base = name;
    this.enter(name);
  }

  /** Jump straight into a holding state with no visible transition. */
  settle(name) {
    this.base = name; this.queue = []; this.enter(name); this.t = 60;
    for (let i = 0; i < 90; i++) this.update(1 / 45);
  }

  /** Change what the robot settles into, letting a running one-shot gesture finish. */
  setBase(name) {
    this.base = name;
    if (!STATES[this.state].for) this.enter(name);
  }

  enter(name) {
    this.quiet = 0;
    if (name === 'idle' && this.music) name = this.musicState();
    if (this.state === name && !STATES[name].for) return;
    this.state = name; this.t = 0; this.idle.kind = null;
    this.onChange?.(name);
  }

  /** What the robot does with music on. Quiet passages, reduced motion or dancing turned off all mean a head bob. */
  musicState() {
    const lively = this.ctx.groove > (this.state === 'dancing' ? 0.12 : 0.22);
    return this.dance && !this.reducedMotion && lively ? 'dancing' : 'headbob';
  }

  /** Known tempo keeps the dance exact; without one it is worked out from the beats heard. */
  resetTempo(bpm) { this.fixed = !!bpm; this.period = bpm ? 60 / bpm : 0.5; this.gaps = []; this.lastBeat = 0; }

  /** Music heard: { energy, beat, time }. Pass null when it stops. Gestures and chat still take priority. */
  hear(sound) {
    if (!sound) { this.music = false; if (this.state === 'dancing' || this.state === 'headbob') this.enter('idle'); return; }
    this.music = true;
    this.ctx.groove += (Math.min(sound.energy * 1.6, 1) - this.ctx.groove) * 0.06;
    if (sound.beat) {
      const gap = (sound.time - this.lastBeat) / 1000; this.lastBeat = sound.time;
      if (!this.fixed && gap > 0.29 && gap < 1.1) {
        this.gaps = [...this.gaps, gap].slice(-9);
        this.period = [...this.gaps].sort((a, b) => a - b)[this.gaps.length >> 1];
      }
      this.ctx.beats += (Math.round(this.ctx.beats) - this.ctx.beats) * 0.35; // ease onto the beat
    }
  }

  /** Visitor did something: stay awake, or wake up. */
  poke() {
    this.quiet = 0;
    if (this.state === 'sleeping') { this.base = 'idle'; this.enter('waking'); }
  }

  /** x/y: -1..1 from the robot toward the cursor (y up). */
  look(x, y) {
    this.pointer.x = clamp(x, -1, 1); this.pointer.y = clamp(y, -1, 1); this.pointer.age = 0;
  }

  /** Feed revealed characters; drives the mouth and gesture energy. */
  say(text) {
    const c = text.at(-1)?.toLowerCase() ?? ' ';
    if (/[.,!?;:\n—]/.test(c)) this.mouth = 0;
    else if (c === ' ') this.mouth *= 0.4;
    else this.mouth = (MOUTH[c] ?? 0.24) * rand(0.8, 1.1);
    this.ctx.energy = Math.min(this.ctx.energy + 0.14, 1);
  }

  update(dt) {
    dt = Math.min(dt, 0.05);
    this.t += dt; this.time += dt; this.quiet += dt; this.pointer.age += dt;
    let def = STATES[this.state];
    if (def.for && this.t >= def.for) { this.enter(this.queue.shift() ?? this.base); def = STATES[this.state]; }
    if (this.state === 'idle' && this.quiet > this.sleepAfter) { this.base = 'sleeping'; this.enter('sleeping'); def = STATES.sleeping; }

    if (this.music) {
      this.ctx.beats += dt / this.period; this.quiet = 0;
      if (this.state === 'sleeping') { this.base = 'idle'; this.enter('waking'); }
      else if (['idle', 'dancing', 'headbob'].includes(this.state) && this.musicState() !== this.state) this.enter('idle');
      def = STATES[this.state];
    }

    const p = Object.assign(this.target, NEUTRAL, def.pose);
    const T = this.time, asleep = this.state === 'sleeping';
    this.ctx.energy *= Math.exp(-dt * 1.6); this.mouth *= Math.exp(-dt * 9); this.ctx.drag *= Math.exp(-dt * 5);

    // Always-on life: breathing and slow drift from unrelated sine waves, so it never visibly loops.
    const breath = Math.sin(T * (asleep ? 1.15 : 1.75));
    p.breath = breath; p.lift += breath * 0.006 - 0.01;
    p.rAb += breath * 0.018; p.lAb += breath * 0.018;
    const calm = asleep ? 0.25 : 1;
    p.shift += (Math.sin(T * 0.31) * 0.6 + Math.sin(T * 0.173 + 1) * 0.4) * 0.035 * calm;
    p.bodyZ += Math.sin(T * 0.31 + 0.3) * 0.022 * calm;
    p.headZ += (Math.sin(T * 0.43 + 2) + Math.sin(T * 0.27)) * 0.018 * calm;
    p.headX += Math.sin(T * 0.51) * 0.014 * calm;
    p.rSw += Math.sin(T * 0.37) * 0.05; p.lSw += Math.sin(T * 0.29 + 2) * 0.05;

    this.gaze(p, def, dt);
    def.tick?.(this.t, p, this.ctx);
    if (this.state === 'idle') this.idleVariation(p, dt);
    p.open = Math.max(p.open, this.mouth); // speech can play over any gesture
    this.blink(p, dt);

    if (this.reducedMotion) { // keep expression, drop travel
      p.hop = 0; p.shift = 0; p.antPerk = 0;
      for (const k of ['bodyX', 'bodyY', 'bodyZ', 'headX', 'headY', 'headZ']) p[k] *= 0.45;
    }

    const steps = dt > 0.02 ? 3 : 2, h = dt / steps, v = this.value, vel = this.velocity;
    for (const [k, w, z] of this.springs) {
      for (let i = 0; i < steps; i++) { vel[k] += (w * w * (p[k] - v[k]) - 2 * z * w * vel[k]) * h; v[k] += vel[k] * h; }
    }
    return v;
  }

  gaze(p, def, dt) {
    if (def.look === 'none' || def.look === 'custom') return;
    const s = this.saccade;
    if ((s.next -= dt) < 0) { s.x = rand(-0.09, 0.09); s.y = rand(-0.06, 0.06); s.next = rand(0.5, 2.2); } // micro eye darts
    let x = 0, y = 0;
    if (this.pointer.age < 2.6 && def.look !== 'chat') ({ x, y } = this.pointer);
    else if (def.look === 'chat') ({ x, y } = this.chat);
    p.eyeX = clamp(x * 0.9 + s.x, -1, 1); p.eyeY = clamp(y * 0.8 + s.y, -1, 1);
    p.headY += x * 0.42; p.headX += -y * 0.2; p.bodyY += x * 0.16;
  }

  idleVariation(p, dt) {
    const i = this.idle;
    if (!i.kind) {
      if ((i.next -= dt) > 0) return;
      i.kind = ['glance', 'glance', 'tilt', 'antenna', 'weight', 'hands', 'browse'][Math.floor(Math.random() * 7)];
      i.len = rand(1.2, 2.8); i.t = 0; i.side = Math.random() < 0.5 ? -1 : 1;
    }
    i.t += dt;
    const k = Math.sin(Math.min(i.t / i.len, 1) * Math.PI) ** 0.6, d = i.side;
    if (i.kind === 'glance') { p.eyeX = d * 0.65; p.eyeY = 0.1; p.headY += d * 0.2 * k; }
    if (i.kind === 'tilt') { p.headZ += d * 0.15 * k; p.browAsym += d * 0.5 * k; }
    if (i.kind === 'antenna') { p.eyeY = 0.8; p.headX -= 0.1 * k; p.antSplay += 0.9 * k; p.antPerk += k; }
    if (i.kind === 'weight') { p.shift += d * 0.055 * k; p.bodyZ += d * 0.05 * k; p.headZ -= d * 0.05 * k; }
    if (i.kind === 'hands') { p.rSw += 0.5 * k; p.lSw += 0.5 * k; p.rEl += 0.9 * k; p.lEl += 0.9 * k; p.rCurl += 0.5 * Math.sin(i.t * 5) * k; p.lCurl -= 0.4 * Math.sin(i.t * 5) * k; p.eyeY = -0.7; p.headX += 0.12 * k; }
    if (i.kind === 'browse') { p.eyeX = -0.7; p.eyeY = 0.35 * Math.cos(i.t * 1.5); p.headY -= 0.26 * k; }
    if (i.t >= i.len) { i.kind = null; i.next = rand(2.5, 7.5); }
  }

  blink(p, dt) {
    if (this.state === 'sleeping' || this.state === 'waking') return;
    if (this.blinkT >= 0) {
      this.blinkT += dt;
      if (this.blinkT < 0.1) p.lid = 1;
      else if (this.blinkT > 0.16) { this.blinkT = -1; this.blinkAt = this.blinkAgain ? 0.12 : rand(1.8, 5.8); this.blinkAgain = !this.blinkAgain && Math.random() < 0.16; }
    } else if ((this.blinkAt -= dt) < 0) this.blinkT = 0;
  }

  get busy() { return !['idle', 'sleeping', 'dancing', 'headbob'].includes(this.state); }
}
