import { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import {
  Github, ExternalLink, Mountain, FileSearch, ArrowRight, ArrowDown,
  Satellite, Waves, TrendingUp, Upload, Scissors, Sparkles,
  Database, MessageSquare, Shirt, Sparkle, Users, UtensilsCrossed,
  NotebookPen, Radio, Bot, Download, Landmark, Orbit, Briefcase, Stethoscope,
} from 'lucide-react';
import './Projects.css';

/* All projects previously shown in this section, preserved with their
   truthful links/descriptions, plus Alumnx FDE Agent.
   CampusBridge's GitHub repo was deleted, so its dead link is removed.
   Alumnx has no deployed demo yet — shown honestly as "Demo soon". */
const projects = [
  {
    id: 'alumnx',
    title: 'Alumnx FDE Agent',
    subtitle: 'AI agent · Job matching · Analytics',
    icon: Bot,
    color: '#00ff87',
    badge: 'NEW',
    description:
      'WhatsApp-style AI agent for Alumnx AI Labs: knowledge-base chat with citations and honest not-in-KB replies, resume-to-jobs matching via MCP with its own re-ranking, and an analytics dashboard separating human feedback from AI sentiment — with token/cost tracking per query.',
    tech: ['FastAPI', 'React', 'Gemini', 'MCP', 'SQLite', 'BM25 RAG'],
    details: [
      'KB-grounded answers with section citations',
      'Resume upload → MCP jobs → re-ranked match cards',
      'Human vs AI sentiment kept separate',
      'Stage-wise token & cost ledger',
    ],
    github: 'https://github.com/Abhishek102501/alumnx-fde-agent',
    demoSoon: true,
  },
  {
    id: 'github-doctor',
    title: 'GitHub Doctor',
    subtitle: 'Diagnose. Improve. Stand Out.',
    icon: Stethoscope,
    color: '#00f5ff',
    badge: 'OPEN SOURCE · v2.0',
    description:
      'Premium GitHub profile and repository audit platform: a zero-dependency Python CLI that scores profile and repository health across five categories and turns the findings into prioritized recommendations and quick wins.',
    tech: ['Python', 'CLI', 'GitHub API', 'HTML Dashboard', 'Zero Dependencies'],
    details: [
      '5-category deterministic scoring with coverage reporting',
      'Terminal, HTML, Markdown and JSON reports',
      'Recruiter, compare, history and quick-wins commands',
      '251 automated tests, standard library only',
    ],
    github: 'https://github.com/Abhishek102501/github-doctor',
    // CLI tool — no live demo link; GitHub only.
  },
  {
    id: 'studix',
    title: 'Studix',
    subtitle: 'AI-Powered Collaborative Learning Platform',
    icon: Users,
    color: '#00f5ff',
    description:
      'A learning platform with notes, real-time study rooms, peer messaging and AI study assistance with chat summaries.',
    tech: ['React', 'Vite', 'Node.js', 'Express.js', 'MongoDB Atlas', 'Socket.IO', 'Redis', 'Firebase', 'Groq API', 'Supabase Storage', 'Render'],
    flowLabel: 'Inside a study room',
    architecture: [
      { icon: NotebookPen, label: 'Shared Notes' },
      { icon: Radio, label: 'Live Study Rooms' },
      { icon: MessageSquare, label: 'Peer Messaging' },
      { icon: Bot, label: 'AI Study Assistant' },
    ],
    details: [
      'Real-time messaging with Socket.IO + Redis adapter',
      'Node.js/Express backend with Firebase Auth',
      'Separate frontend and backend services on Render',
      'MongoDB Atlas and Redis in production',
    ],
    github: 'https://github.com/Abhishek102501/Studix-Web-App',
  },
  {
    id: 'inquora',
    title: 'Inquora',
    subtitle: 'Retrieval-Augmented PDF Q&A Application',
    icon: FileSearch,
    color: '#00ff87',
    description:
      'Full-stack RAG application where users upload a PDF and ask questions, returning grounded answers with page-level citations.',
    tech: ['Python', 'FastAPI', 'Next.js', 'MongoDB Atlas Vector Search', 'Gemini API'],
    flowLabel: 'Architecture',
    isPipeline: true,
    architecture: [
      { icon: Upload, label: 'PyMuPDF Extraction' },
      { icon: Scissors, label: 'Recursive Chunking' },
      { icon: Sparkles, label: 'Gemini Embeddings' },
      { icon: Database, label: 'MongoDB Atlas Vector Search' },
      { icon: MessageSquare, label: 'Gemini Generation' },
    ],
    details: [
      '~10 REST endpoints',
      'Document upload & management',
      'Chat with conversation history',
      'JWT per-user access control',
    ],
    github: 'https://github.com/Abhishek102501/Inquora',
    demo: 'https://inquora-puce.vercel.app',
  },
  {
    id: 'ner-shield',
    title: 'NER-SHIELD',
    subtitle: 'AI Landslide Risk Intelligence & Early Warning Platform',
    icon: Mountain,
    color: '#00f5ff',
    badge: 'FEATURED · SIH26001',
    description:
      "An AI-driven landslide risk, early-warning and emergency-response platform for India's North Eastern Region, built for Smart India Hackathon 2026 (SIH26001, Ministry of DoNER).",
    tech: ['Next.js', 'React', 'TypeScript', 'MapLibre GL', 'Three.js', 'Spring Boot', 'FastAPI', 'PostgreSQL/PostGIS'],
    flowLabel: 'ML pipeline',
    isPipeline: true,
    architecture: [
      { icon: Satellite, label: 'U-Net — Satellite image segmentation' },
      { icon: Waves, label: 'LSTM — Rainfall forecasting' },
      { icon: TrendingUp, label: 'XGBoost — Risk scoring' },
    ],
    details: [
      'Frontend: Next.js + MapLibre GL risk maps + Three.js terrain visualization',
      'Backend: Java 21 + Spring Boot',
      'AI Microservice: Python + FastAPI',
      'Data: PostgreSQL / PostGIS geospatial storage',
    ],
    github: 'https://github.com/Abhishek102501/NER-SHIELD',
    demo: 'https://frontend1-six-xi.vercel.app',
  },
  {
    id: 'brandverse',
    title: 'BrandVerse',
    subtitle: 'Fashion Discovery Platform',
    icon: Shirt,
    color: '#bf00ff',
    description:
      'A fashion discovery platform for exploring brands, comparing collections, and tracking trends, with a service-layer architecture that swaps cleanly between mock and live backends.',
    tech: ['React 19', 'TypeScript', 'Tailwind CSS', 'Spring Boot', 'Spring Security', 'JWT', 'MySQL'],
    github: 'https://github.com/Abhishek102501/BrandVerse',
    demo: 'https://brand-verse-ten.vercel.app/',
  },
  {
    id: 'catering',
    title: 'Lala Trivedi Catering Service',
    subtitle: 'Live Business Website for a Catering Client',
    icon: UtensilsCrossed,
    color: '#FFA116',
    badge: 'FREELANCE · JUN – JUL 2026',
    description:
      'Freelance frontend for a catering business: the React + Vite site its customers use to explore services and cuisines and ask for a quote.',
    tech: ['React', 'Vite', 'Vercel'],
    details: [
      'Services, cuisines and gallery sections',
      'Testimonials, FAQ and contact sections',
      'Quote-request modal',
      'Deployed on Vercel',
    ],
    demo: 'https://www.lalatrivedicateringservice.com',
    demoLabel: 'Visit Live Site',
  },
  {
    id: 'orbit',
    title: 'orbit.ai',
    subtitle: 'AI Tool Discovery Platform',
    icon: Orbit,
    color: '#00ff87',
    description:
      'An AI tool discovery platform for finding, exploring, and comparing AI tools, built as a React port with context-based state management and persisted user preferences.',
    tech: ['React', 'Vite', 'Context API'],
    github: 'https://github.com/Abhishek102501/orbit.ai',
    demo: 'https://orbit-ai-git-main-abhishek102501s-projects.vercel.app/',
  },
  {
    id: 'campusbridge',
    title: 'CampusBridge',
    subtitle: 'University-Admin Automation',
    icon: Landmark,
    color: '#00f5ff',
    description:
      'University-admin automation platform combining multi-agent workflows, RAG over institutional documents and RPA to handle student service requests end to end.',
    tech: ['Python', 'FastAPI', 'RAG', 'Multi-Agent', 'RPA'],
    // GitHub repo was deleted (empty placeholder) — no dead link shown.
  },
  {
    id: 'vantora',
    title: 'Vantora CRM',
    subtitle: 'Java CRM Backend',
    icon: Briefcase,
    color: '#FFA116',
    description:
      'Java CRM backend for managing customers, leads and sales pipelines with clean layered architecture and REST APIs.',
    tech: ['Java', 'Spring Boot', 'REST APIs', 'MySQL'],
    github: 'https://github.com/Abhishek102501/Vantora-CRM',
  },
];

/* 10 projects across 3 shelves (3 / 4 / 3) — top shelf stays prominent. */
const shelves = [projects.slice(0, 3), projects.slice(3, 7), projects.slice(7, 10)];

function RobotMascot() {
  return (
    <svg className="vm-robot" viewBox="0 0 120 150" role="img" aria-label="CHIKU robot mascot">
      <line x1="42" y1="26" x2="34" y2="8" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />
      <line x1="78" y1="26" x2="86" y2="8" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />
      <circle cx="33" cy="7" r="6" fill="#ffb020" />
      <circle cx="87" cy="7" r="6" fill="#ffb020" />
      <ellipse cx="60" cy="52" rx="42" ry="34" fill="#f97316" />
      <ellipse cx="60" cy="52" rx="42" ry="34" fill="url(#vmRobotShade)" />
      <defs>
        <radialGradient id="vmRobotShade" cx="35%" cy="25%" r="90%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="55%" stopColor="#fff" stopOpacity="0" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.35" />
        </radialGradient>
      </defs>
      <circle cx="18" cy="54" r="8" fill="#ea580c" />
      <circle cx="102" cy="54" r="8" fill="#ea580c" />
      <circle cx="44" cy="50" r="13" fill="#082f3a" />
      <circle cx="76" cy="50" r="13" fill="#082f3a" />
      <circle cx="44" cy="50" r="8" fill="#00cfff" />
      <circle cx="76" cy="50" r="8" fill="#00cfff" />
      <circle cx="41" cy="46" r="3" fill="#e0fbff" />
      <circle cx="73" cy="46" r="3" fill="#e0fbff" />
      <path d="M50 70 Q60 78 70 70" stroke="#7c2d12" strokeWidth="3" fill="none" strokeLinecap="round" />
      <rect x="42" y="88" width="36" height="30" rx="12" fill="#f97316" />
      <circle cx="60" cy="102" r="7" fill="#00e5ff" />
      <path d="M44 94 Q24 104 18 122" stroke="#ea580c" strokeWidth="9" fill="none" strokeLinecap="round" />
      <path d="M76 94 Q96 88 106 74" stroke="#ea580c" strokeWidth="9" fill="none" strokeLinecap="round" />
      <rect x="42" y="118" width="13" height="20" rx="6" fill="#ea580c" />
      <rect x="65" y="118" width="13" height="20" rx="6" fill="#ea580c" />
      <ellipse cx="46" cy="142" rx="11" ry="5" fill="#c2410c" />
      <ellipse cx="74" cy="142" rx="11" ry="5" fill="#c2410c" />
    </svg>
  );
}

function ProjectBox({ project, selected, onSelect }) {
  const Icon = project.icon;
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={`Select ${project.title}`}
      onClick={() => onSelect(project.id)}
      className={`vm-box${selected ? ' vm-box--selected' : ''}`}
      style={{ '--vm-accent': project.color }}
    >
      <span className="vm-box-spine" aria-hidden="true">{project.title}</span>
      <span className="vm-box-face">
        <Icon size={26} aria-hidden="true" />
        <span className="vm-box-title">{project.title}</span>
        <span className="vm-box-sub">{project.tech.slice(0, 2).join(' · ')}</span>
      </span>
      <span className="vm-box-glow" aria-hidden="true" />
    </button>
  );
}

function TrayCard({ project }) {
  const Icon = project.icon;
  return (
    <article className="vm-tray-card" style={{ '--vm-accent': project.color }} aria-live="polite">
      <div className="vm-tray-head">
        <span className="vm-tray-icon"><Icon size={24} aria-hidden="true" /></span>
        <div>
          <h3>{project.title}</h3>
          <p className="vm-tray-subtitle">{project.subtitle}</p>
        </div>
        {project.badge && <span className="vm-badge">{project.badge}</span>}
      </div>

      <p className="vm-tray-desc">{project.description}</p>

      {project.architecture && (
        <div className="vm-flow">
          <p className="vm-flow-label">{project.flowLabel}</p>
          <div className="vm-flow-steps">
            {project.architecture.map(({ icon: StepIcon, label }, i) => (
              <span key={label} className="vm-flow-step-wrap">
                <span className="vm-flow-step"><StepIcon size={13} aria-hidden="true" />{label}</span>
                {project.isPipeline && i < project.architecture.length - 1 && (
                  <ArrowRight size={12} className="vm-flow-arrow" aria-hidden="true" />
                )}
              </span>
            ))}
          </div>
        </div>
      )}

      {project.details && (
        <ul className="vm-details">
          {project.details.map((d) => (
            <li key={d}><ArrowRight size={10} aria-hidden="true" />{d}</li>
          ))}
        </ul>
      )}

      <div className="vm-chips">
        {project.tech.map((t) => <span key={t} className="vm-chip">{t}</span>)}
      </div>

      <div className="vm-links">
        {project.github && (
          <a href={project.github} target="_blank" rel="noreferrer" className="vm-btn vm-btn--github">
            <Github size={15} aria-hidden="true" /> GitHub
          </a>
        )}
        {project.demo && (
          <a href={project.demo} target="_blank" rel="noreferrer" className="vm-btn vm-btn--demo">
            <ExternalLink size={15} aria-hidden="true" /> {project.demoLabel || 'Live Demo'}
          </a>
        )}
        {project.demoSoon && (
          <span className="vm-btn vm-btn--soon" aria-disabled="true" title="Deployment in progress">
            <ExternalLink size={15} aria-hidden="true" /> Demo soon
          </span>
        )}
        {!project.github && !project.demo && (
          <p className="vm-no-links">Repository not public — happy to walk through it on request.</p>
        )}
      </div>
    </article>
  );
}

export default function Projects() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-100px' });
  const reduceMotion = useReducedMotion();
  const [selectedId, setSelectedId] = useState('alumnx');
  const [dispensedId, setDispensedId] = useState('alumnx');
  const [dispensing, setDispensing] = useState(false);
  const timer = useRef(null);

  const selected = projects.find((p) => p.id === selectedId);
  const dispensed = projects.find((p) => p.id === dispensedId);

  useEffect(() => () => clearTimeout(timer.current), []);

  const dispense = () => {
    if (dispensing) return;
    if (selectedId === dispensedId || reduceMotion) {
      setDispensedId(selectedId);
      return;
    }
    setDispensing(true);
    timer.current = setTimeout(() => {
      setDispensedId(selectedId);
      setDispensing(false);
    }, 750);
  };

  return (
    <section id="projects" className="relative py-12 grid-bg pl-6 sm:pl-10 md:pl-24">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 50% 50% at 90% 20%, rgba(191,0,255,0.05) 0%, transparent 60%)',
        }}
      />

      <div ref={ref} className="max-w-6xl mx-auto px-6 md:px-12">
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={inView ? { opacity: 1, x: 0 } : {}}
          className="mb-6"
        >
          <p className="text-xs font-mono text-cyan-400/60 tracking-[0.3em] uppercase mb-2">03 / Projects</p>
          <h2 className="vm-heading">
            <span className="vm-heading-bar" aria-hidden="true" />
            Projects
          </h2>
          <p className="vm-heading-sub">Pick a project from the shelf, hit dispense, and it drops into the tray.</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="vm-machine"
        >
          <div className="vm-upper">
            {/* Glass cabinet with shelves */}
            <div className="vm-cabinet" role="radiogroup" aria-label="Projects on the shelves">
              <div className="vm-glass" aria-hidden="true" />
              {shelves.map((row, rowIdx) => (
                <div key={rowIdx} className="vm-shelf-row">
                  <div
                    className={`vm-shelf-items vm-shelf-items--${row.length}`}
                    style={{ gridTemplateColumns: `repeat(${row.length}, minmax(0, 1fr))` }}
                  >
                    {row.map((project) => (
                      <div key={project.id} className="vm-slot">
                        <ProjectBox
                          project={project}
                          selected={project.id === selectedId}
                          onSelect={setSelectedId}
                        />
                        <span
                          className={`vm-slot-light${project.id === selectedId ? ' vm-slot-light--on' : ''}`}
                          aria-hidden="true"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="vm-shelf" aria-hidden="true" />
                </div>
              ))}
            </div>

            {/* Control panel */}
            <div className="vm-panel">
              <div className="vm-select" role="radiogroup" aria-label="Select a project">
                <p className="vm-select-title">Select</p>
                <div className="vm-select-list">
                  {projects.map((project) => {
                    const Icon = project.icon;
                    const isSelected = project.id === selectedId;
                    return (
                      <button
                        key={project.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => setSelectedId(project.id)}
                        className={`vm-select-item${isSelected ? ' vm-select-item--selected' : ''}`}
                        style={{ '--vm-accent': project.color }}
                      >
                        <Icon size={15} aria-hidden="true" />
                        <span className="vm-select-name">{project.title}</span>
                        <span className="vm-radio" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={dispense}
                disabled={dispensing}
                className="vm-dispense"
                aria-label={`Dispense ${selected.title}`}
              >
                <Download size={20} aria-hidden="true" />
                {dispensing ? 'Dispensing…' : 'Dispense Project'}
              </button>

              <div className="vm-vents" aria-hidden="true"><span /><span /><span /><span /></div>
            </div>
          </div>

          {/* Dispensing tray */}
          <div className="vm-tray">
            <div className="vm-tray-light" aria-hidden="true" />
            {dispensing && (
              <div
                className="vm-drop"
                style={{ '--vm-accent': selected.color }}
                aria-hidden="true"
              >
                <selected.icon size={22} />
                <span>{selected.title}</span>
              </div>
            )}
            <motion.div
              key={dispensed.id}
              initial={reduceMotion ? false : { opacity: 0, y: -26, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              <TrayCard project={dispensed} />
            </motion.div>
            <RobotMascot />
          </div>

          <div className="vm-base" aria-hidden="true">
            <span className="vm-speaker" />
          </div>
        </motion.div>

        <div className="vm-next">
          <a href="#opensource">
            Next section <ArrowDown size={16} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
