// CHIKU's silent entrance script. Text only: he says it with body language. Times are seconds on the
// intro clock. `animation` is a state in companion/robot/states.js.
export const chikuDialogue = [
  { id: 'hello', start: 0.3, end: 1.9, text: "Hey I'm chiku get in", animation: 'welcoming' },
];

export const REVEAL_AT = 1.6; // the portfolio starts to appear
export const REVEAL_LENGTH = 0.8;

export const SUBTITLE = 'YOUR AI SIDEKICK';
export const TAGLINE = 'BUILT TO THINK. DESIGNED TO INTERACT.';

/** Shorter cut for visitors who prefer reduced motion. */
export const shortDialogue = () => chikuDialogue;
