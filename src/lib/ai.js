// 실제 AI 호출: Claude API(공식 SDK), OpenAI, Gemini, 그리고 Claude 아티팩트 내장 AI.
// 키는 브라우저에서 각 AI 회사 서버로만 바로 전송돼요.
import { SYSTEM, parseJson, cleanConfig, cleanPlayers, cleanFighters, geminiBody } from './prompts.js';
import { AI_PROXY_URL } from '../config.js';

export { fighterPrompt, battlePrompt } from './prompts.js';

export const PROVIDERS = {
  mock: { label: '데모 모드', needsKey: false },
  server: { label: '무료 AI', needsKey: false },
  builtin: { label: 'Claude (내장)', needsKey: false },
  anthropic: { label: 'Claude API', needsKey: true, defaultModel: 'claude-opus-5-5', keyHint: 'sk-ant-...' },
  openai: { label: 'OpenAI', needsKey: true, defaultModel: 'gpt-5-mini', keyHint: 'sk-...' },
  gemini: { label: 'Gemini', needsKey: true, defaultModel: 'gemini-flash-lite-latest', keyHint: 'AIza...' },
};

const MODERN_CLAUDE = /^claude-(opus-5|fable-5|mythos-5|sonnet-5-5|haiku-5-5)/;
const FALLBACK_OK = /^claude-(opus-5|fable-5|sonnet-5-5)/;

async function callAnthropic({ key, model, prompt }) {
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  const client = new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true, maxRetries: 1 });
  const params = {
    model,
    max_tokens: 16000,
    system: SYSTEM,
    messages: [{ role: 'user', content: prompt }],
  };
  if (MODERN_CLAUDE.test(model)) params.output_config = { effort: 'low' };
  let message;
  if (FALLBACK_OK.test(model)) {
    // 안전 분류기가 거절하면 서버가 다른 모델로 이어서 답하게 해요.
    message = await client.beta.messages
      .stream({ ...params, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' })
      .finalMessage();
  } else {
    message = await client.messages.stream(params).finalMessage();
  }
  if (message.stop_reason === 'refusal') throw new Error('AI가 이 주제로는 답하기 어렵대요. 주제나 TMI를 조금 바꿔 보세요.');
  return message.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
}

async function readError(res) {
  try {
    const j = await res.json();
    return j?.error?.message || j?.message || `HTTP ${res.status}`;
  } catch {
    return `HTTP ${res.status}`;
  }
}

async function callOpenAI({ key, model, prompt }) {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: SYSTEM },
        { role: 'user', content: prompt },
      ],
      response_format: { type: 'json_object' },
    }),
  });
  if (!res.ok) throw new Error(`OpenAI 오류: ${await readError(res)}`);
  const j = await res.json();
  return j?.choices?.[0]?.message?.content ?? '';
}

async function callGemini({ key, model, prompt }) {
  const send = (level) =>
    fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: geminiBody(prompt, level),
    });
  let res = await send('low');
  if (res.status === 400) res = await send(null);
  if (!res.ok) throw new Error(`Gemini 오류: ${await readError(res)}`);
  const j = await res.json();
  return (j?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
}

async function callBuiltin({ sample, prompt }) {
  try {
    const r = await sample(`${SYSTEM}\n\n${prompt}`, { modelTier: 'default' });
    return r.text;
  } catch (e) {
    if (e?.code === 'not_granted') throw new Error('Claude 사용 허락을 받지 못했어요. 데모 모드로 진행하거나 다시 시도해 주세요.');
    if (e?.code === 'rate_limited') throw new Error('잠시 요청이 너무 많았어요. 조금 뒤에 다시 시도해 주세요.');
    throw new Error(e?.message || 'Claude 호출에 실패했어요.');
  }
}

// ---- 사이트에 연결된 무료 AI 서버 ----
export class FreeAIUnavailable extends Error {
  constructor(message, quiet = false) {
    super(message);
    this.quiet = quiet;
  }
}

// 사용량이 끝났거나 서버가 죽었으면 잠시 서버를 안 부르고 바로 데모 모드로 가요.
const SERVER_TIMEOUT = 55_000;
let pausedUntil = 0;
function pause(ms, message) {
  pausedUntil = Date.now() + ms;
  return new FreeAIUnavailable(message);
}

export const hasFreeAI = () => !!AI_PROXY_URL;

export async function askServer(type, payload) {
  if (!AI_PROXY_URL) throw new FreeAIUnavailable('무료 AI 서버가 아직 연결되지 않았어요.');
  if (Date.now() < pausedUntil) throw new FreeAIUnavailable('', true);
  const body =
    type === 'fighters'
      ? { type, config: cleanConfig(payload.config), players: cleanPlayers(payload.players) }
      : { type, config: cleanConfig(payload.config), fighters: cleanFighters(payload.fighters), round: Math.max(1, Math.min(50, payload.round | 0)) };
  for (let attempt = 0; attempt < 2; attempt++) {
    let res;
    try {
      res = await fetch(`${AI_PROXY_URL.replace(/\/$/, '')}/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(SERVER_TIMEOUT),
      });
    } catch (e) {
      if (e?.name === 'TimeoutError') throw pause(60_000, '무료 AI 응답이 너무 늦어요.');
      throw pause(60_000, '무료 AI 서버에 연결하지 못했어요.');
    }
    if (res.status === 429) {
      const j = await res.json().catch(() => ({}));
      if (j.error === 'rate_limited') throw pause(60_000, '잠깐 사이에 너무 많이 요청했어요.');
      throw pause(10 * 60_000, '지금은 무료 AI 사용량이 다 찼어요.');
    }
    if (!res.ok) throw pause(60_000, '무료 AI 서버가 지금 응답하지 않아요.');
    const j = await res.json().catch(() => ({}));
    try {
      return parseJson(j.text);
    } catch {
      /* 한 번 더 시도 */
    }
  }
  throw new FreeAIUnavailable('무료 AI 응답을 해석하지 못했어요.');
}

export async function askAI(engine, prompt) {
  const run = async () => {
    switch (engine.kind) {
      case 'anthropic': return callAnthropic({ key: engine.key, model: engine.model, prompt });
      case 'openai': return callOpenAI({ key: engine.key, model: engine.model, prompt });
      case 'gemini': return callGemini({ key: engine.key, model: engine.model, prompt });
      case 'builtin': return callBuiltin({ sample: engine.sample, prompt });
      default: throw new Error('알 수 없는 AI 설정이에요.');
    }
  };
  let lastErr;
  for (let attempt = 0; attempt < 2; attempt++) {
    let text;
    try {
      text = await run();
    } catch (e) {
      throw friendly(e);
    }
    try {
      return parseJson(text);
    } catch (e) {
      lastErr = e;
    }
  }
  throw new Error(`AI 응답을 해석하지 못했어요. (${lastErr?.message})`);
}

function friendly(e) {
  const msg = String(e?.message || e);
  if (e instanceof TypeError || e?.name === 'APIConnectionError' || /Failed to fetch|NetworkError|Load failed|Connection error|Connection to .* failed/i.test(msg)) {
    const inArtifact = typeof window !== 'undefined' && window.claude;
    return new Error(
      inArtifact
        ? '외부 AI 서버에 연결할 수 없어요. 이 화면(Claude 아티팩트)에서는 외부 API 호출이 막혀 있으니, 설정에서 "Claude (내장)"이나 데모 모드를 골라 주세요.'
        : 'AI 서버에 연결하지 못했어요. 인터넷 연결과 API 키를 확인해 주세요.',
    );
  }
  if (/401|invalid.*key|api key|authentication/i.test(msg)) return new Error('API 키가 올바르지 않은 것 같아요. 설정에서 키를 다시 확인해 주세요.');
  return e instanceof Error ? e : new Error(msg);
}
