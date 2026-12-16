import { useEffect, useState } from 'react';

const KEY = 'ssaum-sin.settings.v1';
const DEFAULTS = { provider: 'auto', keys: {}, models: {}, remember: false, muted: false };

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    const s = JSON.parse(raw);
    return { ...DEFAULTS, ...s, keys: s.keys || {}, models: s.models || {} };
  } catch {
    return DEFAULTS;
  }
}

export function useSettings() {
  const [settings, setSettings] = useState(load);
  useEffect(() => {
    try {
      const toSave = settings.remember ? settings : { ...settings, keys: {} };
      localStorage.setItem(KEY, JSON.stringify(toSave));
    } catch {
      /* 저장소를 못 써도 앱은 동작해요 */
    }
  }, [settings]);
  return [settings, setSettings];
}

// Claude 아티팩트 안에서 열렸을 때만 내장 Claude(sample)를 쓸 수 있어요.
export function useBuiltinClaude() {
  const [sample, setSample] = useState(null);
  useEffect(() => {
    let alive = true;
    let tries = 0;
    let timer;
    const attempt = () => {
      const c = typeof window !== 'undefined' ? window.claude : null;
      if (c && typeof c.use === 'function') {
        Promise.resolve(c.use('sample'))
          .then((s) => {
            if (alive && s) setSample(() => s);
          })
          .catch(() => {});
      } else if (tries++ < 6) {
        timer = setTimeout(attempt, 500 * tries);
      }
    };
    attempt();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, []);
  return sample;
}
