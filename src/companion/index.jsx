import { Component, lazy, Suspense, useEffect, useState } from 'react';

const Companion = lazy(() => import('./Companion'));

// A failure in the companion must never take the portfolio down with it.
class Guard extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail?.(); }
  render() { return this.state.failed ? null : this.props.children; }
}

/**
 * Props: activeSection, musicController (optional), dancing, apiUrl (default /api),
 * intro (true while the entrance is on), onRobot(handle | null, failed), onReplay,
 * booking (null, or answers to prefill: opens the booking page), onBook(answers), onBooked().
 * Loads after the page is interactive, so it does not compete with first paint.
 */
export default function PortfolioCompanion(props) {
  const [ready, setReady] = useState(false); // hero paints first; CHIKU (incl. intro) loads on idle
  useEffect(() => { if (props.booking) setReady(true); }, [props.booking]);
  useEffect(() => {
    if (ready) return undefined;
    let idleId, timer;
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => {
      if (window.requestIdleCallback) idleId = window.requestIdleCallback(() => setReady(true), { timeout: 1800 });
      else timer = setTimeout(() => setReady(true), 900);
    }));
    return () => { cancelAnimationFrame(raf); if (idleId) window.cancelIdleCallback(idleId); clearTimeout(timer); };
  }, [ready]);
  return ready ? <Guard onFail={() => props.onRobot?.(null, true)}><Suspense fallback={null}><Companion {...props} /></Suspense></Guard> : null;
}
