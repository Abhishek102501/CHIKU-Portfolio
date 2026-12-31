import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ExternalLink, Github, X, Play, MonitorPlay } from 'lucide-react';
import { byId, STATUS } from '../../data/projects';
import { chikuSay } from '../../companion/say';
import './lab.css';

const ACCENT = { studix:'#8b5cf6', vantora:'#3b82f6', inquora:'#14b8a6', 'github-doctor':'#7c5cff', blockchain:'#d4a017', chiku:'#06b6d4' };
const LAB = ['studix','github-doctor','vantora','inquora','blockchain','chiku'];
const CATS = { studix:['web','ai'], 'github-doctor':['tools'], vantora:['web'], inquora:['ai','web'], blockchain:['web'], chiku:['web','ai'] };
const FILTERS = [['all','All Work'],['web','Web Applications'],['ai','AI Projects'],['tools','Developer Tools']];

function ProjectScreen({ p, active, interactive }) {
  const vid = useRef(null); const [loaded, setLoaded] = useState(false); const [slow, setSlow] = useState(false);
  const reduce = useReducedMotion();
  useEffect(() => { const v = vid.current; if (!v) return;
    if (active && !reduce && !interactive) v.play().catch(()=>{}); else { v.pause(); } }, [active, reduce, interactive]);
  useEffect(() => { if (!interactive) return; setLoaded(false); setSlow(false);
    const t = setTimeout(()=>setSlow(true), 9000); return ()=>clearTimeout(t); }, [interactive, p.id]);
  const shot = p.screenshots?.[0];
  return (<div className="lab-screen">
    {interactive && p.liveUrl ? (<>
      {!loaded && <div className="lab-loading" role="status">Loading live preview…</div>}
      <iframe title={`${p.title} live preview`} src={p.liveUrl} loading="lazy" decoding="async"
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
        onLoad={()=>setLoaded(true)} />
      {slow && !loaded && <div className="lab-blocked">This site may block embedding. <a href={p.liveUrl} target="_blank" rel="noreferrer">Open Live Website</a></div>}
    </>) : (<>
      {shot && <img src={shot.small} srcSet={`${shot.small} 640w, ${shot.src} 1280w`} alt={shot.alt} loading="lazy" decoding="async" />}
      <video ref={vid} src={p.video} muted loop playsInline preload="none" aria-hidden="true"
        poster={shot?.small} className={active?'on':''} />
      {!shot && <span className="lab-identity">{p.title}</span>}
    </>)}
    <span className="lab-glare" aria-hidden="true" />
  </div>);
}

function Laptop({ p, active, interactive }) {
  return (<div className="lab-laptop" style={{'--accent':ACCENT[p.id]}}>
    <div className="lab-lid"><span className="lab-camera" aria-hidden="true" />
      <ProjectScreen p={p} active={active} interactive={interactive} /></div>
    <div className="lab-base" aria-hidden="true"><span className="lab-keys" /><span className="lab-trackpad" /></div>
    <span className="lab-shadow" aria-hidden="true" />
  </div>);
}

function Card({ p, i, featured, onExplore, dim }) {
  const [hover, setHover] = useState(false); const [tilt, setTilt] = useState({x:0,y:0});
  const reduce = useReducedMotion(); const ref = useRef(null); const [seen, setSeen] = useState(false);
  useEffect(()=>{ const el=ref.current; if(!el) return;
    const io=new IntersectionObserver(([e])=>setSeen(e.isIntersecting),{threshold:.15});
    io.observe(el); return ()=>io.disconnect(); },[]);
  const move = (e)=>{ if(reduce) return; const r=e.currentTarget.getBoundingClientRect();
    setTilt({ x: ((e.clientY-r.top)/r.height-.5)*-7, y: ((e.clientX-r.left)/r.width-.5)*7 }); };
  return (<motion.article ref={ref} layout className={`lab-card${featured?' featured':''}${dim?' dim':''}`}
    style={{'--accent':ACCENT[p.id]}}
    initial={{opacity:0,y:44}} whileInView={{opacity:1,y:0}} viewport={{once:true,margin:'-40px'}}
    transition={{duration:.7,delay:(i%2)*.12,ease:[.16,1,.3,1]}}
    onMouseEnter={()=>setHover(true)} onMouseLeave={()=>{setHover(false);setTilt({x:0,y:0});}}
    onFocus={()=>setHover(true)} onBlur={()=>setHover(false)} onMouseMove={move}>
    <div className="lab-stage" style={{transform:`perspective(1100px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) translateY(${hover?-6:0}px)`}}>
      <Laptop p={p} active={hover&&seen} />
    </div>
    <div className="lab-meta">
      <p className="lab-index">{String(i+1).padStart(2,'0')} · {p.kind} · {STATUS[p.status]}</p>
      <h3>{p.title}</h3><p className="lab-desc">{p.description}</p>
      <ul className="lab-tech">{p.technologies.slice(0,6).map(t=><li key={t}>{t}</li>)}</ul>
      <div className="lab-actions">
        <button type="button" onClick={(e)=>onExplore(p,e.currentTarget)}><MonitorPlay size={16}/> Explore Project</button>
        {p.githubUrl && <a href={p.githubUrl} target="_blank" rel="noreferrer" aria-label={`${p.title} on GitHub`}><Github size={16}/> GitHub</a>}
        {p.liveUrl && <a href={p.liveUrl} target="_blank" rel="noreferrer"><ExternalLink size={16}/> Live Website</a>}
      </div>
    </div>
  </motion.article>);
}

export default function ProjectLab({ commentary }) {
  const [filter, setFilter] = useState('all'); const [open, setOpen] = useState(null);
  const [hoverId, setHoverId] = useState(null); const lastFocus = useRef(null);
  const list = LAB.map(id=>byId[id]).filter(p=>filter==='all'||CATS[p.id].includes(filter));
  const explore = (p, el)=>{ lastFocus.current=el; setOpen(p); if(commentary) chikuSay(p.chiku); };
  const close = ()=>{ setOpen(null); requestAnimationFrame(()=>lastFocus.current?.focus()); };
  useEffect(()=>{ const h=(e)=>{ if(e.key==='Escape'&&open) close(); };
    window.addEventListener('keydown',h); return ()=>window.removeEventListener('keydown',h); },[open]);
  return (<div className="lab">
    <div className="lab-filters" role="tablist" aria-label="Filter projects">
      {FILTERS.map(([id,label])=><button key={id} role="tab" aria-selected={filter===id}
        className={filter===id?'on':''} onClick={()=>setFilter(id)}>{label}</button>)}
    </div>
    <div className="lab-grid" onMouseLeave={()=>setHoverId(null)}>
      {list.map((p,i)=><div key={p.id} onMouseEnter={()=>setHoverId(p.id)}>
        <Card p={p} i={i} featured={i===0&&filter==='all'} onExplore={explore} dim={hoverId&&hoverId!==p.id} /></div>)}
    </div>
    <AnimatePresence>{open && (
      <motion.div className="lab-overlay" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
        role="dialog" aria-modal="true" aria-label={`${open.title} interactive preview`} onClick={close}>
        <motion.div className="lab-expanded" style={{'--accent':ACCENT[open.id]}}
          initial={{scale:.82,y:40}} animate={{scale:1,y:0}} exit={{scale:.85,y:30}}
          transition={{type:'spring',stiffness:180,damping:24}} onClick={e=>e.stopPropagation()}>
          <button type="button" className="lab-close" onClick={close} aria-label="Close preview" autoFocus><X size={20}/></button>
          <Laptop p={open} active interactive />
          <div className="lab-expanded-meta"><h3>{open.title}</h3><p>{open.description}</p>
            <ul className="lab-tech">{open.technologies.map(t=><li key={t}>{t}</li>)}</ul>
            <div className="lab-actions">
              {open.liveUrl && <a href={open.liveUrl} target="_blank" rel="noreferrer"><ExternalLink size={16}/> Open Live Website</a>}
              {open.githubUrl && <a href={open.githubUrl} target="_blank" rel="noreferrer"><Github size={16}/> GitHub</a>}
              {!open.liveUrl && <span className="lab-note">No live deployment — recorded preview above, source on GitHub.</span>}
            </div></div>
        </motion.div>
      </motion.div>)}
    </AnimatePresence>
  </div>);
}
