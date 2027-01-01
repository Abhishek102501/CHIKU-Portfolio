// CHIKU's silent entrance script. Text only: he says it with body language. Times are seconds on the
// intro clock. `animation` is a state in companion/robot/states.js.
export const chikuDialogue = [
  { id: 'hello', start: 0.25, end: 2.1, text: "Yo, I'm CHIKU. Step inside.", animation: 'introWave' },
];

export const REVEAL_AT = 1.85; // the portfolio starts to appear
export const REVEAL_LENGTH = 0.8;

export const SUBTITLE = 'YOUR AI SIDEKICK';
export const TAGLINE = 'BUILT TO THINK. DESIGNED TO INTERACT.';

/** Shorter cut for visitors who prefer reduced motion. */
export const shortDialogue = () => chikuDialogue;
