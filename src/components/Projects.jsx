import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Github, ExternalLink, Mountain, FileSearch, ArrowRight, ArrowDown,
  Satellite, Waves, TrendingUp, Upload, Scissors, Sparkles, X,
  Database, MessageSquare, Shirt, Users, UtensilsCrossed, ChevronLeft,
  NotebookPen, Radio, Bot, Landmark, Orbit, Briefcase, Stethoscope,
  ChevronRight, Expand, Lock,
} from 'lucide-react';
import './Projects.css';

/* CHIKU's Project Vault — holographic archive terminal.
   Project data preserved from the previous showcase (truthful links only):
   CampusBridge repo was deleted (no dead link), Alumnx demo not deployed yet
   ("Demo soon"), GitHub Doctor is a CLI (source only). No screenshots exist
   in the repo, so the display uses an architecture/identity visual built
   from each project's real stack — never a fake screenshot. */
const projects = [
  {
    id: 'alumnx', title: 'Alumnx FDE Agent', category: 'AI Agent', status: 'DEMO SOON',
    subtitle: 'AI agent · Job matching · Analytics', icon: Bot, color: '#00ff87', badge: 'NEW',
    description: 'WhatsApp-style AI agent for Alumnx AI Labs: knowledge-base chat with citations and honest not-in-KB replies, resume-to-jobs matching via MCP with its own re-ranking, and an analytics dashboard separating human feedback from AI sentiment — with token/cost tracking per query.',
    tech: ['FastAPI', 'React', 'Gemini', 'MCP', 'SQLite', 'BM25 RAG'],
    details: ['KB-grounded answers with section citations', 'Resume upload → MCP jobs → re-ranked match cards', 'Human vs AI sentiment kept separate', 'Stage-wise token & cost ledger'],
    github: 'https://github.com/Abhishek102501/alumnx-fde-agent', demoSoon: true,
    chiku: 'Fresh from the vault. This one’s worth exploring.',
  },
  {
    id: 'github-doctor', title: 'GitHub Doctor', category: 'Developer Tool', status: 'OPEN SOURCE',
    subtitle: 'Diagnose. Improve. Stand Out.', icon: Stethoscope, color: '#00f5ff', badge: 'OPEN SOURCE · v2.0',
    description: 'Premium GitHub profile and repository audit platform: a zero-dependency Python CLI that scores profile and repository health across five categories and turns the findings into prioritized recommendations and quick wins.',
    tech: ['Python', 'CLI', 'GitHub API', 'HTML Dashboard', 'Zero Dependencies'],
    details: ['5-category deterministic scoring with coverage reporting', 'Terminal, HTML, Markdown and JSON reports', 'Recruiter, compare, history and quick-wins commands', '251 automated tests, standard library only'],
    github: 'https://github.com/Abhishek102501/github-doctor',
    chiku: 'The source code is ready whenever you are.',
  },
  {
    id: 'studix', title: 'Studix', category: 'EdTech Platform', status: 'SOURCE',
    subtitle: 'AI-Powered Collaborative Learning Platform', icon: Users, color: '#00f5ff',
    description: 'A learning platform with notes, real-time study rooms, peer messaging and AI study assistance with chat summaries.',
    tech: ['React', 'Vite', 'Node.js', 'Express.js', 'MongoDB Atlas', 'Socket.IO', 'Redis', 'Firebase', 'Groq API', 'Supabase Storage', 'Render'],
    flowLabel: 'Inside a study room',
    architecture: [
      { icon: NotebookPen, label: 'Shared Notes' }, { icon: Radio, label: 'Live Study Rooms' },
      { icon: MessageSquare, label: 'Peer Messaging' }, { icon: Bot, label: 'AI Study Assistant' },
    ],
    details: ['Real-time messaging with Socket.IO + Redis adapter', 'Node.js/Express backend with Firebase Auth', 'Separate frontend and backend services on Render', 'MongoDB Atlas and Redis in production'],
    github: 'https://github.com/Abhishek102501/Studix-Web-App',
    chiku: 'Built for students, by a student.',
  },
  {
    id: 'inquora', title: 'Inquora', category: 'RAG Application', status: 'LIVE',
    subtitle: 'Retrieval-Augmented PDF Q&A Application', icon: FileSearch, color: '#00ff87',
    description: 'Full-stack RAG application where users upload a PDF and ask questions, returning grounded answers with page-level citations.',
    tech: ['Python', 'FastAPI', 'Next.js', 'MongoDB Atlas Vector Search', 'Gemini API'],
    flowLabel: 'Architecture', isPipeline: true,
    architecture: [
      { icon: Upload, label: 'PyMuPDF Extraction' }, { icon: Scissors, label: 'Recursive Chunking' },
      { icon: Sparkles, label: 'Gemini Embeddings' }, { icon: Database, label: 'MongoDB Atlas Vector Search' },
      { icon: MessageSquare, label: 'Gemini Generation' },
    ],
    details: ['~10 REST endpoints', 'Document upload & management', 'Chat with conversation history', 'JWT per-user access control'],
    github: 'https://github.com/Abhishek102501/Inquora', demo: 'https://inquora-puce.vercel.app',
    chiku: 'Ask it anything. It answers with citations.',
  },
  {
    id: 'ner-shield', title: 'NER-SHIELD', category: 'AI · SIH 2026', status: 'LIVE',
    subtitle: 'AI Landslide Risk Intelligence & Early Warning Platform', icon: Mountain, color: '#00f5ff', badge: 'FEATURED · SIH26001',
    description: "An AI-driven landslide risk, early-warning and emergency-response platform for India's North Eastern Region, built for Smart India Hackathon 2026 (SIH26001, Ministry of DoNER).",
    tech: ['Next.js', 'React', 'TypeScript', 'MapLibre GL', 'Three.js', 'Spring Boot', 'FastAPI', 'PostgreSQL/PostGIS'],
    flowLabel: 'ML pipeline', isPipeline: true,
    architecture: [
      { icon: Satellite, label: 'U-Net — Satellite image segmentation' },
      { icon: Waves, label: 'LSTM — Rainfall forecasting' },
      { icon: TrendingUp, label: 'XGBoost — Risk scoring' },
    ],
    details: ['Frontend: Next.js + MapLibre GL risk maps + Three.js terrain visualization', 'Backend: Java 21 + Spring Boot', 'AI Microservice: Python + FastAPI', 'Data: PostgreSQL / PostGIS geospatial storage'],
    github: 'https://github.com/Abhishek102501/NER-SHIELD', demo: 'https://frontend1-six-xi.vercel.app',
    chiku: 'Hackathon build. Serious engineering inside.',
  },
  {
    id: 'brandverse', title: 'BrandVerse', category: 'Full-Stack Web', status: 'LIVE',
    subtitle: 'Fashion Discovery Platform', icon: Shirt, color: '#bf00ff',
    description: 'A fashion discovery platform for exploring brands, comparing collections, and tracking trends, with a service-layer architecture that swaps cleanly between mock and live backends.',
    tech: ['React 19', 'TypeScript', 'Tailwind CSS', 'Spring Boot', 'Spring Security', 'JWT', 'MySQL'],
    github: 'https://github.com/Abhishek102501/BrandVerse', demo: 'https://brand-verse-ten.vercel.app/',
    chiku: 'Fashion, but make it full-stack.',
  },
  {
    id: 'catering', title: 'Lala Trivedi Catering Service', category: 'Client Work', status: 'LIVE',
    subtitle: 'Live Business Website for a Catering Client', icon: UtensilsCrossed, color: '#FFA116', badge: 'FREELANCE · JUN – JUL 2026',
    description: 'Freelance frontend for a catering business: the React + Vite site its customers use to explore services and cuisines and ask for a quote.',
    tech: ['React', 'Vite', 'Vercel'],
    details: ['Services, cuisines and gallery sections', 'Testimonials, FAQ and contact sections', 'Quote-request modal', 'Deployed on Vercel'],
    demo: 'https://www.lalatrivedicateringservice.com', demoLabel: 'Visit Live Site',
    chiku: 'Real client. Real customers. Live site.',
  },
  {
    id: 'orbit', title: 'orbit.ai', category: 'AI Discovery', status: 'LIVE',
    subtitle: 'AI Tool Discovery Platform', icon: Orbit, color: '#00ff87',
    description: 'An AI tool discovery platform for finding, exploring, and comparing AI tools, built as a React port with context-based state management and persisted user preferences.',
    tech: ['React', 'Vite', 'Context API'],
    github: 'https://github.com/Abhishek102501/orbit.ai', demo: 'https://orbit-ai-git-main-abhishek102501s-projects.vercel.app/',
    chiku: 'Every AI tool, one orbit.',
  },
  {
    id: 'campusbridge', title: 'CampusBridge', category: 'AI Automation', status: 'REPO PRIVATE',
    subtitle: 'University-Admin Automation', icon: Landmark, color: '#00f5ff',
    description: 'University-admin automation platform combining multi-agent workflows, RAG over institutional documents and RPA to handle student service requests end to end.',
    tech: ['Python', 'FastAPI', 'RAG', 'Multi-Agent', 'RPA'],
    chiku: 'This record stays sealed — ask Abhishek for a walkthrough.',
  },
  {
    id: 'vantora', title: 'Vantora CRM', category: 'Java Backend', status: 'SOURCE',
    subtitle: 'Java CRM Backend', icon: Briefcase, color: '#FFA116',
    description: 'Java CRM backend for managing customers, leads and sales pipelines with clean layered architecture and REST APIs.',
    tech: ['Java', 'Spring Boot', 'REST APIs', 'MySQL'],
    github: 'https://github.com/Abhishek102501/Vantora-CRM',
    chiku: 'Clean layers. Clean APIs.',
  },
];

const STATUS_CLASS = { LIVE: 'live', 'OPEN SOURCE': 'open', SOURCE: 'source', 'DEMO SOON': 'soon', 'REPO PRIVATE': 'private' };

function ProjectDirectory({ selectedId, onSelect, listRef }) {
  return (
    <nav className="vault-directory" aria-label="Project directory">
      <p className="vault-panel-label">Project Directory</p>
      <div className="vault-dir-list" role="listbox" aria-label="Projects" ref={listRef}>
        {projects.map((p, i) => {
          const Icon = p.icon;
          const active = p.id === selectedId;
          return (
            <button key={p.id} type="button" role="option" aria-selected={active}
              data-project-id={p.id} onClick={() => onSelect(p.id)}
              className={`vault-dir-item${active ? ' is-active' : ''}`}
              style={{ '--vault-accent': p.color }}>
              <span className="vault-dir-index">{String(i + 1).padStart(2, '0')}</span>
              <Icon size={16} aria-hidden="true" className="vault-dir-icon" />
              <span className="vault-dir-text">
                <span className="vault-dir-name">{p.title}</span>
                <span className="vault-dir-cat">{p.category} · {p.tech[0]}</span>
              </span>
              <span className={`vault-status vault-status--${STATUS_CLASS[p.status]}`}>{p.status}</span>
              <span className="vault-dir-bar" aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </nav>
  );
}

/* Identity/architecture visual — clearly a schematic, not a screenshot. */
function HolographicVisual({ project }) {
  const Icon = project.icon;
  const nodes = project.architecture || project.tech.slice(0, 4).map((t) => ({ icon: null, label: t }));
  return (
    <div className="vault-visual" style={{ '--vault-accent': project.color }} aria-hidden="true">
      <div className="vault-visual-grid" />
      <div className="vault-visual-core">
        <span className="vault-visual-ring" />
        <span className="vault-visual-icon"><Icon size={34} /></span>
      </div>
      <div className="vault-visual-nodes">
        {nodes.map(({ icon: NodeIcon, label }, i) => (
          <span key={label} className="vault-node" style={{ '--node-i': i }}>
            {NodeIcon ? <NodeIcon size={12} /> : <span className="vault-node-dot" />}
            {label}
            {project.isPipeline && i < nodes.length - 1 && <ArrowRight size={11} className="vault-node-arrow" />}
          </span>
        ))}
      </div>
      <p className="vault-visual-tag">{project.flowLabel || 'System schematic'}</p>
    </div>
  );
}

function ProjectLinks({ project }) {
  return (
    <div className="vault-links">
      {project.github && (
        <a href={project.github} target="_blank" rel="noreferrer" className="vault-btn vault-btn--github">
          <Github size={16} aria-hidden="true" /> GitHub
        </a>
      )}
      {project.demo && (
        <a href={project.demo} target="_blank" rel="noreferrer" className="vault-btn vault-btn--demo">
          <ExternalLink size={16} aria-hidden="true" /> {project.demoLabel || 'Live Demo'}
        </a>
      )}
      {project.demoSoon && (
        <span className="vault-btn vault-btn--soon" aria-disabled="true" title="Deployment in progress">
          <ExternalLink size={16} aria-hidden="true" /> Demo soon
        </span>
      )}
      {!project.github && !project.demo && (
        <span className="vault-btn vault-btn--soon" aria-disabled="true">
          <Lock size={15} aria-hidden="true" /> Repository not public
        </span>
      )}
    </div>
  );
}

function HolographicDisplay({ project, scanning, reduceMotion, onExpand }) {
  return (
    <div className="vault-display" style={{ '--vault-accent': project.color }}>
      {scanning && !reduceMotion && <div className="vault-scanline" aria-hidden="true" />}
      <AnimatePresence mode="wait" initial={false}>
        <motion.article key={project.id} className="vault-display-inner" aria-live="polite"
          initial={reduceMotion ? false : { opacity: 0, y: 10, filter: 'blur(4px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={reduceMotion ? undefined : { opacity: 0, y: -8, filter: 'blur(4px)' }}
          transition={{ duration: reduceMotion ? 0 : 0.32, ease: [0.16, 1, 0.3, 1] }}>
          <HolographicVisual project={project} />
          <div className="vault-display-body">
            <div className="vault-display-head">
              <div>
                <h3>{project.title}</h3>
                <p className="vault-subtitle">{project.subtitle}</p>
              </div>
              {project.badge && <span className="vault-badge">{project.badge}</span>}
            </div>
            <p className="vault-desc">{project.description}</p>
            {project.details && (
              <ul className="vault-highlights">
                {project.details.slice(0, 3).map((d) => (
                  <li key={d}><ArrowRight size={11} aria-hidden="true" />{d}</li>
                ))}
              </ul>
            )}
            <div className="vault-chips">
              {project.tech.slice(0, 6).map((t) => <span key={t} className="vault-chip">{t}</span>)}
              {project.tech.length > 6 && <span className="vault-chip vault-chip--more">+{project.tech.length - 6}</span>}
            </div>
            <div className="vault-display-actions">
              <ProjectLinks project={project} />
              <button type="button" className="vault-expand" onClick={onExpand}
                aria-haspopup="dialog" aria-label={`Open full case study for ${project.title}`}>
                <Expand size={15} aria-hidden="true" /> Case study
              </button>
            </div>
          </div>
        </motion.article>
      </AnimatePresence>
    </div>
  );
}

/* CHIKU presence: typographic console + status light. The real CHIKU is the
   site's Three.js companion; no imitation robot is drawn here. */
function ChikuVaultAssistant({ project, activated, scanning }) {
  const message = !activated
    ? 'Vault standby…'
    : scanning
      ? 'Retrieving project information…'
      : project.chiku;
  return (
    <aside className="vault-chiku" aria-label="CHIKU, vault operator">
      <p className="vault-panel-label">Vault Operator</p>
      <p className="vault-chiku-name">CHIKU<span>.</span></p>
      <p className="vault-chiku-role">
        <span className={`vault-chiku-light${activated ? ' is-on' : ''}`} aria-hidden="true" />
        {activated ? 'Archive online' : 'Standby'}
      </p>
      <div className="vault-chiku-msg" aria-live="polite">
        <p>“{message}”</p>
      </div>
      <dl className="vault-chiku-meta">
        <div><dt>Record</dt><dd>{project.title}</dd></div>
        <div><dt>Class</dt><dd>{project.category}</dd></div>
        <div><dt>Access</dt><dd>{project.status}</dd></div>
      </dl>
    </aside>
  );
}

function ProjectDetailsDialog({ project, onClose }) {
  const closeRef = useRef(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.documentElement.style.overflow = prevOverflow;
    };
  }, [onClose]);
  if (!project) return null;
  const Icon = project.icon;
  return (
    <div className="vault-dialog-backdrop" onClick={onClose}>
      <div className="vault-dialog" role="dialog" aria-modal="true"
        aria-label={`${project.title} case study`} onClick={(e) => e.stopPropagation()}
        style={{ '--vault-accent': project.color }}>
        <button ref={closeRef} type="button" className="vault-dialog-close" onClick={onClose} aria-label="Close case study">
          <X size={18} aria-hidden="true" />
        </button>
        <div className="vault-display-head">
          <span className="vault-dialog-icon"><Icon size={22} aria-hidden="true" /></span>
          <div>
            <h3>{project.title}</h3>
            <p className="vault-subtitle">{project.subtitle}</p>
          </div>
          <span className={`vault-status vault-status--${STATUS_CLASS[project.status]}`}>{project.status}</span>
        </div>
        <p className="vault-desc">{project.description}</p>
        {project.architecture && (
          <>
            <p className="vault-panel-label">{project.flowLabel}</p>
            <div className="vault-flow">
              {project.architecture.map(({ icon: StepIcon, label }, i) => (
                <span key={label} className="vault-flow-step-wrap">
                  <span className="vault-flow-step"><StepIcon size={13} aria-hidden="true" />{label}</span>
                  {project.isPipeline && i < project.architecture.length - 1 && <ArrowRight size={12} aria-hidden="true" />}
                </span>
              ))}
            </div>
          </>
        )}
        {project.details && (
          <>
            <p className="vault-panel-label">Key highlights</p>
            <ul className="vault-highlights vault-highlights--full">
              {project.details.map((d) => <li key={d}><ArrowRight size={11} aria-hidden="true" />{d}</li>)}
            </ul>
          </>
        )}
        <p className="vault-panel-label">Technology</p>
        <div className="vault-chips">
          {project.tech.map((t) => <span key={t} className="vault-chip">{t}</span>)}
        </div>
        <ProjectLinks project={project} />
        {!project.github && !project.demo && (
          <p className="vault-note">Repository not public — happy to walk through it on request.</p>
        )}
      </div>
    </div>
  );
}

function MobileProjectSelector({ selectedId, onSelect, index, onStep }) {
  const listRef = useRef(null);
  useEffect(() => {
    listRef.current?.querySelector(`[data-project-id="${selectedId}"]`)
      ?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [selectedId]);
  return (
    <div className="vault-mobile-selector">
      <button type="button" className="vault-step" onClick={() => onStep(-1)} aria-label="Previous project">
        <ChevronLeft size={20} aria-hidden="true" />
      </button>
      <div className="vault-mobile-list" ref={listRef} role="listbox" aria-label="Projects">
        {projects.map((p) => {
          const Icon = p.icon;
          const active = p.id === selectedId;
          return (
            <button key={p.id} type="button" role="option" aria-selected={active}
              data-project-id={p.id} onClick={() => onSelect(p.id)}
              className={`vault-mobile-chip${active ? ' is-active' : ''}`}
              style={{ '--vault-accent': p.color }}>
              <Icon size={15} aria-hidden="true" />{p.title}
            </button>
          );
        })}
      </div>
      <button type="button" className="vault-step" onClick={() => onStep(1)} aria-label="Next project">
        <ChevronRight size={20} aria-hidden="true" />
      </button>
      <span className="vault-mobile-count" aria-hidden="true">{index + 1} / {projects.length}</span>
    </div>
  );
}

export default function Projects() {
  const sectionRef = useRef(null);
  const dirListRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const [activated, setActivated] = useState(false);
  const [inViewport, setInViewport] = useState(false);
  const [selectedId, setSelectedId] = useState('alumnx');
  const [scanning, setScanning] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const scanTimer = useRef(null);

  const index = useMemo(() => projects.findIndex((p) => p.id === selectedId), [selectedId]);
  const project = projects[index] || projects[0];

  /* Activation once on first visibility; inViewport pauses ambient motion. */
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return undefined;
    const obs = new IntersectionObserver(([entry]) => {
      setInViewport(entry.isIntersecting);
      if (entry.isIntersecting) setActivated(true);
    }, { threshold: 0.18 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => () => clearTimeout(scanTimer.current), []);

  const select = useCallback((id) => {
    setSelectedId((prev) => {
      if (prev === id) return prev;
      if (!reduceMotion) {
        setScanning(true);
        clearTimeout(scanTimer.current);
        scanTimer.current = setTimeout(() => setScanning(false), 480);
      }
      return id;
    });
  }, [reduceMotion]);

  const step = useCallback((dir) => {
    const next = projects[(index + dir + projects.length) % projects.length];
    select(next.id);
  }, [index, select]);

  /* Arrow-key navigation within the directory / mobile selector. */
  const onKeyDown = (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowRight' && e.key !== 'ArrowUp' && e.key !== 'ArrowLeft') return;
    const target = e.target.closest('[data-project-id]');
    if (!target) return;
    e.preventDefault();
    const dir = (e.key === 'ArrowDown' || e.key === 'ArrowRight') ? 1 : -1;
    const next = projects[(index + dir + projects.length) % projects.length];
    select(next.id);
    requestAnimationFrame(() => {
      sectionRef.current?.querySelectorAll(`[data-project-id="${next.id}"]`)
        .forEach((el) => { if (el.offsetParent !== null) el.focus(); });
    });
  };

  const touch = useRef(null);
  const onTouchStart = (e) => { touch.current = e.touches[0].clientX; };
  const onTouchEnd = (e) => {
    if (touch.current == null) return;
    const dx = e.changedTouches[0].clientX - touch.current;
    touch.current = null;
    if (Math.abs(dx) > 56) step(dx < 0 ? 1 : -1);
  };

  return (
    <section id="projects" ref={sectionRef} className="relative py-12 grid-bg pl-6 sm:pl-10 md:pl-24">
      <div className="absolute inset-0 pointer-events-none" style={{
        background: 'radial-gradient(ellipse 50% 50% at 90% 20%, rgba(191,0,255,0.05) 0%, transparent 60%)',
      }} />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 md:px-12" onKeyDown={onKeyDown}>
        <div className="mb-5">
          <p className="text-xs font-mono text-cyan-400/60 tracking-[0.3em] uppercase mb-2">03 / Projects</p>
          <h2 className="vault-heading"><span className="vault-heading-bar" aria-hidden="true" />CHIKU’s Project Vault</h2>
          <p className="vault-heading-sub">Vault unlocked. Explore Abhishek’s work — select a record, CHIKU retrieves it.</p>
        </div>

        <div className={`vault-terminal${activated ? ' is-activated' : ''}${inViewport && !reduceMotion ? ' is-live' : ''}`}
          style={{ '--vault-accent': project.color }}>
          <div className="vault-terminal-top" aria-hidden="true">
            <span className="vault-top-dot" /><span className="vault-top-dot" /><span className="vault-top-dot vault-top-dot--orange" />
            <span className="vault-top-title">CHIKU // PROJECT VAULT</span>
            <span className="vault-top-status">{activated ? 'ARCHIVE ONLINE' : 'STANDBY'}</span>
          </div>

          <MobileProjectSelector selectedId={selectedId} onSelect={select} index={index} onStep={step} />

          <div className="vault-body" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
            <ProjectDirectory selectedId={selectedId} onSelect={select} listRef={dirListRef} />
            <HolographicDisplay project={project} scanning={scanning}
              reduceMotion={reduceMotion} onExpand={() => setDialogOpen(true)} />
            <ChikuVaultAssistant project={project} activated={activated} scanning={scanning} />
          </div>

          <div className="vault-terminal-base" aria-hidden="true">
            <span className="vault-base-line" />
          </div>
        </div>

        <div className="vault-next">
          <a href="#opensource">Next section <ArrowDown size={16} aria-hidden="true" /></a>
        </div>
      </div>

      {dialogOpen && <ProjectDetailsDialog project={project} onClose={() => setDialogOpen(false)} />}
    </section>
  );
}
