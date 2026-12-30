import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ParticleBackground from './components/ParticleBackground';
import ScrollProgress from './components/ScrollProgress';
import Sidebar from './components/Sidebar';
import Hero from './components/Hero';
import PortfolioCompanion from './companion';

// Below-the-fold sections load as separate chunks after the hero paints,
// so first load only pays for what is on screen.
const About = lazy(() => import('./components/About'));
const Experience = lazy(() => import('./components/Experience'));
const Projects = lazy(() => import('./components/projects/ProjectsSection'));
const OpenSource = lazy(() => import('./components/OpenSource'));
const Skills = lazy(() => import('./components/Skills'));
const Education = lazy(() => import('./components/Education'));
const Contact = lazy(() => import('./components/Contact'));
const Footer = lazy(() => import('./components/Footer'));
import ChikuIntro from './components/chiku/ChikuIntro';
import { introSeen, markIntroSeen } from './components/chiku/introSession';
import BeatGrid from './components/music/BeatGrid';
import MusicPlayer from './components/music/MusicPlayer';
import { MusicController } from './components/music/musicController';
import { INITIAL_VOLUME, playlist } from './components/music/playlist';

const SECTIONS = ['hero','about','experience','projects','opensource','skills','education','contact'];

export default function App() {
  const [activeSection, setActiveSection] = useState('hero');
  const [loaded] = useState(true); // no artificial loader delay: paint as soon as React mounts
  const [music] = useState(() => new MusicController(playlist, INITIAL_VOLUME));
  const [dancing, setDancing] = useState(true);

  // CHIKU's entrance: 'playing' covers the page, 'revealing' lets it through, 'off' is the normal portfolio
  const [intro, setIntro] = useState(() => (introSeen() ? 'off' : 'playing'));
  const [robot, setRobot] = useState({ handle: null, failed: false });
  const onRobot = useCallback((handle, failed = false) => setRobot({ handle, failed }), []);
  const reveal = useCallback(() => setIntro((s) => (s === 'playing' ? 'revealing' : s)), []);
  const endIntro = useCallback((skipped) => {
    markIntroSeen(); setIntro('off');
    robot.handle?.setStage(null);
    robot.handle?.controller.setBase('idle');
    if (skipped) robot.handle?.controller.play('greeting');
  }, [robot]);
  const [booking, setBooking] = useState(null); // null, or answers to prefill while the booking page is open
  const covered = intro === 'playing', blocked = covered || !!booking;

  useEffect(() => {
    document.documentElement.style.overflow = blocked ? 'hidden' : '';
    return () => { document.documentElement.style.overflow = ''; };
  }, [blocked]);

  useEffect(() => {
    const observers = [], seen = new Set();
    const watch = () => SECTIONS.forEach((id) => {
      if (seen.has(id)) return;
      const el = document.getElementById(id);
      if (!el) return;
      seen.add(id);
      const obs = new IntersectionObserver(
        ([entry]) => { if (entry.isIntersecting) setActiveSection(id); },
        { rootMargin: '-45% 0px -45% 0px' } // whichever section crosses mid-screen, however tall it is
      );
      obs.observe(el);
      observers.push(obs);
    });
    watch();
    const retry = setInterval(() => { watch(); if (seen.size === SECTIONS.length) clearInterval(retry); }, 500);
    const stop = setTimeout(() => clearInterval(retry), 15000);
    return () => { clearInterval(retry); clearTimeout(stop); observers.forEach((o) => o.disconnect()); };
  }, [loaded]);

  return (
    <>
      <ParticleBackground />
      <ScrollProgress />

      <AnimatePresence>
        {!loaded && intro === 'off' && (
          <motion.div
            key="loader"
            exit={{ opacity: 0, scale: 1.05 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="fixed inset-0 z-[9999] flex flex-col items-center justify-center"
            style={{ background: '#020408' }}
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
              className="w-12 h-12 rounded-full border-t-2 border-r-2 mb-6"
              style={{ borderColor: '#00f5ff', boxShadow: '0 0 20px #00f5ff' }}
            />
            <p style={{ fontFamily:'Orbitron,monospace', color:'#00f5ff', opacity:.7, fontSize:'11px', letterSpacing:'.4em' }}>
              INITIALIZING...
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: loaded && !covered ? 1 : 0 }}
        inert={blocked ? '' : undefined}
        transition={{ duration: 0.8 }}
        className="relative min-h-screen"
        style={{ background: '#020408' }}
      >
        <BeatGrid controller={music} />
        <Sidebar active={activeSection} />
        <motion.main className="relative z-10" initial={false} animate={{ y: covered ? 70 : 0 }} transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}>
          <Hero onBook={() => setBooking({})} />
          <Suspense fallback={<div aria-hidden="true" style={{ minHeight: '100vh' }} />}>
            <About />
            <Experience />
            <Projects />
            <OpenSource />
            <Skills />
            <Education />
            <Contact />
            <Footer />
          </Suspense>
        </motion.main>
      </motion.div>

      {intro !== 'off' && <ChikuIntro robot={robot.handle} robotFailed={robot.failed} onReveal={reveal} onDone={endIntro} />}
      <div inert={blocked ? '' : undefined}>{loaded && <MusicPlayer controller={music} dancing={dancing} onDancing={setDancing} invite={activeSection === 'hero'} />}</div>
      {(loaded || intro !== 'off') && <PortfolioCompanion activeSection={activeSection} musicController={music} dancing={dancing} intro={intro !== 'off'} booking={booking} onBook={setBooking} onBooked={() => setBooking(null)} onRobot={onRobot} onReplay={() => { music.pause(); setIntro('playing'); }} />}
    </>
  );
}
