// CHIKU's silent entrance script. Text only: he says it with body language. Times are seconds on the
// intro clock. `animation` is a state in companion/robot/states.js.
export const chikuDialogue = [
  { id: 'hello', start: 0.3, end: 1.9, text: "Hey! I'm CHIKU.", animation: 'greeting' },
  { id: 'identity', start: 1.9, end: 3.7, text: 'Your AI sidekick.', animation: 'confident', brand: true }, // brand: show the large title
  { id: 'explore', start: 3.7, end: 5.3, text: 'Ready to explore?', animation: 'curious' },
  { id: 'finish', start: 5.3, end: 6.4, text: "Let's go.", animation: 'welcoming' },
];

export const REVEAL_AT = 5.3; // the portfolio starts to appear
export const REVEAL_LENGTH = 1.2;

export const SUBTITLE = 'YOUR AI SIDEKICK';
export const TAGLINE = 'BUILT TO THINK. DESIGNED TO INTERACT.';

/** Shorter cut for visitors who prefer reduced motion. */
export const shortDialogue = () => ['hello', 'identity', 'finish'].map((id, i) => ({ ...chikuDialogue.find((l) => l.id === id), start: 0.3 + i * 1.9, end: 2.2 + i * 1.9 }));
