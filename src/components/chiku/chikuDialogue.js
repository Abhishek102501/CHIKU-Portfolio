// CHIKU's silent entrance script. Text only: he says it with body language. Times are seconds on the
// intro clock. `animation` is a state in companion/robot/states.js.
export const chikuDialogue = [
  { id: 'hello', start: 0.3, end: 1.2, text: "Hey! I'm CHIKU.", animation: 'greeting' },
  { id: 'identity', start: 1.2, end: 2.1, text: 'Your AI sidekick.', animation: 'confident', brand: true }, // brand: show the large title
  { id: 'explore', start: 2.1, end: 2.9, text: 'Ready to explore?', animation: 'curious' },
  { id: 'finish', start: 2.9, end: 3.4, text: "Let's go.", animation: 'welcoming' },
];

export const REVEAL_AT = 2.9; // the portfolio starts to appear
export const REVEAL_LENGTH = 1.0;

export const SUBTITLE = 'YOUR AI SIDEKICK';
export const TAGLINE = 'BUILT TO THINK. DESIGNED TO INTERACT.';

/** Shorter cut for visitors who prefer reduced motion. */
export const shortDialogue = () => ['hello', 'identity', 'finish'].map((id, i) => ({ ...chikuDialogue.find((l) => l.id === id), start: 0.3 + i * 1.6, end: 1.9 + i * 1.6 }));
