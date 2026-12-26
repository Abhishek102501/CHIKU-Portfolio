// CHIKU's voice: short sung syllables shaped like vowels, not words. Everything is synthesised, so it is
// the same on every device and needs no files. Works with a live or an offline AudioContext.
const VOWELS = { a: [900, 1500], e: [620, 2150], i: [430, 2700], o: [600, 1050], u: [460, 900], y: [450, 2400] }; // two resonances, Hz
const SCALE = [0, 2, 4, 7, 9, 4, -3, 2]; // semitones, pentatonic: any order sounds friendly
const BASE = 325; // Hz

/** Output chain: a small metal body and a gentle ceiling. Returns the node to play into. */
export function createVoice(ctx, volume = 0.6) {
  const input = ctx.createGain(), soft = ctx.createBiquadFilter(), body = ctx.createDelay(0.05), back = ctx.createGain(), wet = ctx.createGain(), out = ctx.createGain(), limit = ctx.createDynamicsCompressor();
  soft.type = 'lowpass'; soft.frequency.value = 4600; body.delayTime.value = 0.0085; back.gain.value = 0.34; wet.gain.value = 0.3; out.gain.value = volume;
  input.connect(soft); soft.connect(out); soft.connect(body); body.connect(back); back.connect(body); body.connect(wet); wet.connect(out); out.connect(limit); limit.connect(ctx.destination);
  return input;
}

export function syllable(ctx, to, at, { vowel = 'a', semitones = 0, length = 0.13, tick = false, glide = 0 }) {
  const f = BASE * 2 ** (semitones / 12), end = at + length, env = ctx.createGain(), buzz = ctx.createGain();
  env.gain.setValueAtTime(0.0001, at); env.gain.exponentialRampToValueAtTime(0.5, at + 0.014);
  env.gain.setValueAtTime(0.5, at + length * 0.45); env.gain.exponentialRampToValueAtTime(0.0001, end);
  env.connect(to);
  const pitch = (o, k = 1) => { // scoops in, settles, then bends by `glide`
    o.frequency.setValueAtTime(f * 0.88 * k, at); o.frequency.exponentialRampToValueAtTime(f * 1.02 * k, at + length * 0.35);
    o.frequency.exponentialRampToValueAtTime(f * 2 ** (glide / 12) * k, end); o.start(at); o.stop(end + 0.02);
  };
  const saw = ctx.createOscillator(), round = ctx.createOscillator(), roundGain = ctx.createGain(), wobble = ctx.createOscillator(), depth = ctx.createGain();
  saw.type = 'sawtooth'; round.type = 'sine'; roundGain.gain.value = 0.2;
  wobble.frequency.value = 46; depth.gain.value = 0.16; buzz.gain.value = 0.84; wobble.connect(depth); depth.connect(buzz.gain); wobble.start(at); wobble.stop(end + 0.02); // faint servo buzz
  VOWELS[vowel].forEach((hz, i) => {
    const band = ctx.createBiquadFilter(), g = ctx.createGain();
    band.type = 'bandpass'; band.frequency.value = hz; band.Q.value = i ? 5 : 3.5; g.gain.value = i ? 3.4 : 1;
    saw.connect(band); band.connect(g); g.connect(buzz);
  });
  buzz.connect(env); round.connect(roundGain); roundGain.connect(env); pitch(saw); pitch(round);
  if (tick) { // consonant
    const click = ctx.createOscillator(), g = ctx.createGain();
    click.type = 'square'; click.frequency.setValueAtTime(2600, at); click.frequency.exponentialRampToValueAtTime(900, at + 0.018);
    g.gain.setValueAtTime(0.045, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.022);
    click.connect(g); g.connect(to); click.start(at); click.stop(at + 0.03);
  }
}

/** Turns text, arriving in any size of piece, into syllables: one per vowel group. */
export class Babbler {
  constructor() { this.begin(); }
  begin(tone = '') { this.tone = tone; this.last = ' '; this.count = 0; }
  /** `progress` is 0..1 through the line, when known; it shapes the melody of questions and exclamations. */
  next(text, progress = 0) {
    const out = [];
    for (const c of text.toLowerCase()) {
      if (VOWELS[c] && !VOWELS[this.last] && !(c === 'y' && this.last === ' ')) {
        const late = Math.max(progress - 0.6, 0) / 0.4, lift = this.tone === '?' ? late * 7 : this.tone === '!' ? 3 : -late * 2;
        out.push({
          vowel: c, tick: /[tkcpsbdgqx]/.test(this.last), length: 0.12 + (late > 0.6 ? 0.06 : 0) + (c === 'a' || c === 'o' ? 0.015 : 0),
          semitones: SCALE[(this.count * 3 + c.charCodeAt(0)) % SCALE.length] + lift, glide: this.tone === '?' && late > 0.5 ? 4 : this.count % 2 ? 1.2 : -1.2,
        });
        this.count += 1;
      }
      this.last = c;
    }
    return out;
  }
}

/** A happy three-note greeting, played when the sound is switched on. */
export const CHIRP = [{ vowel: 'u', semitones: 0, length: 0.09, glide: 2 }, { vowel: 'i', semitones: 7, length: 0.09, glide: 2 }, { vowel: 'i', semitones: 12, length: 0.2, glide: 4 }];
