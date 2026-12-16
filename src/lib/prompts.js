// AI 프롬프트와 입력 정리. 브라우저와 무료 AI 서버(Cloudflare Worker)가 같이 써요.
import { MOODS } from './constants.js';
import { LOOK_OPTIONS } from './avatar.js';

export const SYSTEM = `너는 친구들 사이의 사소한 말다툼을 격투 게임처럼 중계하는 AI 배틀 마스터야.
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

// ---- 무료 AI 서버로 보내는 데이터를 정리해요 (서버에서도 한 번 더 검사) ----
const MOOD_IDS = MOODS.map((m) => m.id);
const cut = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const stat = (v) => Math.max(1, Math.min(100, Math.round(Number(v)) || 50));

export function cleanConfig(c) {
  return { topic: cut(c?.topic, 120), mood: MOOD_IDS.includes(c?.mood) ? c.mood : 'factbomb' };
}

export function cleanPlayers(list) {
  if (!Array.isArray(list) || list.length < 2 || list.length > 4) throw new Error('플레이어는 2~4명이어야 해요.');
  return list.map((p) => ({ name: cut(p?.name, 12), claim: cut(p?.claim, 120), bio: cut(p?.bio, 300) }));
}

export function cleanFighters(list) {
  const players = cleanPlayers(list);
  return players.map((p, i) => {
    const f = list[i] || {};
    const s = f.stats || {};
    return {
      ...p,
      title: cut(f.title, 20),
      personality: cut(f.personality, 80),
      speech: cut(f.speech, 60),
      catchphrase: cut(f.catchphrase, 40),
      stats: { logic: stat(s.logic), shameless: stat(s.shameless), factbomb: stat(s.factbomb), mental: stat(s.mental) },
    };
  });
}

// Gemini 요청 본문. 생각(thinking)을 길게 하면 응답이 몇 분씩 걸려서 'low'로 낮춰요.
// 모델이 그 설정을 모르면 thinkingLevel 없이 한 번 더 보내요.
export function geminiBody(prompt, thinkingLevel = 'low') {
  const generationConfig = { responseMimeType: 'application/json' };
  if (thinkingLevel) generationConfig.thinkingConfig = { thinkingLevel };
  return JSON.stringify({
    systemInstruction: { parts: [{ text: SYSTEM }] },
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig,
  });
}
