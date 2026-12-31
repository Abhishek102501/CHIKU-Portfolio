import { useState } from 'react';
import { MotionConfig, motion } from 'framer-motion';
import { MessageCircle, MessageCircleOff } from 'lucide-react';
import { commentaryOn, setCommentary } from '../../companion/say';
import ProjectVault from './ProjectVault';
import './projects.css';

const rise = { hidden: { opacity: 0, y: 26 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] } } };

export default function ProjectsSection() {
  const [talk, setTalk] = useState(commentaryOn);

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
            <p>Explore my collection of applications, developer tools and experiments. Spin the orbit, then pick one.</p>
            <button type="button" className="pj-talk" aria-pressed={talk} onClick={toggleTalk}>
              {talk ? <MessageCircle size={15} aria-hidden="true" /> : <MessageCircleOff size={15} aria-hidden="true" />} CHIKU comments {talk ? 'on' : 'off'}
            </button>
          </motion.div>
        </motion.header>
        <ProjectVault commentary={talk} />
      </section>
    </MotionConfig>
  );
}
