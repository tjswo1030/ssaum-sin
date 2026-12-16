// 지금 설정에 맞는 AI(또는 데모 모드)로 캐릭터와 배틀 대본을 만들어요.
import { askAI, askServer, hasFreeAI, fighterPrompt, battlePrompt, PROVIDERS } from './ai.js';
import { mockFighters, mockBattle } from './mock.js';
import { normalizeFighters, normalizeScript } from './normalize.js';
import { sleep } from './text.js';

export function resolveEngine(settings, sample) {
  let kind = settings.provider;
  if (kind === 'auto') kind = sample ? 'builtin' : hasFreeAI() ? 'server' : 'mock';
  if (kind === 'server' && !hasFreeAI()) return { kind: 'mock', label: '데모 모드', note: '무료 AI 서버가 연결되지 않았어요' };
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

const fallbackNote = (e) => `${e?.message || '무료 AI를 쓸 수 없어요.'} 이번엔 데모 모드로 진행할게요.`;

export async function createFighters({ engine, players, config, round, onNotice }) {
  const cleanPlayers = players.map((p) => ({ ...p, name: p.name.trim(), claim: p.claim.trim(), bio: p.bio.trim() }));
  if (engine.kind === 'mock') {
    await sleep(1400);
    return normalizeFighters(mockFighters({ players: cleanPlayers, config, round }), cleanPlayers, config, round);
  }
  if (engine.kind === 'server') {
    try {
      const raw = await askServer('fighters', { players: cleanPlayers, config });
      return normalizeFighters(raw?.fighters, cleanPlayers, config, round);
    } catch (e) {
      if (!e?.quiet) onNotice?.(fallbackNote(e));
      return normalizeFighters(mockFighters({ players: cleanPlayers, config, round }), cleanPlayers, config, round);
    }
  }
  const raw = await askAI(engine, fighterPrompt({ players: cleanPlayers, config }));
  return normalizeFighters(raw?.fighters, cleanPlayers, config, round);
}

export async function createBattle({ engine, fighters, config, round, onNotice }) {
  if (engine.kind === 'mock') {
    await sleep(900);
    return normalizeScript(mockBattle({ fighters, config, round }), fighters, config);
  }
  if (engine.kind === 'server') {
    try {
      const raw = await askServer('battle', { fighters, config, round });
      return normalizeScript(raw, fighters, config);
    } catch (e) {
      if (!e?.quiet) onNotice?.(fallbackNote(e));
      return normalizeScript(mockBattle({ fighters, config, round }), fighters, config);
    }
  }
  const raw = await askAI(engine, battlePrompt({ fighters, config, round }));
  return normalizeScript(raw, fighters, config);
}
