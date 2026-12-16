// 싸움의 신 무료 AI 서버.
// 사이트가 보낸 게임 정보로 프롬프트를 직접 만들어 Gemini에 보내요.
// 아무 질문이나 받아 주지 않기 때문에, 이 주소가 공짜 Gemini 창구로 쓰일 수 없어요.
import { fighterPrompt, battlePrompt, cleanConfig, cleanPlayers, cleanFighters, geminiBody } from '../../src/lib/prompts.js';

const MAX_BODY = 20000;

function json(data, status, headers) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers } });
}

function corsHeaders(origin, allowed) {
  return {
    'Access-Control-Allow-Origin': allowed ? origin : 'null',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function buildPrompt(body) {
  const config = cleanConfig(body.config);
  if (!config.topic) throw new Error('topic');
  if (body.type === 'fighters') {
    const players = cleanPlayers(body.players);
    if (players.some((p) => !p.name || !p.claim)) throw new Error('players');
    return fighterPrompt({ players, config });
  }
  if (body.type === 'battle') {
    const fighters = cleanFighters(body.fighters);
    if (fighters.some((f) => !f.name || !f.claim)) throw new Error('fighters');
    const round = Math.max(1, Math.min(50, Number(body.round) | 0));
    return battlePrompt({ fighters, config, round });
  }
  throw new Error('type');
}

// 한 모델에 한 번 요청. 생각 단계 설정을 거부하면 설정 없이 다시 보내요.
async function askModel(env, model, prompt, timeoutMs) {
  const level = env.GEMINI_THINKING === 'none' ? null : env.GEMINI_THINKING || 'low';
  const signal = AbortSignal.timeout(timeoutMs);
  const send = (lv) =>
    fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: geminiBody(prompt, lv),
      signal,
    });
  try {
    let res = await send(level);
    if (res.status === 400 && level) res = await send(null);
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      console.log('gemini error', model, res.status, detail.slice(0, 300));
      let reason = '';
      try { reason = JSON.parse(detail)?.error?.status || ''; } catch { /* 무시 */ }
      return { ok: false, upstream: res.status, reason };
    }
    const data = await res.json();
    const text = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
    if (!text) return { ok: false, upstream: 200, reason: data?.candidates?.[0]?.finishReason || 'EMPTY' };
    return { ok: true, text, model };
  } catch (e) {
    console.log('gemini fetch failed', model, String(e));
    return { ok: false, upstream: 0, reason: e?.name === 'TimeoutError' ? 'TIMEOUT' : 'FETCH_FAILED' };
  }
}

// 기본 모델이 바쁘거나(503), 사용량이 찼거나(429), 늦으면 다른 모델로 한 번 더 시도해요.
// 무료 사용량은 모델마다 따로라서, 이렇게 하면 무료로 할 수 있는 판 수도 늘어나요.
async function callGemini(env, prompt) {
  const primary = env.GEMINI_MODEL || 'gemini-flash-lite-latest';
  const backup = env.GEMINI_BACKUP_MODEL === 'none' ? '' : env.GEMINI_BACKUP_MODEL || 'gemini-flash-latest';
  const models = backup && backup !== primary ? [primary, backup] : [primary];
  let last;
  for (let i = 0; i < models.length; i++) {
    last = await askModel(env, models[i], prompt, i === 0 && models.length > 1 ? 25_000 : 20_000);
    if (last.ok) return { status: 200, text: last.text, model: last.model };
    if (last.upstream === 400 || last.upstream === 403) break; // 요청이나 키 문제는 다른 모델로도 안 돼요
  }
  if (last.upstream === 429) return { status: 429, error: 'quota' };
  return { status: 502, error: 'upstream', upstream: last.upstream, reason: last.reason };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    const allowedOrigins = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
    const allowed = allowedOrigins.includes(origin);
    const cors = corsHeaders(origin, allowed);

    if (request.method === 'OPTIONS') return new Response(null, { status: allowed ? 204 : 403, headers: cors });
    if (request.method === 'GET' && url.pathname === '/health') {
      return json({ ok: true, configured: !!env.GEMINI_API_KEY, model: env.GEMINI_MODEL || 'gemini-flash-lite-latest', thinking: env.GEMINI_THINKING || 'low' }, 200, cors);
    }
    if (request.method !== 'POST' || url.pathname !== '/generate') return json({ error: 'not_found' }, 404, cors);
    if (!allowed) return json({ error: 'forbidden_origin' }, 403, cors);
    if (!env.GEMINI_API_KEY) return json({ error: 'not_configured' }, 503, cors);

    if (env.LIMITER) {
      const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
      const { success } = await env.LIMITER.limit({ key: ip });
      if (!success) return json({ error: 'rate_limited' }, 429, cors);
    }

    const raw = await request.text();
    if (raw.length > MAX_BODY) return json({ error: 'too_large' }, 413, cors);
    let prompt;
    try {
      prompt = buildPrompt(JSON.parse(raw));
    } catch {
      return json({ error: 'bad_request' }, 400, cors);
    }

    try {
      const r = await callGemini(env, prompt);
      if (r.status !== 200) return json({ error: r.error, upstream: r.upstream, reason: r.reason }, r.status, cors);
      return json({ text: r.text, model: r.model }, 200, cors);
    } catch (e) {
      console.log('worker error', String(e));
      return json({ error: 'upstream' }, 502, cors);
    }
  },
};
