import { useCallback, useEffect, useRef, useState } from 'react';
import { REPLY_EMOTIONS, SECTIONS } from './config';
import { answerLocally } from './knowledge';
import { meetingHints, wantsMeeting } from './booking/intent';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let nextId = 1;

// Replies start with [[emotion|section]], or [[emotion|section|schedule]] to open booking. Returns null while the tag may still be arriving.
function splitTag(raw, done) {
  const text = raw.trimStart();
  if (!done && text.length < 48 && '[['.startsWith(text.slice(0, 2)) && !text.includes(']]')) return null;
  const m = text.match(/^\[\[\s*(\w+)\s*\|\s*(\w+)\s*(?:\|\s*(schedule)\s*)?\]\]\s*/);
  if (!m) return { text, emotion: null, section: null };
  return { text: text.slice(m[0].length), emotion: REPLY_EMOTIONS.includes(m[1]) ? m[1] : null, section: SECTIONS[m[2]] ? m[2] : null, schedule: !!m[3] };
}

/**
 * Conversation state. `on` receives character events: thinking, speak(text), reply({emotion, section, question}), error.
 * Uses /api/chat when it is configured and the built-in answers when it is not.
 */
export function useCompanionChat(on, apiUrl) {
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState('ready'); // ready | thinking | talking | error
  const [spoken, setSpoken] = useState(''); // finished reply, for screen readers
  const events = useRef(on); events.current = on;
  const history = useRef([]); const run = useRef(0); const abort = useRef(null); const offline = useRef(false);

  useEffect(() => () => { run.current += 1; abort.current?.abort(); }, []);

  const ask = useCallback(async (question, retry = false) => {
    const q = question.trim().slice(0, 600);
    if (!q) return;
    const mine = ++run.current, live = () => mine === run.current;
    abort.current?.abort();
    const ctl = new AbortController(); abort.current = ctl;
    const id = nextId++;
    if (!retry) { history.current.push({ role: 'user', content: q }); setMessages((m) => [...m, { id: nextId++, role: 'user', text: q }]); }
    setStatus('thinking'); events.current.thinking();

    const patch = (fields) => setMessages((m) => (m.some((x) => x.id === id) ? m.map((x) => (x.id === id ? { ...x, ...fields } : x)) : [...m, { id, role: 'assistant', text: '', ...fields }]));
    let raw = '', done = false, failed = null, local = null;

    const useLocal = async () => { local = wantsMeeting(q) ? { text: "On it. Let's find a time with Abhishek.", emotion: 'happy', schedule: true } : answerLocally(q); await wait(650); raw = local.text; done = true; };
    const receive = async () => {
      if (offline.current || wantsMeeting(q)) return useLocal(); // booking never depends on the AI
      const timer = setTimeout(() => ctl.abort(), 22000);
      try {
        const res = await fetch(`${apiUrl}/chat`, {
          method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: history.current.slice(-10) }),
        });
        if (!res.ok || !res.headers.get('content-type')?.startsWith('text/plain')) {
          if (res.status === 429) { failed = "That's a lot of questions at once! Give me a minute, then try again."; done = true; return; }
          if ([404, 405, 503].includes(res.status) || res.ok) offline.current = true; // no server configured here
          return useLocal();
        }
        const reader = res.body.getReader(), dec = new TextDecoder();
        for (;;) { const { done: end, value } = await reader.read(); if (end) break; raw += dec.decode(value, { stream: true }); }
        if (!raw.trim()) return useLocal();
        done = true;
      } catch {
        if (!live()) return;
        if (raw) { failed = 'I lost my connection halfway through. Want me to try again?'; done = true; } else return useLocal();
      } finally { clearTimeout(timer); }
    };
    receive();

    // Reveal at speaking pace, pausing on punctuation, so mouth and text stay together.
    let shown = 0, talking = false, part = null, last = performance.now();
    while (live()) {
      part = local ? { ...local, section: local.section ?? null } : splitTag(raw, done);
      if (part && shown < part.text.length) {
        if (!talking) { talking = true; setStatus('talking'); events.current.talking(); }
        const now = performance.now(), behind = part.text.length - shown;
        const rate = behind > 260 ? 0.13 : behind > 90 ? 0.09 : 0.06; // characters per ms, by the clock so slow devices keep up
        const n = document.hidden ? behind : Math.max(1, Math.min(Math.round((now - last) * rate), 60));
        last = now;
        const chunk = part.text.slice(shown, shown + n); shown += chunk.length;
        patch({ text: part.text.slice(0, shown), streaming: true }); events.current.speak(chunk);
        const pause = /[.!?]\s?$/.test(chunk) ? 170 : /[,:\n]\s?$/.test(chunk) ? 70 : 0;
        if (pause) { await wait(pause); last = performance.now(); }
        await wait(30);
      } else if (done) break;
      else { await wait(40); last = performance.now(); }
    }
    if (!live()) return;
    if (failed) {
      patch({ text: shown ? `${part.text.slice(0, shown)}…\n\n${failed}` : failed, streaming: false, retry: q });
      setSpoken(failed); setStatus('error'); events.current.error();
      return;
    }
    history.current.push({ role: 'assistant', content: part.text });
    const booking = part.schedule ? meetingHints(q) : null;
    patch({ text: part.text, streaming: false, section: booking ? null : part.section, booking });
    setSpoken(part.text); setStatus('ready');
    events.current.reply({ emotion: part.emotion, section: part.section, question: q, text: part.text, booking });
  }, [apiUrl]);

  const retry = useCallback((id, q) => { setMessages((m) => m.filter((x) => x.id !== id)); ask(q, true); }, [ask]);
  return { messages, status, spoken, ask, retry };
}
