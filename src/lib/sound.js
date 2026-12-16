// Web Audio API로 음원 파일 없이 효과음을 합성해요.
let ctx = null;
let master = null;
let muted = false;
let noiseBuf = null;

export function initAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  } catch {
    ctx = null;
  }
}

export function setMuted(m) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.5;
}

const ready = () => ctx && !muted && ctx.state !== 'closed';

function tone({ freq, to, type = 'square', dur = 0.15, vol = 0.25, delay = 0 }) {
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise({ dur = 0.2, vol = 0.4, freq = 1200, type = 'lowpass', delay = 0 }) {
  const t = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t);
  src.stop(t + dur + 0.02);
}

const play = (fn) => () => {
  if (!ready()) return;
  try {
    fn();
  } catch {
    /* 소리가 안 나도 게임은 계속돼요 */
  }
};

export const sfx = {
  click: play(() => tone({ freq: 700, type: 'square', dur: 0.05, vol: 0.12 })),
  select: play(() => {
    tone({ freq: 520, type: 'square', dur: 0.06, vol: 0.12 });
    tone({ freq: 780, type: 'square', dur: 0.08, vol: 0.12, delay: 0.05 });
  }),
  blip: play(() => tone({ freq: 480 + Math.random() * 120, type: 'square', dur: 0.03, vol: 0.05 })),
  hit: play(() => {
    noise({ dur: 0.14, vol: 0.5, freq: 1800 });
    tone({ freq: 190, to: 60, type: 'sawtooth', dur: 0.16, vol: 0.28 });
  }),
  heavy: play(() => {
    noise({ dur: 0.22, vol: 0.6, freq: 1100 });
    tone({ freq: 150, to: 45, type: 'sawtooth', dur: 0.26, vol: 0.38 });
  }),
  critical: play(() => {
    noise({ dur: 0.45, vol: 0.75, freq: 900 });
    tone({ freq: 120, to: 32, type: 'sawtooth', dur: 0.5, vol: 0.45 });
    tone({ freq: 1200, to: 300, type: 'square', dur: 0.25, vol: 0.12, delay: 0.03 });
  }),
  objection: play(() => {
    noise({ dur: 0.1, vol: 0.4, freq: 3000, type: 'highpass' });
    tone({ freq: 392, type: 'sawtooth', dur: 0.12, vol: 0.22 });
    tone({ freq: 587, type: 'sawtooth', dur: 0.3, vol: 0.22, delay: 0.1 });
    tone({ freq: 784, type: 'square', dur: 0.3, vol: 0.1, delay: 0.1 });
  }),
  fight: play(() => {
    [262, 330, 392, 523].forEach((f, i) => tone({ freq: f, type: 'square', dur: 0.12, vol: 0.18, delay: i * 0.07 }));
    noise({ dur: 0.5, vol: 0.5, freq: 800, delay: 0.3 });
    tone({ freq: 110, to: 55, type: 'sawtooth', dur: 0.5, vol: 0.35, delay: 0.3 });
  }),
  ko: play(() => {
    noise({ dur: 0.8, vol: 0.7, freq: 600 });
    tone({ freq: 220, to: 40, type: 'sawtooth', dur: 0.9, vol: 0.4 });
    tone({ freq: 440, to: 110, type: 'square', dur: 0.7, vol: 0.12, delay: 0.1 });
  }),
  win: play(() => {
    [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, type: 'square', dur: i === 3 ? 0.5 : 0.14, vol: 0.16, delay: i * 0.13 }));
    tone({ freq: 262, type: 'triangle', dur: 0.8, vol: 0.2, delay: 0.39 });
  }),
  lose: play(() => {
    [392, 370, 349, 330].forEach((f, i) => tone({ freq: f, to: i === 3 ? 260 : undefined, type: 'triangle', dur: i === 3 ? 0.7 : 0.22, vol: 0.2, delay: i * 0.24 }));
  }),
  gavel: play(() => {
    noise({ dur: 0.12, vol: 0.7, freq: 2500 });
    tone({ freq: 160, to: 80, type: 'triangle', dur: 0.2, vol: 0.4 });
  }),
};
