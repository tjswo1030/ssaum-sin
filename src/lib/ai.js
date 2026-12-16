// 실제 AI 호출: Claude API(공식 SDK), OpenAI, Gemini, 그리고 Claude 아티팩트 내장 AI.
// 키는 브라우저에서 각 AI 회사 서버로만 바로 전송돼요.
import { MOODS } from './constants.js';
import { LOOK_OPTIONS } from './avatar.js';

export const PROVIDERS = {
  mock: { label: '데모 모드', needsKey: false },
  builtin: { label: 'Claude (내장)', needsKey: false },
  anthropic: { label: 'Claude API', needsKey: true, defaultModel: 'claude-opus-5-5', keyHint: 'sk-ant-...' },
  openai: { label: 'OpenAI', needsKey: true, defaultModel: 'gpt-5-mini', keyHint: 'sk-...' },
  gemini: { label: 'Gemini', needsKey: true, defaultModel: 'gemini-2.5-flash', keyHint: 'AIza...' },
};

const SYSTEM = `너는 친구들 사이의 사소한 말다툼을 격투 게임처럼 중계하는 AI 배틀 마스터야.
- 모든 글은 자연스럽고 센스 있는 한국어로 쓴다. 번역투를 피하고, 친구들이 실제로 할 법한 말을 쓴다.
- 사용자가 적은 이름, 주장, 배경과 TMI를 최대한 구체적으로 활용해서 웃기게 만든다.
- 외모, 성별, 출신, 장애, 종교 같은 정체성을 비하하거나 욕설, 혐오 표현을 쓰지 않는다. 놀려도 선을 넘지 않는 친구 사이 농담 수준으로.
- 응답은 오직 JSON 객체 하나만 출력한다. 코드 블록이나 설명은 붙이지 않는다.`;

const MOOD_STYLE = {
  court: '진지한 법정 공방: 재판장님을 부르고, 증거를 제출하고, "이의 있음!"을 외치는 법정 드라마 말투. 진지할수록 웃기게.',
  factbomb: '팩폭 난무: 짧고 날카로운 반말 팩트 폭격. 상대가 적은 TMI를 근거로 정확히 찌르되 선은 넘지 않게.',
  chaos: '킹받는 막장 토론: 억지, 말꼬리 잡기, "반사~", "ㅋㅋ", 유치한 우기기가 난무하는 킹받는 반말.',
};

const moodLabel = (id) => MOODS.find((m) => m.id === id)?.label ?? id;

function playersBlock(players) {
  return players
    .map((p, i) => `[${i}] 이름: ${p.name}\n    주장: ${p.claim}\n    배경/TMI: ${p.bio || '(없음)'}`)
    .join('\n');
}

export function fighterPrompt({ players, config }) {
  const opts = Object.entries(LOOK_OPTIONS).map(([k, v]) => `"${k}": ${v.map((x) => `"${x}"`).join(' | ')}`).join(',\n      ');
  return `토론 주제: ${config.topic}
배틀 분위기: ${moodLabel(config.mood)}
플레이어 ${players.length}명:
${playersBlock(players)}

각 플레이어를 격투 게임 캐릭터로 만들어 줘. 배경과 TMI를 찰떡같이 반영해야 해.
아래 형식의 JSON으로 답해. fighters 배열은 입력 순서 그대로 정확히 ${players.length}개.
{
  "fighters": [
    {
      "title": "칭호. 배경을 반영한 재치 있는 별명, 12자 이내 (예: 논리왕 해병대, 가성비에 미친 짠돌이)",
      "personality": "성격 한 줄, 40자 이내",
      "speech": "말투 설정 한 줄, 40자 이내 (예: 다나까 말투로 단호하게)",
      "catchphrase": "입버릇 한마디, 25자 이내",
      "stats": { "logic": 1~100, "shameless": 1~100, "factbomb": 1~100, "mental": 1~100 },
      "look": {
      ${opts},
        "skin": "#hex 피부색", "hairColor": "#hex", "outfitColor": "#hex"
      }
    }
  ]
}
스탯은 논리력(logic), 뻔뻔함(shameless), 팩폭력(factbomb), 멘탈(mental)이야. 배경에 근거해서 사람마다 확실히 다르게 줘.
외형(look)은 배경을 반영해. 예: 군필이면 hat "military"와 hair "buzz", 안경 언급이 있으면 glasses, 직장인이면 outfit "suit", 운동하면 outfit "tank"와 hat "headband", 학생이면 outfit "hoodie".
플레이어끼리 외형이 겹치지 않게 다양하게 골라.`;
}

export function battlePrompt({ fighters, config, round }) {
  const n = fighters.length;
  const turns = n === 2 ? '10~12' : n === 3 ? '12~14' : '14~16';
  const roster = fighters
    .map(
      (f, i) =>
        `[${i}] ${f.name} "${f.title}"\n    주장: ${f.claim}\n    배경/TMI: ${f.bio || '(없음)'}\n    성격: ${f.personality} / 말투: ${f.speech} / 입버릇: ${f.catchphrase}\n    스탯: 논리력 ${f.stats.logic}, 뻔뻔함 ${f.stats.shameless}, 팩폭력 ${f.stats.factbomb}, 멘탈 ${f.stats.mental}`,
    )
    .join('\n');
  return `토론 주제: ${config.topic}
분위기: ${MOOD_STYLE[config.mood] || MOOD_STYLE.factbomb}
${round > 1 ? `이번이 ${round}번째 재대결이야. 이전과 다른 전개와 다른 대사로 써 줘.\n` : ''}
선수 명단 (번호는 0부터):
${roster}

이 선수들이 턴제로 말싸움하는 배틀 대본과 최종 판결을 써 줘.
규칙:
- turns는 ${turns}개. 처음 ${n}턴은 각자의 첫 주장(type "normal"). 뒤로 갈수록 고조되게.
- 각 대사(line)는 1~2문장, 80자 이내. 캐릭터의 말투와 입버릇을 살리고, 상대의 주장과 TMI를 콕 집어 반박해.
- type은 "normal" | "rebut" | "factbomb" | "objection" | "critical" 중 하나. "objection" 대사는 "이의 있음!"으로 시작.
- damage는 상대 멘탈 피해량: normal 3~8, rebut 8~14, factbomb 12~20, objection 10~16, critical 20~30.
- 승부는 스탯과 주장의 설득력으로 정해. 마지막 턴은 승자가 패자에게 날리는 결정타(critical).
- verdict.reason은 누가 왜 이겼는지 2~3문장으로 재치 있게.
- mvpQuote는 turns 중 가장 뼈아픈 대사 하나를 그대로 인용.
- penalties는 패자를 위한 가볍고 웃긴 벌칙 3개 (예: 커피 쏘기, 30초 칭찬하기). 돈이 많이 들거나 위험하거나 모욕적인 건 안 돼.
JSON 형식:
{
  "turns": [ { "speaker": 0, "target": 1, "type": "normal", "line": "대사", "damage": 5 } ],
  "verdict": {
    "winner": 승자 번호, "loser": 패자 번호,
    "reason": "판결 이유",
    "mvpQuote": { "speaker": 번호, "line": "대사" },
    "penalties": ["벌칙1", "벌칙2", "벌칙3"],
    "judgeComment": "심판의 마지막 한마디, 30자 이내"
  }
}`;
}

export function parseJson(text) {
  let s = String(text || '').trim();
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  const a = s.indexOf('{');
  const b = s.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('AI 응답에서 JSON을 찾지 못했어요.');
  return JSON.parse(s.slice(a, b + 1));
}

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
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' },
    }),
  });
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
