// 한국어 조사와 템플릿 채우기, 시드 고정 난수

const JOSA = {
  은: ['은', '는'],
  이: ['이', '가'],
  을: ['을', '를'],
  과: ['과', '와'],
  아: ['아', '야'],
  이랑: ['이랑', '랑'],
};

function lastHangul(word) {
  const s = String(word || '').trim();
  for (let i = s.length - 1; i >= 0; i--) {
    const c = s.charCodeAt(i);
    if (c >= 0xac00 && c <= 0xd7a3) return c;
    if (/[a-zA-Z0-9]/.test(s[i])) return null;
  }
  return null;
}

export function josa(word, key) {
  const pair = JOSA[key];
  if (!pair) return word + key;
  const c = lastHangul(word);
  if (c == null) return `${word}${pair[0].length > 1 ? '(' + pair[0][0] + ')' + pair[1] : pair[0] + '(' + pair[1] + ')'}`;
  const hasBatchim = (c - 0xac00) % 28 !== 0;
  return word + (hasBatchim ? pair[0] : pair[1]);
}

// "{you:아}, {topic}" 처럼 쓰면 이름 뒤에 알맞은 조사를 붙여 줘요.
export function fill(template, vars) {
  return template.replace(/\{(\w+)(?::([^}]+))?\}/g, (_, key, j) => {
    const v = vars[key] ?? '';
    return j ? josa(v, j) : v;
  });
}

export function clip(text, max) {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}

export function hashString(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return h >>> 0;
}

export function makeRng(seed) {
  let a = typeof seed === 'number' ? seed : hashString(String(seed));
  const next = () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.int = (min, max) => Math.floor(next() * (max - min + 1)) + min;
  next.pick = (arr) => arr[Math.floor(next() * arr.length)];
  next.chance = (p) => next() < p;
  return next;
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
