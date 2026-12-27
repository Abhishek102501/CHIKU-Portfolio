// Everything you are likely to tweak lives here.
export const companionConfig = {
  name: 'CHIKU',
  opening: "Hey! I'm CHIKU, your AI sidechick. Abhishek built me, but I run this place. What do you want to see?",
  afterIntro: "I'll be right here. Poke me when you want the inside story.",
apiUrl: import.meta.env.VITE_API_URL || '/api',
  zIndex: 45, // above the page, below the mobile menu button (50) and loader (9999)
  size: { desktop: { width: 176, height: 220 }, mobile: { width: 108, height: 135 } },
  position: { right: 14, bottom: 4 },
  mobileBreakpoint: 768,
  sleepAfterSeconds: 75,
  palette: { shell: '#ff7a00', accent: '#ffa312', tip: '#ff7400' },
  menu: "Hey! I'm CHIKU. Want to connect?",
  suggestions: ['What does Abhishek do?', 'Show me the projects', 'What is Studix?', 'Schedule a meeting'],
  // One short remark when a visitor first reaches a section. Remove a line to silence it.
  remarks: {
    projects: "I know the story behind every one of these. Ask me about Studix or NER-SHIELD.",
    skills: "That's his toolbox. I can tell you where each one was used.",
    contact: "Say hi to him! Or tell me 'schedule a meeting' and I'll handle it.",
  },
};

export const SECTIONS = {
  hero: 'Home', about: 'About', experience: 'Experience', projects: 'Projects',
  opensource: 'Open Source', skills: 'Skills', education: 'Education', contact: 'Contact',
};

// Emotions a reply may ask for. Anything else is ignored.
export const REPLY_EMOTIONS = ['happy', 'excited', 'curious', 'confused', 'surprised', 'sad', 'celebrating', 'goodbye', 'greeting'];
