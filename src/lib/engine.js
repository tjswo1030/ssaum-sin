// 지금 설정에 맞는 AI(또는 데모 모드)로 캐릭터와 배틀 대본을 만들어요.
import { askAI, fighterPrompt, battlePrompt, PROVIDERS } from './ai.js';
import { mockFighters, mockBattle } from './mock.js';
import { normalizeFighters, normalizeScript } from './normalize.js';
import { sleep } from './text.js';

export function resolveEngine(settings, sample) {
  let kind = settings.provider;
  if (kind === 'auto') kind = sample ? 'builtin' : 'mock';
  if (kind === 'builtin' && !sample) return { kind: 'mock', label: '데모 모드', note: '내장 Claude를 쓸 수 없는 화면이에요' };
  const p = PROVIDERS[kind];
  if (!p) return { kind: 'mock', label: '데모 모드' };
  if (p.needsKey) {
    const key = (settings.keys?.[kind] || '').trim();
    if (!key) return { kind: 'mock', label: '데모 모드', note: `${p.label} 키가 없어요` };
    return { kind, label: p.label, key, model: (settings.models?.[kind] || '').trim() || p.defaultModel };
  }
  return { kind, label: p.label, sample };
}

export async function createFighters({ engine, players, config, round }) {
  const cleanPlayers = players.map((p) => ({ ...p, name: p.name.trim(), claim: p.claim.trim(), bio: p.bio.trim() }));
  if (engine.kind === 'mock') {
    await sleep(1400);
    return normalizeFighters(mockFighters({ players: cleanPlayers, config, round }), cleanPlayers, config, round);
  }
  const raw = await askAI(engine, fighterPrompt({ players: cleanPlayers, config }));
  return normalizeFighters(raw?.fighters, cleanPlayers, config, round);
}

export async function createBattle({ engine, fighters, config, round }) {
  if (engine.kind === 'mock') {
    await sleep(900);
    return normalizeScript(mockBattle({ fighters, config, round }), fighters, config);
  }
  const raw = await askAI(engine, battlePrompt({ fighters, config, round }));
  return normalizeScript(raw, fighters, config);
}
