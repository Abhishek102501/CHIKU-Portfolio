// Vercel function: POST /api/chat. Keeps the API key on the server and streams plain text back.
// Works with any OpenAI-compatible provider: set LLM_BASE_URL and LLM_MODEL to switch from Groq.
import { fail, limited, readJson, sameOrigin } from './_lib/http.js';
import { systemPrompt } from '../src/companion/knowledge.js';
import { companionConfig, REPLY_EMOTIONS, SECTIONS } from '../src/companion/config.js';

const LIMITS = { turns: 10, chars: 600, perMinute: 12, timeoutMs: 20000 };

function readMessages(body) {
  if (!Array.isArray(body?.messages)) return null;
  const list = body.messages.slice(-LIMITS.turns)
    .filter((m) => (m?.role === 'user' || m?.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .map((m) => ({ role: m.role, content: m.content.slice(0, m.role === 'user' ? LIMITS.chars : 1200) }));
  return list.at(-1)?.role === 'user' ? list : null;
}

export async function POST(request) {
  const key = process.env.LLM_API_KEY || process.env.GROQ_API_KEY;
  if (!key) return fail(503, 'not_configured');

  if (!sameOrigin(request)) return fail(403, 'forbidden');
  if (limited(request, 'chat', LIMITS.perMinute, 60000)) return fail(429, 'rate_limited');

  const messages = readMessages(await readJson(request, 20000));
  if (!messages) return fail(400, 'bad_request');

  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), LIMITS.timeoutMs);
  let upstream;
  try {
    upstream = await fetch(`${process.env.LLM_BASE_URL || 'https://api.groq.com/openai/v1'}/chat/completions`, {
      method: 'POST', signal: abort.signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: process.env.LLM_MODEL || 'llama-3.3-70b-versatile',
        stream: true, temperature: 0.5, max_tokens: 400,
        messages: [{ role: 'system', content: systemPrompt({ name: companionConfig.name, sections: Object.keys(SECTIONS), emotions: REPLY_EMOTIONS }) }, ...messages],
      }),
    });
  } catch { clearTimeout(timer); return fail(502, 'upstream'); }
  if (!upstream.ok || !upstream.body) {
    clearTimeout(timer);
    console.error('LLM provider error', upstream.status, (await upstream.text().catch(() => '')).slice(0, 300));
    return fail(502, 'upstream');
  }

  const decoder = new TextDecoder(), encoder = new TextEncoder();
  let buffer = '';
  const text = new TransformStream({
    transform(chunk, out) {
      buffer += decoder.decode(chunk, { stream: true });
      const lines = buffer.split('\n'); buffer = lines.pop();
      for (const line of lines) {
        if (!line.startsWith('data:') || line.includes('[DONE]')) continue;
        try { const t = JSON.parse(line.slice(5)).choices?.[0]?.delta?.content; if (t) out.enqueue(encoder.encode(t)); } catch { /* keep-alive */ }
      }
    },
    flush() { clearTimeout(timer); },
  });
  return new Response(upstream.body.pipeThrough(text), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
}
