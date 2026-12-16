// AI가 준 JSON을 그대로 믿지 않고, 값 범위를 맞추고 빠진 부분은 데모 모드 결과로 채워요.
import { makeRng, clip } from './text.js';
import { normalizeLook } from './avatar.js';
import { mockFighters, PENALTIES } from './mock.js';
import { TURN_TYPES, MAX_HP } from './constants.js';

const str = (v, max, fb = '') => (typeof v === 'string' && v.trim() ? clip(v, max) : fb);
const num = (v, min, max, fb) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.round(n))) : fb;
};

export function normalizeFighters(rawList, players, config, round = 1) {
  const fallback = mockFighters({ players, config, round });
  const list = Array.isArray(rawList) ? rawList : [];
  return players.map((p, i) => {
    const r = list[i] && typeof list[i] === 'object' ? list[i] : {};
    const fb = fallback[i];
    const rng = makeRng(`${p.name}|${i}|look`);
    const rs = r.stats && typeof r.stats === 'object' ? r.stats : {};
    return {
      id: p.id,
      name: p.name.trim(),
      claim: p.claim.trim(),
      bio: p.bio.trim(),
      title: str(r.title, 20, fb.title),
      personality: str(r.personality, 80, fb.personality),
      speech: str(r.speech, 60, fb.speech),
      catchphrase: str(r.catchphrase, 40, fb.catchphrase),
      stats: {
        logic: num(rs.logic, 1, 100, fb.stats.logic),
        shameless: num(rs.shameless, 1, 100, fb.stats.shameless),
        factbomb: num(rs.factbomb, 1, 100, fb.stats.factbomb),
        mental: num(rs.mental, 1, 100, fb.stats.mental),
      },
      look: r.look ? normalizeLook(r.look, rng) : fb.look,
      traits: fb.traits,
    };
  });
}

const FINISHERS = [
  '{you}, 여기까지야. "{topic}"의 결론은 이미 났어.',
  '마지막으로 한마디만 할게, {you}. 오늘은 내가 이겼어.',
];

export function normalizeScript(raw, fighters, config) {
  const n = fighters.length;
  const src = raw && typeof raw === 'object' ? raw : {};
  const rawTurns = Array.isArray(src.turns) ? src.turns : [];
  let turns = [];
  for (const t of rawTurns) {
    if (!t || typeof t !== 'object') continue;
    const speaker = num(t.speaker, 0, n - 1, -1);
    if (speaker < 0) continue;
    let target = num(t.target, 0, n - 1, -1);
    if (target < 0 || target === speaker) target = (speaker + 1) % n;
    const line = str(t.line, 160);
    if (!line) continue;
    const type = TURN_TYPES.includes(t.type) ? t.type : /이의 ?있음/.test(line) ? 'objection' : 'rebut';
    turns.push({ speaker, target, type, line, damage: num(t.damage, 0, 40, 8) });
  }
  if (turns.length < 2) throw new Error('배틀 대본이 너무 짧게 왔어요.');
  turns = turns.slice(0, 24);

  const v = src.verdict && typeof src.verdict === 'object' ? src.verdict : {};
  let winner = num(v.winner, 0, n - 1, -1);
  let loser = num(v.loser, 0, n - 1, -1);
  // 승자/패자 정보가 없으면 받은 피해량으로 정해요.
  const dmgOn = (i) => turns.filter((t) => t.target === i).reduce((s, t) => s + t.damage, 0);
  if (winner < 0) winner = fighters.map((_, i) => i).sort((a, b) => dmgOn(a) - dmgOn(b))[0];
  if (loser < 0 || loser === winner) loser = fighters.map((_, i) => i).filter((i) => i !== winner).sort((a, b) => dmgOn(b) - dmgOn(a))[0];

  balanceHp(turns, n, winner, loser, fighters, config);

  const hp = finalHp(turns, n);
  const ranking = fighters.map((_, i) => i).sort((a, b) => {
    if (a === winner) return -1;
    if (b === winner) return 1;
    if (a === loser) return 1;
    if (b === loser) return -1;
    return hp[b] - hp[a];
  });

  let mvp = null;
  if (v.mvpQuote && typeof v.mvpQuote === 'object' && str(v.mvpQuote.line, 160)) {
    mvp = { speaker: num(v.mvpQuote.speaker, 0, n - 1, winner), line: str(v.mvpQuote.line, 160) };
  }
  if (!mvp) {
    const best = turns
      .map((t, i) => ({ ...t, i }))
      .filter((t) => t.speaker === winner && t.i !== turns.length - 1)
      .sort((a, b) => b.damage - a.damage)[0] || turns[turns.length - 1];
    mvp = { speaker: best.speaker, line: best.line };
  }

  let penalties = Array.isArray(v.penalties) ? v.penalties.map((p) => str(p, 60)).filter(Boolean).slice(0, 4) : [];
  if (penalties.length === 0) penalties = PENALTIES.slice(0, 3);

  return {
    turns,
    verdict: {
      winner,
      loser,
      ranking,
      reason: str(v.reason, 400, `${fighters[winner].name}의 논리가 끝까지 흔들리지 않았습니다.`),
      mvpQuote: mvp,
      penalties,
      judgeComment: str(v.judgeComment, 80, '이것으로 오늘의 배틀을 마칩니다.'),
    },
  };
}

function finalHp(turns, n) {
  const hp = Array(n).fill(MAX_HP);
  for (const t of turns) hp[t.target] = Math.max(0, hp[t.target] - t.damage);
  return hp;
}

function scaleTarget(turns, target, desired) {
  const hits = turns.filter((t) => t.target === target);
  const total = hits.reduce((s, t) => s + t.damage, 0);
  if (!hits.length) return;
  if (total === 0) {
    hits[hits.length - 1].damage = desired;
    return;
  }
  const k = desired / total;
  let acc = 0;
  hits.forEach((t, i) => {
    if (i === hits.length - 1) t.damage = Math.max(0, desired - acc);
    else {
      t.damage = Math.max(0, Math.round(t.damage * k));
      acc += t.damage;
    }
  });
}

// 판결과 멘탈 게이지가 어긋나지 않도록 피해량을 다듬어요.
// 패자는 마지막 일격에 정확히 0이 되고, 승자는 가장 많이 남아요.
function balanceHp(turns, n, winner, loser, fighters, config) {
  const last = turns[turns.length - 1];
  if (!(last.target === loser && last.speaker !== loser)) {
    const line = FINISHERS[turns.length % FINISHERS.length]
      .replace('{you}', fighters[loser].name)
      .replace('{topic}', clip(config.topic, 30));
    turns.push({ speaker: winner, target: loser, type: 'critical', damage: 26, line });
  }
  turns[turns.length - 1].type = 'critical';
  const totals = () => fighters.map((_, i) => turns.filter((t) => t.target === i).reduce((s, t) => s + t.damage, 0));

  // 패자: 마지막 일격 전까지 남은 게이지와 마지막 일격 피해를 맞춰 정확히 0으로.
  const loserHits = turns.filter((t) => t.target === loser);
  const finisher = loserHits[loserHits.length - 1];
  const before = loserHits.slice(0, -1);
  const beforeTotal = before.reduce((s, t) => s + t.damage, 0);
  const finisherDmg = Math.max(18, Math.min(34, finisher.damage || 26));
  const wantBefore = MAX_HP - finisherDmg;
  if (before.length) {
    const k = wantBefore / Math.max(1, beforeTotal);
    let acc = 0;
    before.forEach((t, i) => {
      if (i === before.length - 1) t.damage = Math.max(0, wantBefore - acc);
      else {
        t.damage = Math.max(1, Math.round(t.damage * k));
        acc += t.damage;
      }
    });
    finisher.damage = MAX_HP - before.reduce((s, t) => s + t.damage, 0);
  } else {
    finisher.damage = MAX_HP;
  }

  // 나머지 선수: 쓰러지지 않게 상한을 두고, 승자보다는 많이 맞게.
  let tot = totals();
  for (let i = 0; i < n; i++) {
    if (i === loser || i === winner) continue;
    if (tot[i] > 82) scaleTarget(turns, i, 82);
  }
  tot = totals();
  const others = fighters.map((_, i) => i).filter((i) => i !== winner);
  const minOther = Math.min(...others.map((i) => tot[i]));
  const winnerCap = Math.max(0, Math.min(70, minOther - 8));
  if (tot[winner] > winnerCap) scaleTarget(turns, winner, winnerCap);
  tot = totals();
  for (const i of others) {
    if (i === loser) continue;
    if (tot[i] <= tot[winner]) scaleTarget(turns, i, Math.min(82, tot[winner] + 10));
  }
}
