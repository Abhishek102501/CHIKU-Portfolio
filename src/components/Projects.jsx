import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence, motion, animate, useMotionValue, useMotionValueEvent, useReducedMotion,
} from 'framer-motion';
import {
  Github, ExternalLink, Mountain, FileSearch, ArrowRight, ArrowDown,
  Satellite, Waves, TrendingUp, Upload, Scissors, Sparkles, X,
  Database, MessageSquare, Shirt, Users, UtensilsCrossed, ChevronLeft,
  NotebookPen, Radio, Bot, Landmark, Orbit, Briefcase, Stethoscope,
  ChevronRight, Lock, Maximize2,
} from 'lucide-react';
import './Projects.css';

/* CHIKU Project Orbit — 3D circular album carousel.
   Real circular math: each card sits on a circle (angle = offset * 36deg,
   x = R*sin, z = R*(cos-1), rotateY = angle), offset wrapped to [-5, 5] so
   rotation loops infinitely in both directions with no jump. Position is a
   continuous float driven by drag inertia + spring snapping.
   Project data preserved truthfully: CampusBridge repo deleted (no dead
   link), Alumnx demo not deployed ("Demo soon"), GitHub Doctor is a CLI
   (source only). No screenshots exist in the repo, so card artwork is a
   premium project-identity visual from each project's real stack/icon —
   never a fake screenshot. */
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

const COUNT = projects.length;
const STEP_DEG = 360 / COUNT;
const STATUS_CLASS = { LIVE: 'live', 'OPEN SOURCE': 'open', SOURCE: 'source', 'DEMO SOON': 'soon', 'REPO PRIVATE': 'private' };

/* Wrap an index offset to the shortest path around the circle: [-5, 5]. */
function wrapOffset(offset) {
  let o = offset % COUNT;
  if (o > COUNT / 2) o -= COUNT;
  if (o < -COUNT / 2) o += COUNT;
  return o;
}
const indexAt = (pos) => ((Math.round(pos) % COUNT) + COUNT) % COUNT;

/* Premium identity artwork (no repo screenshots exist): orbit ring, icon
   core, real stack nodes — clearly an identity visual, not a screenshot. */
function ProjectArtwork({ project, large = false }) {
  const Icon = project.icon;
  const nodes = project.architecture || project.tech.slice(0, 4).map((t) => ({ icon: null, label: t }));
  return (
    <div className={`orbit-art${large ? ' orbit-art--large' : ''}`} style={{ '--orbit-accent': project.color }} aria-hidden="true">
      <div className="orbit-art-grid" />
      <div className="orbit-art-glow" />
      <div className="orbit-art-core">
        <span className="orbit-art-ring" />
        <span className="orbit-art-ring orbit-art-ring--2" />
        <span className="orbit-art-icon"><Icon size={large ? 52 : 40} /></span>
      </div>
      <div className="orbit-art-nodes">
        {nodes.slice(0, large ? 5 : 4).map(({ icon: NodeIcon, label }, i) => (
          <span key={label} className="orbit-node" style={{ '--node-i': i }}>
            {NodeIcon ? <NodeIcon size={11} /> : <span className="orbit-node-dot" />}
            <span className="orbit-node-label">{label}</span>
            {project.isPipeline && i < nodes.length - 1 && <ArrowRight size={10} className="orbit-node-arrow" />}
          </span>
        ))}
      </div>
      <span className="orbit-art-tag">{project.flowLabel || project.category}</span>
      <span className="orbit-art-shine" />
    </div>
  );
}

function ProjectLinks({ project, big = false }) {
  return (
    <div className={`orbit-links${big ? ' orbit-links--big' : ''}`}>
      {project.github && (
        <a href={project.github} target="_blank" rel="noreferrer" className="orbit-btn orbit-btn--github"
          onClick={(e) => e.stopPropagation()}>
          <Github size={16} aria-hidden="true" /> GitHub
        </a>
      )}
      {project.demo && (
        <a href={project.demo} target="_blank" rel="noreferrer" className="orbit-btn orbit-btn--demo"
          onClick={(e) => e.stopPropagation()}>
          <ExternalLink size={16} aria-hidden="true" /> {project.demoLabel || 'Live Demo'}
        </a>
      )}
      {project.demoSoon && (
        <span className="orbit-btn orbit-btn--soon" aria-disabled="true" title="Deployment in progress">
          <ExternalLink size={16} aria-hidden="true" /> Demo soon
        </span>
      )}
      {!project.github && !project.demo && (
        <span className="orbit-btn orbit-btn--soon" aria-disabled="true">
          <Lock size={15} aria-hidden="true" /> Repository not public
        </span>
      )}
    </div>
  );
}

/* One album card positioned on the circle by real circular transforms. */
function OrbitCard({ project, offset, radius, expanded, dimmed, reduceMotion, onActivate }) {
  const angle = offset * STEP_DEG;
  const rad = (angle * Math.PI) / 180;
  const x = Math.sin(rad) * radius;
  const z = (Math.cos(rad) - 1) * radius;
  const abs = Math.abs(offset);
  const visible = abs <= 3.4;
  const centered = abs < 0.5;
  return (
    <motion.button
      type="button"
      className={`orbit-card${centered ? ' is-centered' : ''}`}
      style={{
        '--orbit-accent': project.color,
        transform: `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, 0, ${z.toFixed(1)}px) rotateY(${angle.toFixed(2)}deg)`,
        zIndex: 100 - Math.round(abs * 10),
        opacity: expanded || !visible ? 0 : dimmed ? 0.25 : Math.max(0.18, 1 - abs * 0.26),
        filter: `brightness(${(1 - Math.min(abs, 3) * 0.16).toFixed(2)})${dimmed && !reduceMotion ? ' blur(3px)' : ''}`,
        pointerEvents: visible && !expanded ? 'auto' : 'none',
        visibility: visible ? 'visible' : 'hidden',
      }}
      onClick={() => onActivate(project, offset)}
      aria-label={centered ? `Expand ${project.title}` : `Bring ${project.title} to center`}
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      data-project-id={project.id}
    >
      <motion.span className="orbit-card-art" layoutId={reduceMotion ? undefined : `orbit-art-${project.id}`}>
        <ProjectArtwork project={project} />
      </motion.span>
      <span className="orbit-card-meta">
        <motion.span className="orbit-card-title" layoutId={reduceMotion ? undefined : `orbit-title-${project.id}`}>
          {project.title}
        </motion.span>
        <span className="orbit-card-sub">{project.category} · {project.tech.slice(0, 2).join(' · ')}</span>
        <span className="orbit-card-foot">
          <span className={`orbit-status orbit-status--${STATUS_CLASS[project.status]}`}>{project.status}</span>
          {project.github && <Github size={13} aria-hidden="true" className="orbit-card-avail" />}
          {project.demo && <ExternalLink size={13} aria-hidden="true" className="orbit-card-avail" />}
          {centered && <span className="orbit-card-open"><Maximize2 size={12} aria-hidden="true" /> Open</span>}
        </span>
      </span>
      <span className="orbit-card-reflection" aria-hidden="true" />
    </motion.button>
  );
}

/* Expanded showcase: grows in-place inside the section, sharing artwork and
   title elements with the card it came from. Not a modal or new page. */
function ExpandedProject({ project, reduceMotion, onClose }) {
  const closeRef = useRef(null);
  useEffect(() => { closeRef.current?.focus(); }, []);
  return (
    <motion.article
      className="orbit-expanded"
      style={{ '--orbit-accent': project.color }}
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.86, y: 24 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.88, y: 18 }}
      transition={reduceMotion ? { duration: 0.12 } : { type: 'spring', stiffness: 210, damping: 26 }}
      aria-label={`${project.title} details`}
    >
      <button ref={closeRef} type="button" className="orbit-close" onClick={onClose}
        aria-label={`Close ${project.title} and return to carousel`}>
        <X size={18} aria-hidden="true" />
      </button>
      <motion.div className="orbit-expanded-art" layoutId={reduceMotion ? undefined : `orbit-art-${project.id}`}>
        <ProjectArtwork project={project} large />
      </motion.div>
      <div className="orbit-expanded-body">
        <div className="orbit-expanded-head">
          <motion.h3 layoutId={reduceMotion ? undefined : `orbit-title-${project.id}`}>{project.title}</motion.h3>
          <span className={`orbit-status orbit-status--${STATUS_CLASS[project.status]}`}>{project.status}</span>
          {project.badge && <span className="orbit-badge">{project.badge}</span>}
        </div>
        <p className="orbit-expanded-sub">{project.subtitle}</p>
        <p className="orbit-expanded-desc">{project.description}</p>
        {project.architecture && (
          <>
            <p className="orbit-panel-label">{project.flowLabel || 'Architecture'}</p>
            <div className="orbit-flow">
              {project.architecture.map(({ icon: StepIcon, label }, i) => (
                <span key={label} className="orbit-flow-wrap">
                  <span className="orbit-flow-step"><StepIcon size={13} aria-hidden="true" />{label}</span>
                  {project.isPipeline && i < project.architecture.length - 1 && <ArrowRight size={12} aria-hidden="true" />}
                </span>
              ))}
            </div>
          </>
        )}
        {project.details && (
          <>
            <p className="orbit-panel-label">Features &amp; technical highlights</p>
            <ul className="orbit-highlights">
              {project.details.map((d) => (
                <li key={d}><ArrowRight size={11} aria-hidden="true" />{d}</li>
              ))}
            </ul>
          </>
        )}
        <p className="orbit-panel-label">Technology</p>
        <div className="orbit-chips">
          {project.tech.map((t) => <span key={t} className="orbit-chip">{t}</span>)}
        </div>
        <ProjectLinks project={project} big />
        {!project.github && !project.demo && (
          <p className="orbit-note">Repository not public — happy to walk through it on request.</p>
        )}
      </div>
    </motion.article>
  );
}

export default function Projects() {
  const reduceMotion = useReducedMotion();
  const stageRef = useRef(null);
  const pos = useMotionValue(0);            // continuous position, in project units
  const [renderPos, setRenderPos] = useState(0);
  const [expandedId, setExpandedId] = useState(null);
  const [stageW, setStageW] = useState(960);
  const animRef = useRef(null);
  const dragRef = useRef(null);
  const suppressClick = useRef(false);
  const expandTimer = useRef(null);
  const wheelTimer = useRef(null);

  useMotionValueEvent(pos, 'change', (v) => setRenderPos(v));

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => setStageW(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => () => {
    animRef.current?.stop();
    clearTimeout(expandTimer.current);
    clearTimeout(wheelTimer.current);
  }, []);

  const cardW = Math.max(196, Math.min(296, stageW * 0.30));
  const radius = cardW * 1.62;
  const pxPerCard = cardW * 0.82;
  const selectedIndex = indexAt(renderPos);
  const selected = projects[selectedIndex];
  const expanded = expandedId ? projects.find((p) => p.id === expandedId) : null;

  const springTo = useCallback((target, velocity = 0) => {
    animRef.current?.stop();
    if (reduceMotion) { pos.set(target); return; }
    animRef.current = animate(pos, target, {
      type: 'spring', stiffness: 130, damping: 24, mass: 0.9,
      velocity, restDelta: 0.001, restSpeed: 0.01,
    });
  }, [pos, reduceMotion]);

  const step = useCallback((dir) => {
    setExpandedId(null);
    springTo(Math.round(pos.get()) + dir);
  }, [pos, springTo]);

  const goToIndex = useCallback((i) => {
    const target = pos.get() + wrapOffset(i - pos.get());
    springTo(Math.round(target));
    return target;
  }, [pos, springTo]);

  const activate = useCallback((project, offset) => {
    if (suppressClick.current) return;
    const i = projects.findIndex((p) => p.id === project.id);
    if (Math.abs(offset) >= 0.5) {
      goToIndex(i);
      clearTimeout(expandTimer.current);
      expandTimer.current = setTimeout(() => setExpandedId(project.id), reduceMotion ? 0 : 420);
    } else {
      setExpandedId(project.id);
    }
  }, [goToIndex, reduceMotion]);

  /* Drag with inertia: pointer velocity carries into a spring snap. */
  const onPointerDown = (e) => {
    if (expandedId || e.button > 0) return;
    animRef.current?.stop();
    clearTimeout(expandTimer.current);
    dragRef.current = {
      id: e.pointerId, startX: e.clientX, startPos: pos.get(),
      lastX: e.clientX, lastT: performance.now(), velocity: 0, moved: 0,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e) => {
    const d = dragRef.current;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.startX;
    d.moved = Math.max(d.moved, Math.abs(dx));
    const now = performance.now();
    const dt = Math.max(1, now - d.lastT);
    const instV = (-(e.clientX - d.lastX) / pxPerCard) / (dt / 1000); // cards/sec
    d.velocity = d.velocity * 0.7 + instV * 0.3;
    d.lastX = e.clientX; d.lastT = now;
    pos.set(d.startPos - dx / pxPerCard);
  };
  const endDrag = (e) => {
    const d = dragRef.current;
    if (!d || e.pointerId !== d.id) return;
    dragRef.current = null;
    if (d.moved > 7) {
      suppressClick.current = true;
      setTimeout(() => { suppressClick.current = false; }, 60);
    }
    if (reduceMotion) { pos.set(Math.round(pos.get())); return; }
    const projected = pos.get() + d.velocity * 0.16; // momentum carry
    springTo(Math.round(projected), d.velocity);
  };

  /* Trackpad horizontal gesture; vertical page scroll is never hijacked. */
  const onWheel = (e) => {
    if (expandedId) return;
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    animRef.current?.stop();
    pos.set(pos.get() + e.deltaX / (pxPerCard * 1.6));
    clearTimeout(wheelTimer.current);
    wheelTimer.current = setTimeout(() => springTo(Math.round(pos.get())), 130);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape' && expandedId) { setExpandedId(null); return; }
    if (expandedId) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (e.key === 'Enter' && e.target === stageRef.current) {
      e.preventDefault(); setExpandedId(selected.id);
    }
  };

  return (
    <section id="projects" className="relative py-12 grid-bg pl-6 sm:pl-10 md:pl-24">
      <div className="absolute inset-0 pointer-events-none" style={{
        background: 'radial-gradient(ellipse 50% 50% at 90% 20%, rgba(191,0,255,0.05) 0%, transparent 60%)',
      }} />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 md:px-12">
        <div className="mb-4">
          <p className="text-xs font-mono text-cyan-400/60 tracking-[0.3em] uppercase mb-2">03 / Projects</p>
          <h2 className="orbit-heading"><span className="orbit-heading-bar" aria-hidden="true" />CHIKU Project Orbit</h2>
          <p className="orbit-heading-sub" aria-live="polite">
            <span className="orbit-chiku-tag">CHIKU</span> {expanded ? expanded.chiku : 'Spin the orbit, tap a project — I’ll open it up.'}
          </p>
        </div>

        <div
          ref={stageRef}
          className={`orbit-stage${expanded ? ' is-expanded' : ''}`}
          role="region"
          aria-roledescription="carousel"
          aria-label="Projects carousel. Drag, swipe, or use arrow keys. Press Enter to expand the centered project."
          tabIndex={0}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onWheel={onWheel}
          style={{ '--orbit-accent': (expanded || selected).color, '--orbit-card-w': `${cardW}px` }}
        >
          <div className="orbit-floor" aria-hidden="true" />
          <div className="orbit-ring" aria-hidden="true" />
          {projects.map((p, i) => (
            <OrbitCard
              key={p.id}
              project={p}
              offset={wrapOffset(i - renderPos)}
              radius={radius}
              expanded={expandedId === p.id}
              dimmed={Boolean(expanded)}
              reduceMotion={reduceMotion}
              onActivate={activate}
            />
          ))}

          <AnimatePresence>
            {expanded && (
              <ExpandedProject
                key={expanded.id}
                project={expanded}
                reduceMotion={reduceMotion}
                onClose={() => setExpandedId(null)}
              />
            )}
          </AnimatePresence>

          {!expanded && (
            <>
              <button type="button" className="orbit-arrow orbit-arrow--prev" onClick={() => step(-1)}
                aria-label="Previous project" onPointerDown={(e) => e.stopPropagation()}>
                <ChevronLeft size={22} aria-hidden="true" />
              </button>
              <button type="button" className="orbit-arrow orbit-arrow--next" onClick={() => step(1)}
                aria-label="Next project" onPointerDown={(e) => e.stopPropagation()}>
                <ChevronRight size={22} aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        <div className="orbit-controls">
          <span className="orbit-counter" aria-live="polite">
            {String(selectedIndex + 1).padStart(2, '0')} / {String(COUNT).padStart(2, '0')} · {(expanded || selected).title}
          </span>
          <div className="orbit-dots" role="tablist" aria-label="Choose project">
            {projects.map((p, i) => (
              <button key={p.id} type="button" role="tab" aria-selected={i === selectedIndex}
                aria-label={p.title} title={p.title}
                className={`orbit-dot${i === selectedIndex ? ' is-active' : ''}`}
                style={{ '--orbit-accent': p.color }}
                onClick={() => { setExpandedId(null); goToIndex(i); }} />
            ))}
          </div>
          <span className="orbit-hint">Drag · Swipe · Arrow keys</span>
        </div>

        <div className="orbit-next">
          <a href="#opensource">Next section <ArrowDown size={16} aria-hidden="true" /></a>
        </div>
      </div>
    </section>
  );
}
