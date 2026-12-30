/* Every project fact lives here. Text, tech and links come from each project's own README or package.json.
   Each project has a 10s preview at public/projects/<id>/preview.mp4 (Ken Burns over real screenshots;
   identity motion graphic where no screenshot exists), wired via `video:` below:
   the cards and the detail panel pick it up on their own.
   shots: [file name without extension, alt text]. Each needs <name>.webp (1280px wide) and <name>-sm.webp (640px). */
const shots = (id, list) => list.map(([name, alt, position]) => ({
  src: `/projects/${id}/${name}.webp`, small: `/projects/${id}/${name}-sm.webp`, alt, position,
}));
const GH = 'https://github.com/Abhishek102501';

export const projects = [
  {
    id: 'studix', title: 'Studix', tagline: 'Work together. Think together.', accent: '#8b5cf6',
    kind: 'Collaborative study workspace', status: 'live',
    description: 'A real-time workspace where students open a study room and find messaging, shared notes, tasks, voice and an AI study buddy in one place.',
    problem: 'Studying online usually means switching between separate apps for chat, documents, tasks, files and calls. Studix puts them in one room.',
    technologies: ['React 19', 'Node.js', 'Express 5', 'MongoDB Atlas', 'Socket.IO', 'WebRTC', 'Yjs', 'Redis', 'Firebase Auth', 'Supabase Storage'],
    features: ['Study rooms joined by invite code', 'Notes several people can edit at once', 'Room chat with reactions, typing indicators and voice messages', 'Peer-to-peer voice lounge', 'AI study buddy for explanations, formulas and code', 'Shared task list for each room'],
    highlights: ['Notes sync through Yjs CRDTs in a TipTap editor, so there is no document locking', 'Socket.IO carries messages and the signalling for WebRTC audio', 'Firebase Authentication, verified on the server with the Admin SDK'],
    screenshots: shots('studix', [['welcome', 'Studix sign-up screen with the line “Spark your creative potential”', '43% 50%'], ['dashboard', 'Studix dashboard with Join Room and Create Room buttons'], ['ai-buddy', 'StudyBuddy AI answering inside a Studix study room']]),
    video: '/projects/studix/preview.mp4', liveUrl: 'https://studix-frontend.onrender.com/', githubUrl: `${GH}/Studix-Web-App`,
    chiku: 'This is where teamwork meets technology!',
  },
  {
    id: 'chiku', title: 'CHIKU Portfolio', tagline: 'A portfolio with a robot in charge.', accent: '#ff8a1f',
    kind: 'Interactive 3D portfolio', status: 'live',
    description: 'This site. CHIKU is a 3D robot who makes an entrance, watches your cursor, reacts to music, answers questions about my work and books meetings.',
    problem: 'Most portfolios are read once and forgotten. This one lets visitors ask questions and book a meeting without leaving the page.',
    technologies: ['React', 'Vite', 'Three.js', 'Framer Motion', 'Tailwind CSS', 'Express', 'Google APIs'],
    features: ['Animated 3D companion with moods and gestures', 'Chat about projects, skills and experience', 'Meeting booking inside the page', 'Music player CHIKU can dance to', 'Reduced-motion support'],
    highlights: ['The robot is modelled in Three.js code and moved by damped springs', 'Three.js loads only after the page has rendered', 'If the 3D robot fails to load, the rest of the site keeps working'],
    screenshots: shots('chiku', [['home', 'CHIKU Portfolio home page with the orange robot in the corner', '20% 50%'], ['entrance', 'CHIKU the robot making his entrance on the home page']]),
    video: '/projects/chiku/preview.mp4', liveUrl: 'https://chiku-frontend.onrender.com/', githubUrl: `${GH}/CHIKU-Portfolio`,
    chiku: 'Hey, that’s me!',
  },
  {
    id: 'vantora', title: 'Vantora CRM', tagline: 'A clearer way to run every customer relationship.', accent: '#14b8a6',
    kind: 'Multi-tenant CRM', status: 'source',
    description: 'A CRM where each organization gets its own workspace for leads, customers, tasks, teammates, files and pipeline reporting.',
    problem: 'Teams need their pipeline, customers and tasks in one place, and companies sharing the same system must never see each other’s data.',
    technologies: ['Java 21', 'Spring Boot', 'Spring Security', 'React 19', 'TypeScript', 'PostgreSQL', 'Redis', 'Flyway', 'Docker'],
    features: ['Leads as a list or drag-and-drop Kanban board', 'Customer profiles with CSV export', 'Task board with due dates and email reminders', 'Dashboard for pipeline value, conversion and workload', 'Team invites with role-based access'],
    highlights: ['Queries, cache keys and file storage are all scoped to one tenant', 'Short-lived JWTs with rotating refresh tokens and replay protection', 'Redis caches dashboard data and falls back to PostgreSQL'],
    screenshots: shots('vantora', [['sign-in', 'Vantora CRM sign-in page'], ['create-workspace', 'Vantora CRM form for creating a company workspace']]),
    video: '/projects/vantora/preview.mp4', liveUrl: null, githubUrl: `${GH}/Vantora-CRM`,
    chiku: 'Let’s make customer management smarter.',
  },
  {
    id: 'github-doctor', title: 'GitHub Doctor', tagline: 'Diagnose. Improve. Stand out.', accent: '#7c5cff',
    kind: 'Command-line tool', status: 'open-source',
    description: 'A Python command-line tool that reviews a GitHub profile and its repositories, scores them, and lists what to fix first.',
    problem: 'It is hard to see your own GitHub the way a recruiter does. GitHub Doctor turns that first impression into a scored list of fixes.',
    technologies: ['Python 3.10+', 'GitHub API', 'HTML reports', 'No dependencies'],
    features: ['Scores profile, repositories, documentation, showcase and configuration', 'Quick wins and a 7-day improvement plan', 'Recruiter view and side-by-side comparison', 'Scan history kept on your own machine', 'Terminal and HTML reports'],
    highlights: ['Built on the Python standard library alone', 'ETag caching keeps repeat scans light on the API rate limit', 'If some data can’t be fetched, the report shows how much was covered'],
    screenshots: shots('github-doctor', [['report', 'GitHub Doctor HTML report for a made-up sample profile', '50% 0%'], ['analytics', 'Repository analytics in a GitHub Doctor sample report']]),
    shotNote: 'Report generated from the project’s sample profile, not a real user.',
    video: '/projects/github-doctor/preview.mp4', liveUrl: null, githubUrl: `${GH}/github-doctor`,
    chiku: 'Even your repositories need a health check!',
  },
  {
    id: 'inquora', title: 'Inquora', tagline: 'Ask your PDFs. See the page it came from.', accent: '#34d399',
    kind: 'Document Q&A with RAG', status: 'live',
    description: 'Upload PDFs, ask questions, and get answers drawn only from your documents, each with a link back to the document and page.',
    problem: 'Chatbots can make things up about a document. Inquora answers only from the text it retrieved, and says so when it finds nothing reliable.',
    technologies: ['Next.js', 'TypeScript', 'FastAPI', 'Python', 'MongoDB Atlas Vector Search', 'Gemini', 'PyMuPDF'],
    features: ['PDF upload and document library', 'Page-level citations on answers', 'Follow-up questions with conversation history', 'Private documents for each user'],
    highlights: ['PDF text → chunks → Gemini embeddings → vector search → cited answer', 'Uses MongoDB’s native $vectorSearch', 'Every query is filtered by user at the database layer'],
    screenshots: shots('inquora', [['home', 'Inquora home page showing a cited answer about a research paper'], ['workspace', 'Inquora workspace preview with a question, an answer and its sources', '50% 0%']]),
    video: '/projects/inquora/preview.mp4', liveUrl: 'https://inquora-puce.vercel.app', githubUrl: `${GH}/Inquora`,
    chiku: 'Ask questions. Discover knowledge.',
  },
  {
    id: 'ner-shield', title: 'NER-SHIELD', tagline: 'Predict disasters before they become disasters.', accent: '#22c55e',
    kind: 'Smart India Hackathon 2026 · Team project', status: 'in-progress',
    description: 'A landslide risk, early-warning and response platform for India’s North Eastern Region, built for problem statement SIH26001.',
    problem: 'Weather, terrain, satellite and field data sit in separate places, which slows down warnings in a region prone to landslides. NER-SHIELD brings them together.',
    technologies: ['Next.js', 'TypeScript', 'MapLibre GL', 'Three.js', 'Java 21', 'Spring Boot', 'FastAPI', 'PostgreSQL/PostGIS'],
    features: ['Map-based command centre with risk zones', 'Risk scores that show their contributing factors', 'Incident and field reporting', 'What-if rainfall scenarios'],
    highlights: ['Next.js frontend, Spring Boot API and a separate Python ML service', 'PostGIS for geospatial data', 'A decision-support tool; it does not replace official decisions'],
    screenshots: shots('ner-shield', [['home', 'NER-SHIELD home page: “Predict disasters. Before they become disasters.”']]),
    video: '/projects/ner-shield/preview.mp4', liveUrl: 'https://frontend1-six-xi.vercel.app', githubUrl: `${GH}/NER-SHIELD`,
    chiku: 'Hackathon build. Serious engineering inside.',
  },
  {
    id: 'alumnx', title: 'Alumnx FDE Agent', tagline: 'Answers with receipts. Jobs that fit.', accent: '#10b981',
    kind: 'AI agent', status: 'live',
    description: 'A WhatsApp-style assistant for Alumnx AI Labs that answers from a knowledge base, matches resumes to jobs, and shows what each conversation costs.',
    problem: 'Learners need trustworthy answers about programs, and the team needs to see what people ask and how satisfied they are.',
    technologies: ['FastAPI', 'React', 'Gemini', 'MCP', 'SQLite', 'BM25'],
    features: ['Answers with section citations', 'Says so when an answer isn’t in the knowledge base', 'Resume upload with ranked job matches', 'Analytics for questions, tokens and cost'],
    highlights: ['Jobs arrive over MCP and are re-ranked by skills, title and experience', 'Human feedback and AI-judged sentiment are kept separate', 'Without a job feed connected, it shows sample jobs labelled as demo data'],
    screenshots: shots('alumnx', [['chat', 'Alumnx AI Assistant welcome screen with suggested questions']]),
    video: '/projects/alumnx/preview.mp4', liveUrl: 'https://alumnx-fde-agent-jk0i.onrender.com', githubUrl: `${GH}/alumnx-fde-agent`,
    chiku: 'Another AI? Fine, this one’s worth meeting.',
  },
  {
    id: 'orbit', title: 'orbit.ai', tagline: 'Find the right AI. Not just another AI.', accent: '#2dd4bf',
    kind: 'AI tool discovery', status: 'source',
    description: 'Describe the job you need done and orbit.ai suggests AI tools from its catalog, with pages to browse, save and compare them.',
    problem: 'There are too many AI tools to test one by one. orbit.ai starts from the task instead of the tool name.',
    technologies: ['React', 'Vite', 'Context API'],
    features: ['Search by describing a task', 'Browse by category', 'Save tools and compare them', 'Light and dark themes'],
    highlights: ['State lives in React Context, with preferences saved in the browser', 'A smoke test renders every screen'],
    screenshots: shots('orbit', [['home', 'orbit.ai home page: “Find the right AI. Not just another AI.”'], ['trending', 'orbit.ai categories and trending tools']]),
    // liveUrl null: the Vercel deployment sits behind login protection; restore when a public URL exists.
    video: '/projects/orbit/preview.mp4', liveUrl: null, githubUrl: `${GH}/orbit.ai`,
    chiku: 'Every AI tool, one orbit.',
  },
  {
    id: 'brandverse', title: 'BrandVerse', tagline: 'Find the fashion brands worth your wardrobe.', accent: '#a855f7',
    kind: 'Fashion discovery', status: 'live',
    description: 'A place to explore fashion brands, browse them by style and compare up to four side by side.',
    problem: 'Comparing brands means opening a dozen sites. BrandVerse puts ratings, style and sustainability in one view.',
    technologies: ['React 19', 'TypeScript', 'Tailwind CSS', 'TanStack Query', 'Zustand', 'Vite'],
    features: ['Brand directory with search and filters', 'Compare up to four brands', 'Favourites', 'Dark mode'],
    highlights: ['One setting switches between mock data and a live API', 'The Spring Boot backend is still in development'],
    screenshots: shots('brandverse', [['home', 'BrandVerse home page: “Find the fashion brands worth your wardrobe”']]),
    video: '/projects/brandverse/preview.mp4', liveUrl: 'https://brand-verse-ten.vercel.app/', githubUrl: `${GH}/BrandVerse`,
    chiku: 'Fashion, but make it full-stack.',
  },
  {
    id: 'blockchain', title: 'Academic Certification', tagline: 'Certificates anyone can verify.', accent: '#38bdf8',
    kind: 'Blockchain-based · CertChain', status: 'source',
    description: 'CertChain is a blockchain-based academic certification platform with a premium dark interface for issuing, revoking and publicly verifying certificate records.',
    problem: 'Paper and PDF certificates are easy to forge and slow to check. CertChain anchors a certificate hash in a smart-contract registry so anyone can verify it without trusting a screenshot.',
    technologies: ['Next.js', 'React 19', 'TypeScript', 'Solidity', 'wagmi', 'Ethereum Sepolia'],
    features: ['Hash-only certificate registry — no personal data on-chain', 'Owner-authorized issuers can issue each certificate once', 'Revocation for certificates issued in error', 'Public verification flow for anyone with the certificate', 'Honest not-configured state that sends nothing until a contract address is set'],
    highlights: ['CertChainRegistry contract compiled with Solidity 0.8.28, but not yet deployed — on-chain issue/verify activates after Sepolia deployment', 'Deployment is paused while the hosting workspace is suspended, so no live demo link is shown', 'No auth, backend, IPFS, QR or admin panel yet; the local index is per-device only'],
    screenshots: [],
    video: '/projects/blockchain/preview.mp4', liveUrl: null, githubUrl: `${GH}/Blockchain_Based_Academic_Certification`, icon: 'certificate',
    chiku: 'Trust, transparency, and verification — no fake hashes here.',
  },
  {
    id: 'campusbridge', title: 'CampusBridge', tagline: 'Student requests, handled end to end.', accent: '#60a5fa',
    kind: 'University automation', status: 'private',
    description: 'University-admin automation that combines multi-agent workflows, RAG over institutional documents and RPA to handle student service requests.',
    technologies: ['Python', 'FastAPI', 'RAG', 'Multi-Agent', 'RPA'], features: [], highlights: [], screenshots: [],
    video: '/projects/campusbridge/preview.mp4', liveUrl: null, githubUrl: null, icon: 'campus',
    chiku: 'This one stays sealed. Ask Abhishek for a walkthrough.',
  },
  {
    id: 'catering', title: 'Lala Trivedi Catering', tagline: 'A live website for a real client.', accent: '#f59e0b',
    kind: 'Freelance · Jun – Jul 2026', status: 'live',
    description: 'The website customers use to explore a catering company’s services and cuisines and ask for a quote. I built the frontend.',
    technologies: ['React', 'Vite', 'Vercel'],
    features: ['Services, cuisines and gallery', 'Testimonials and FAQ', 'Quote-request form'], highlights: [],
    screenshots: shots('catering', [['home', 'Lala Trivedi Catering Service buffet counter with staff, “Pure Vegetarian. Unforgettable Flavours.”']]),
    video: '/projects/catering/preview.mp4', liveUrl: 'https://www.lalatrivedicateringservice.com', liveLabel: 'Visit site', githubUrl: null, icon: 'catering',
    chiku: 'Real client. Real customers. Live site.',
  },
];

export const byId = Object.fromEntries(projects.map((p) => [p.id, p]));

export const STATUS = {
  live: 'Live', source: 'Source available', 'open-source': 'Open source',
  'in-progress': 'In progress', 'details-soon': 'Details coming', private: 'Private repo',
};

export const FEATURED = ['studix', 'chiku', 'vantora'];

/* A row with one project is shown as a single wide card. */
export const rows = [
  { id: 'featured', title: 'Featured Projects', subtitle: 'Start here', items: FEATURED },
  { id: 'fullstack', title: 'Full-Stack Originals', subtitle: 'Frontend, backend and everything between', items: ['studix', 'vantora', 'chiku', 'brandverse'] },
  { id: 'tools', title: 'Developer Tools', subtitle: 'Built for people who build', items: ['github-doctor'] },
  { id: 'ai', title: 'AI & Intelligence', subtitle: 'Retrieval, agents and risk models', items: ['inquora', 'chiku', 'ner-shield', 'alumnx', 'orbit'] },
  { id: 'experimental', title: 'Experimental Projects', subtitle: 'Ideas being tested', items: ['blockchain', 'campusbridge'] },
  { id: 'client', title: 'Client Work', subtitle: 'Shipped for a real business', items: ['catering'] },
];
