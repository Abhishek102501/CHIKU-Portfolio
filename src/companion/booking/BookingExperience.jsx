import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, FlaskConical, X } from 'lucide-react';
import { profile } from '../knowledge';
import { bookingRequest, newRequestId } from './bookingApi';
import { DatePicker, TimePicker } from './DateTimePicker';
import { checkField, dateIn, formatDate, formatTime } from './rules';
import { useStage } from './useStage';
import './booking.css';

const STEPS = ['name', 'email', 'company', 'purpose', 'date', 'time'];
const SAY = {
  welcome: "Hey! I'm CHIKU. Want to connect?", name: 'What should I call you?', email: 'Where can I send your confirmation?', company: 'Which company are you representing?',
  purpose: "What's on your mind?", date: "Let's find a perfect date.", time: 'Pick a time that works for you.', review: 'Does this look right?', processing: 'Working my magic...',
  success: 'Boom! Your meeting is booked.', error: "Oops! Something went wrong. Let's try again.", cancelled: "All cancelled. Maybe another time?", unavailable: "I can't book meetings just yet.",
};
const FIELD = {
  name: { label: 'Full name', autoComplete: 'name', maxLength: 80 }, email: { label: 'Email address', type: 'email', inputMode: 'email', autoComplete: 'email', maxLength: 254, placeholder: 'name@example.com' },
  company: { label: 'Company name', autoComplete: 'organization', maxLength: 100, optional: true }, purpose: { label: 'Meeting purpose', maxLength: 300, placeholder: 'A role, a project, an idea' },
};
const PROBLEM = {
  slot_taken: 'Someone just took that time. Pick another one.', already_booked: 'There is already an upcoming meeting for this email. Cancel that one first, or write to Abhishek.',
  fully_booked: "Abhishek's calendar is full at the moment. An email is the best way to reach him.", rate_limited: 'Too many tries in a short time. Give it a few minutes.', cancelled: 'That booking was cancelled. Start a new one.',
  offline: "I couldn't reach the booking service, so I don't know if that went through. Trying again is safe: it can't book you twice.",
};
const GENERIC = 'Nothing was booked. You can try again, or write to Abhishek instead.';

function Say({ text }) {
  const calm = useReducedMotion(), [ready, setReady] = useState(calm);
  useEffect(() => { if (calm) return undefined; const t = setTimeout(() => setReady(true), 480); return () => clearTimeout(t); }, [calm]);
  return (
    <div className="bk-say">
      {ready ? <h2>{text.split(' ').map((w, i) => <span key={i} style={{ animationDelay: `${i * 0.05}s` }}>{w}{' '}</span>)}</h2> : <><h2 className="sr-only">{text}</h2><div className="bk-dots" aria-hidden="true"><i /><i /><i /></div></>}
    </div>
  );
}

const Rows = ({ rows }) => (
  <dl className="grid grid-cols-[auto,1fr] gap-x-5 gap-y-2 text-[15px]">
    {rows.filter(Boolean).map(([k, v]) => <div key={k} className="contents"><dt className="text-[#A0A0A0]">{k}</dt><dd className="min-w-0 break-words">{v}</dd></div>)}
  </dl>
);
const Link = ({ href, children }) => <a href={href} target="_blank" rel="noreferrer" className="text-[#FFB347] underline underline-offset-2 break-all">{children}</a>;

/**
 * The full-page booking conversation. `robot` is the companion's handle or null; `act(state, base)` plays a
 * robot state. `hints` prefill answers. `onClosing` starts CHIKU's walk home, `onClosed` fires when he is there.
 */
export default function BookingExperience({ robot, act, view, apiUrl, hints, onClosed }) {
  const [stage, setStage] = useState(hints.greeted ? 'name' : 'welcome'), [back, setBack] = useState(false), [closing, setClosing] = useState(false);
  const [form, setForm] = useState({ name: '', email: hints.email ?? '', company: '', purpose: hints.purpose ?? '', date: hints.date ?? '', start: null, website: '' });
  const [error, setError] = useState(''), [open, setOpen] = useState(null), [loadFailed, setLoadFailed] = useState(false), [problem, setProblem] = useState(null), [result, setResult] = useState(null), [working, setWorking] = useState(false);
  const body = useRef(null), requestId = useRef(newRequestId()), alive = useRef(true);
  const wide = view.w >= 900, step = STEPS.indexOf(stage);

  // CHIKU stands on the left on a wide screen and above the questions on a phone
  const target = useMemo(() => {
    if (closing) return null;
    const h = wide ? Math.min(view.h * 0.82, view.w * 0.46) : Math.min(Math.max(view.h * 0.29, 96), 260), w = h * 0.8;
    return wide ? { w, h, x: view.w * 0.27 - w / 2, y: (view.h - h) / 2 + view.h * 0.02 } : { w, h, x: (view.w - w) / 2, y: 8 };
  }, [closing, wide, view.w, view.h]);
  useStage(robot, target, () => { if (closing) onClosed(); });

  const load = useCallback(() => {
    setLoadFailed(false);
    return bookingRequest(apiUrl, 'availability').then((d) => { if (!alive.current) return; if (d.mode === 'unavailable' || !d.days) setStage('unavailable'); else setOpen(d); })
      .catch((e) => { if (!alive.current) return; if (e.missing) setStage('unavailable'); else setLoadFailed(true); });
  }, [apiUrl]);
  useEffect(() => { alive.current = true; load(); act(hints.greeted ? null : 'greeting', 'idle'); return () => { alive.current = false; }; }, [load]); // eslint-disable-line react-hooks/exhaustive-deps

  const close = useCallback(() => { if (closing) return; setClosing(true); act('goodbye', 'idle'); }, [closing, act]);
  useEffect(() => {
    const key = (e) => { if (e.key === 'Escape' && stage !== 'processing') close(); };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [close, stage]);
  useEffect(() => { // move focus with the conversation
    const t = setTimeout(() => (body.current?.querySelector('[data-focus]') ?? body.current)?.focus({ preventScroll: true }), 330);
    return () => clearTimeout(t);
  }, [stage]);

  const go = (next, backwards = false) => { setBack(backwards); setError(''); setStage(next); };
  const set = (patch) => { setForm((f) => ({ ...f, ...patch })); requestId.current = newRequestId(); }; // changed answers are a new request
  const next = () => go(STEPS[step + 1] ?? 'review');
  const submitField = (e) => {
    e.preventDefault();
    const bad = checkField(stage, form[stage]);
    if (bad) { setError(bad); act('confused'); return; }
    act(null, 'idle'); next();
  };

  const confirm = async () => {
    setProblem(null); go('processing'); act('thinking');
    try {
      const { date, ...answers } = form;
      const [r] = await Promise.all([bookingRequest(apiUrl, 'create', { body: { ...answers, requestId: requestId.current } }), new Promise((ok) => setTimeout(ok, 1100))]);
      if (!alive.current) return;
      setResult(r); go('success'); act('excited', 'idle');
    } catch (e) {
      if (!alive.current) return;
      act('confused', 'idle');
      if (e.code === 'invalid' && e.fields) { const f = STEPS.find((s) => e.fields[s]) ?? 'date'; go(f, true); setError(e.fields[f] ?? ''); return; }
      setProblem(e.code); go('error');
      if (e.code === 'slot_taken') load();
    }
  };
  const again = () => { if (problem === 'slot_taken') { set({ start: null }); go('date', true); } else if (problem === 'already_booked') go('email', true); else confirm(); };
  const resend = async () => { setWorking(true); try { setResult(await bookingRequest(apiUrl, 'create', { body: (({ date, ...a }) => ({ ...a, requestId: requestId.current }))(form) })); } catch { /* the notice stays */ } finally { setWorking(false); } };
  const cancelMeeting = async () => { setWorking(true); try { await bookingRequest(apiUrl, `cancel/${result.bookingId}`, { body: {}, token: result.token }); go('cancelled'); act('sad', 'idle'); } catch { setError("I couldn't cancel it. Try again, or write to Abhishek."); } finally { setWorking(false); } };

  const zone = open?.timeZone ?? 'Asia/Kolkata', slots = open?.days[form.date] ?? [];
  const when = form.start && [['Date', formatDate(form.start, zone)], ['Time', `${formatTime(form.start, zone)} to ${formatTime(form.start + (open?.duration ?? 30) * 6e4, zone)} IST`]];
  const mail = `mailto:${profile.email}?subject=${encodeURIComponent('Meeting request')}&body=${encodeURIComponent(`Hi Abhishek,\n\n${form.purpose ? `I'd like to talk about: ${form.purpose}` : "I'd like to set up a meeting."}\n${when ? `Preferred time: ${when[0][1]}, ${when[1][1]}\n` : ''}${form.name ? `\n${form.name}` : ''}`)}`;
  const Mail = ({ main }) => <a href={mail} className={main ? 'bk-primary' : 'bk-secondary'}>Write an email</a>;
  const waiting = loadFailed ? <div className="space-y-4"><p className="text-[#d8d2cc]">I couldn&apos;t load the calendar.</p><button type="button" data-focus className="bk-primary" onClick={load}>Load it again</button></div> : <div className="bk-work" role="status" aria-label="Loading the calendar"><i /></div>;

  const content = () => {
    if (stage === 'welcome') return <div className="flex flex-wrap gap-3"><button type="button" data-focus className="bk-primary" onClick={() => go('name')}>Book a meeting <ArrowRight size={17} /></button><button type="button" className="bk-secondary" onClick={close}>Not now</button></div>;
    if (FIELD[stage]) {
      const { label, optional, ...props } = FIELD[stage];
      return (
        <form onSubmit={submitField} noValidate className="space-y-4">
          <div>
            <label htmlFor="bk-field" className="block text-sm text-[#c9c3bd] mb-2">{label}{optional && ' (optional)'}</label>
            <input id="bk-field" data-focus className="bk-input" {...props} value={form[stage]} aria-invalid={!!error} aria-describedby={error ? 'bk-error' : undefined}
              onChange={(e) => { set({ [stage]: e.target.value }); setError(''); act(null, 'listening'); }} onBlur={() => act(null, 'idle')} />
            {error && <p id="bk-error" role="alert" className="text-sm text-[#ffad94] mt-2">{error}</p>}
          </div>
          {stage === 'name' && <input tabIndex={-1} aria-hidden="true" autoComplete="off" name="website" value={form.website} onChange={(e) => set({ website: e.target.value })} className="absolute w-px h-px opacity-0 -left-[9999px]" />}
          <button type="submit" className="bk-primary">{optional && !form[stage].trim() ? 'Skip' : 'Continue'} <ArrowRight size={17} /></button>
        </form>
      );
    }
    if (stage === 'date') return !open ? waiting : Object.keys(open.days).length ? <DatePicker days={open.days} value={form.date} onPick={(d) => { set({ date: d, start: null }); go('time'); }} /> : <div className="space-y-4"><p>There are no free times in the next few weeks.</p><Mail main /></div>;
    if (stage === 'time') return !open ? waiting : <><p className="text-[#FFB347] font-medium mb-4">{formatDate(slots[0] ?? Date.now(), zone)}</p><TimePicker slots={slots} zone={zone} value={form.start} onPick={(s) => { set({ start: s }); go('review'); }} /></>;
    if (stage === 'review') return (
      <div className="space-y-5">
        <Rows rows={[...when, ['About', form.purpose], ['Name', form.name], form.company.trim() && ['Company', form.company], ['Email', form.email]]} />
        <p className="text-sm text-[#c9c3bd]">{open?.mode === 'mock' ? 'This is a test. Nothing will be sent.' : 'Confirming books the time and emails you an invitation.'}</p>
        <div className="flex flex-wrap gap-3"><button type="button" data-focus className="bk-primary" onClick={confirm}>{open?.mode === 'mock' ? 'Confirm test booking' : 'Confirm meeting'}</button><button type="button" className="bk-secondary" onClick={() => go('name', true)}>Change something</button></div>
      </div>
    );
    if (stage === 'processing') return <div className="bk-work" role="status" aria-label="Booking your meeting"><i /></div>;
    if (stage === 'success') return (
      <div className="space-y-5">
        <div className="flex items-center gap-4">
          <svg viewBox="0 0 52 52" className="bk-tick shrink-0" fill="none" stroke="#ff7a00" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="26" cy="26" r="23" /><path d="M16 27l7 7 14-15" /></svg>
          <p className="bk-display text-xl sm:text-2xl font-bold">{result.test ? 'TEST BOOKING SAVED' : "YOU'RE ALL SET!"}</p>
        </div>
        <Rows rows={[['Booking ID', result.bookingId], ...when,
          ['Google Meet', result.meetLink ? <Link href={result.meetLink}>{result.meetLink.replace('https://', '')}</Link> : result.test ? 'Not created in a test' : 'In your calendar invitation'],
          result.document.url && ['Document', <Link key="d" href={result.document.url}>Open the confirmation</Link>],
          ['Email', result.test ? 'Not sent in a test' : result.email.status === 'done' ? `Sent to ${form.email}` : result.email.status === 'unknown' ? 'Probably sent. Check your inbox.' : 'Not sent yet']]} />
        {!result.test && result.email.status === 'failed' && <p className="text-sm text-[#ffcf9a]">Your meeting is booked, but the confirmation email didn&apos;t go out. <button type="button" className="underline underline-offset-2" disabled={working} onClick={resend}>Send it again</button></p>}
        {error && <p role="alert" className="text-sm text-[#ffad94]">{error}</p>}
        <div className="flex flex-wrap gap-3"><button type="button" data-focus className="bk-primary" onClick={close}>Close</button><button type="button" className="bk-secondary" disabled={working} onClick={cancelMeeting}>Cancel this meeting</button></div>
      </div>
    );
    if (stage === 'error') return <div className="space-y-5"><p role="alert" className="text-[#d8d2cc]">{PROBLEM[problem] ?? GENERIC}</p><div className="flex flex-wrap gap-3">{!['fully_booked', 'cancelled'].includes(problem) && <button type="button" data-focus className="bk-primary" onClick={again}>{problem === 'slot_taken' ? 'Pick another time' : problem === 'already_booked' ? 'Use another email' : 'Try again'}</button>}<Mail /></div></div>;
    if (stage === 'unavailable') return <div className="space-y-5"><p className="text-[#d8d2cc]">Send Abhishek an email with a couple of times that suit you, and he&apos;ll reply himself.</p><div className="flex flex-wrap gap-3"><Mail main /><button type="button" className="bk-secondary" onClick={close}>Close</button></div></div>;
    return <button type="button" data-focus className="bk-primary" onClick={close}>Close</button>;
  };

  const canGoBack = step > 0 || stage === 'review', slide = back ? -26 : 26;
  return (
    <motion.div className="bk absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: closing ? 0 : 1 }} transition={{ duration: 0.4 }} style={{ '--gx': wide ? '27%' : '50%', '--gy': wide ? '55%' : '18%' }}>
      <div className="bk-backdrop" />
      <div role="dialog" aria-modal="true" aria-label="Book a meeting with CHIKU" className="absolute inset-x-0 top-0 flex flex-col pointer-events-auto overflow-y-auto overscroll-contain" style={{ height: view.h, paddingLeft: wide ? '50%' : 0 }}>
        <div className={`w-full max-w-[540px] px-4 sm:px-6 pb-6 ${wide ? 'my-auto pt-20' : 'mx-auto'}`} style={{ paddingTop: wide ? undefined : (target?.h ?? 200) + 4 }}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={stage} ref={body} tabIndex={-1} className="outline-none" initial={{ opacity: 0, x: slide }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -slide }} transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}>
              <Say text={SAY[stage]} />
              <div className="bk-card p-5 sm:p-6 mt-4">{content()}</div>
            </motion.div>
          </AnimatePresence>
          <div className="flex items-center gap-3 min-h-[44px] mt-3">
            {canGoBack && <button type="button" className="bk-icon" aria-label="Back" onClick={() => go(stage === 'review' ? 'time' : STEPS[step - 1], true)}><ArrowLeft size={19} /></button>}
            {step >= 0 && <><div className="bk-progress flex-1" aria-hidden="true"><i style={{ transform: `scaleX(${(step + 1) / STEPS.length})` }} /></div><span className="text-[13px] text-[#A0A0A0]">Step {step + 1} of {STEPS.length}</span></>}
          </div>
          {open?.mode === 'mock' && <p className="flex items-center gap-2 text-[13px] text-[#FFB347] mt-1"><FlaskConical size={14} /> Test data: no real meeting is created</p>}
        </div>
      </div>
      <div className="absolute left-5 top-5 hidden sm:block"><p className="bk-display text-lg font-black leading-none">CHIKU<span className="text-[#FF7A00]">.</span></p><p className="text-xs text-[#A0A0A0] mt-1.5">YOUR AI SIDEKICK</p></div>
      <button type="button" className="bk-icon absolute right-3 top-3 pointer-events-auto" onClick={close} disabled={stage === 'processing'} aria-label="Close booking"><X size={21} /></button>
    </motion.div>
  );
}
