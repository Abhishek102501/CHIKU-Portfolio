import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { byId } from '../../data/projects';
import ProjectCard from './ProjectCard';

function ProjectRow({ row, onOpen }) {
  const track = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: true });
  const single = row.items.length === 1;

  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const start = el.scrollLeft < 4, end = el.scrollLeft + el.clientWidth > el.scrollWidth - 4;
    setEdge((e) => (e.start === start && e.end === end ? e : { start, end }));
  }, []);
  useEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track.current);
    return () => ro.disconnect();
  }, [measure]);

  const page = (dir) => track.current.scrollBy({ left: dir * track.current.clientWidth * 0.8 });
  // Left and right arrows move between the cards of the focused row
  const onKeyDown = (e) => {
    const dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!dir || !e.target.matches('[data-card]')) return;
    const cards = [...track.current.querySelectorAll('[data-card]')];
    const next = cards[cards.indexOf(e.target) + dir];
    if (!next) return;
    e.preventDefault();
    next.focus({ preventScroll: true });
    next.closest('li').scrollIntoView({ block: 'nearest', inline: 'center' });
  };

  return (
    <motion.section className="pj-row" aria-labelledby={`pj-row-${row.id}`}
      initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '0px 0px -60px' }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
      <div className="pj-row-head">
        <div>
          <h3 id={`pj-row-${row.id}`}>{row.title}</h3>
          <p>{row.subtitle}</p>
        </div>
        {!(edge.start && edge.end) && (
          <div className="pj-row-arrows">
            <button type="button" onClick={() => page(-1)} disabled={edge.start} aria-label={`Scroll ${row.title} left`}><ChevronLeft size={20} aria-hidden="true" /></button>
            <button type="button" onClick={() => page(1)} disabled={edge.end} aria-label={`Scroll ${row.title} right`}><ChevronRight size={20} aria-hidden="true" /></button>
          </div>
        )}
      </div>
      <ul ref={track} className={`pj-track${single ? ' pj-track--single' : ''}`} onScroll={measure} onKeyDown={onKeyDown}>
        {row.items.map((id) => <li key={id}><ProjectCard project={byId[id]} onOpen={onOpen} wide={single} /></li>)}
      </ul>
    </motion.section>
  );
}
export default memo(ProjectRow);
