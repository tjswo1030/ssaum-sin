import { MAX_HP } from '../lib/constants.js';

// 격투 게임식 멘탈 게이지: 앞 막대는 바로 줄고, 흰 잔상 막대가 늦게 따라와요.
export default function HpBar({ hp, color, mirror = false, compact = false }) {
  const pct = Math.max(0, Math.min(100, (hp / MAX_HP) * 100));
  const fill = pct > 50 ? '#ffd400' : pct > 25 ? '#ff9a1a' : '#ff3b47';
  const side = mirror ? { right: 0 } : { left: 0 };
  return (
    <div
      className={`relative w-full overflow-hidden border-[3px] border-black bg-[#2a0d12] ${compact ? 'h-3.5' : 'h-5 sm:h-6'}`}
      style={{ transform: `skewX(${mirror ? 18 : -18}deg)`, boxShadow: `0 0 0 2px ${color}` }}
      role="meter"
      aria-valuemin={0}
      aria-valuemax={MAX_HP}
      aria-valuenow={hp}
      aria-label="멘탈 게이지"
    >
      <div className="absolute inset-y-0 bg-white/85 transition-[width] duration-[900ms] delay-300 ease-out" style={{ ...side, width: `${pct}%` }} />
      <div className="absolute inset-y-0 transition-[width] duration-300 ease-out" style={{ ...side, width: `${pct}%`, background: fill }} />
      <div className="absolute inset-x-0 top-0 h-1/3 bg-white/25" />
    </div>
  );
}
