import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ParticleBackground from './components/ParticleBackground';
import ScrollProgress from './components/ScrollProgress';
import Sidebar from './components/Sidebar';
import Hero from './components/Hero';
import About from './components/About';
import Experience from './components/Experience';
import Projects from './components/Projects';
import OpenSource from './components/OpenSource';
import Skills from './components/Skills';
import Education from './components/Education';
import Contact from './components/Contact';
import Footer from './components/Footer';
import PortfolioCompanion from './companion';
import ChikuIntro from './components/chiku/ChikuIntro';
import { introSeen, markIntroSeen } from './components/chiku/introSession';
import BeatGrid from './components/music/BeatGrid';
import MusicPlayer from './components/music/MusicPlayer';
import { MusicController } from './components/music/musicController';
import { INITIAL_VOLUME, playlist } from './components/music/playlist';

const SECTIONS = ['hero','about','experience','projects','opensource','skills','education','contact'];

export default function App() {
  const [activeSection, setActiveSection] = useState('hero');
  const [loaded, setLoaded] = useState(false);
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
    const t = setTimeout(() => setLoaded(true), 300);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const observers = [];
    SECTIONS.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const obs = new IntersectionObserver(
        ([entry]) => { if (entry.isIntersecting) setActiveSection(id); },
        { threshold: 0.3 }
      );
      obs.observe(el);
      observers.push(obs);
    });
    return () => observers.forEach((o) => o.disconnect());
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
          <About />
          <Experience />
          <Projects />
          <OpenSource />
          <Skills />
          <Education />
          <Contact />
          <Footer />
        </motion.main>
      </motion.div>

      {intro !== 'off' && <ChikuIntro robot={robot.handle} robotFailed={robot.failed} onReveal={reveal} onDone={endIntro} />}
      <div inert={blocked ? '' : undefined}>{loaded && <MusicPlayer controller={music} dancing={dancing} onDancing={setDancing} invite={activeSection === 'hero'} />}</div>
      {(loaded || intro !== 'off') && <PortfolioCompanion activeSection={activeSection} musicController={music} dancing={dancing} intro={intro !== 'off'} booking={booking} onBook={setBooking} onBooked={() => setBooking(null)} onRobot={onRobot} onReplay={() => { music.pause(); setIntro('playing'); }} />}
    </>
  );
}
