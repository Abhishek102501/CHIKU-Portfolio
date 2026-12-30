import { useCallback, useRef, useState } from 'react';
import { MotionConfig, motion } from 'framer-motion';
import { MessageCircle, MessageCircleOff } from 'lucide-react';
import { FEATURED, byId, rows } from '../../data/projects';
import { chikuSay, commentaryOn, setCommentary } from '../../companion/say';
import FeaturedProject from './FeaturedProject';
import ProjectModal from './ProjectModal';
import ProjectRow from './ProjectRow';
import './projects.css';

const rise = { hidden: { opacity: 0, y: 26 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] } } };

export default function ProjectsSection() {
  const [featured, setFeatured] = useState(FEATURED[0]);
  const [openId, setOpenId] = useState(null);
  const [talk, setTalk] = useState(commentaryOn);

  const select = (id) => { setFeatured(id); chikuSay(byId[id].chiku); };
  const opener = useRef(null); // gets focus back when the details close
  const open = useCallback((id) => { opener.current = document.activeElement; setOpenId(id); }, []);
  const close = useCallback(() => setOpenId(null), []);
  const toggleTalk = () => { setCommentary(!talk); setTalk(!talk); };

  return (
    <MotionConfig reducedMotion="user">
      <section id="projects" className="pj" aria-labelledby="pj-title">
        <motion.header className="pj-head" initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }} transition={{ staggerChildren: 0.12 }}>
          <motion.p variants={rise} className="pj-label">My digital universe</motion.p>
          <h2 id="pj-title">
            <motion.span variants={rise}>Things I’ve Built. </motion.span>
            <motion.span variants={rise}>Problems I’ve Solved.</motion.span>
          </h2>
          <motion.div variants={rise} className="pj-head-foot">
            <p>Explore my collection of applications, developer tools and experiments.</p>
            <button type="button" className="pj-talk" aria-pressed={talk} onClick={toggleTalk}>
              {talk ? <MessageCircle size={15} aria-hidden="true" /> : <MessageCircleOff size={15} aria-hidden="true" />} CHIKU comments {talk ? 'on' : 'off'}
            </button>
          </motion.div>
        </motion.header>
        <FeaturedProject project={byId[featured]} onSelect={select} onOpen={open} />
        {rows.map((row) => <ProjectRow key={row.id} row={row} onOpen={open} />)}
      </section>
      <ProjectModal project={openId ? byId[openId] : null} commentary={talk} opener={opener} onClose={close} />
    </MotionConfig>
  );
}
