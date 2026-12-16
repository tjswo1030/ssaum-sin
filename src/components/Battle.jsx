import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { Play, Pause, StepForward, FastForward, Gauge } from 'lucide-react';
import Avatar from './Avatar.jsx';
import HpBar from './HpBar.jsx';
import { PLAYER_COLORS, TYPE_FX, MAX_HP } from '../lib/constants.js';
import { sfx } from '../lib/sound.js';

let fxId = 0;

export default function Battle({ fighters, script, onEnd }) {
  const n = fighters.length;
  const turns = script.turns;
  const { winner } = script.verdict;

  const timeline = useMemo(() => {
    const tl = [Array(n).fill(MAX_HP)];
    for (const t of turns) {
      const hp = tl[tl.length - 1].slice();
      hp[t.target] = Math.max(0, hp[t.target] - t.damage);
      tl.push(hp);
    }
    return tl;
  }, [turns, n]);

  const [turn, setTurn] = useState(0);
  const [stage, setStage] = useState('intro'); // intro → pre → typing → impact → (다음 턴) … → ko
  const [introText, setIntroText] = useState('ROUND 1');
  const [chars, setChars] = useState(0);
  const [auto, setAuto] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [fx, setFx] = useState(null);
  const [pops, setPops] = useState([]);
  const shake = useAnimationControls();
  const speedRef = useRef(speed);
  speedRef.current = speed;

  const cur = turns[turn];
  const chars$ = useMemo(() => Array.from(cur.line), [cur]);
  const isLast = turn === turns.length - 1;
  const hp = stage === 'impact' || stage === 'ko' ? timeline[turn + 1] : timeline[turn];
  const ended = useRef(false);

  const finish = useCallback(() => {
    if (ended.current) return;
    ended.current = true;
    onEnd();
  }, [onEnd]);

  const next = useCallback(() => {
    setTurn((t) => Math.min(t + 1, turns.length - 1));
    setChars(0);
    setStage('pre');
  }, [turns.length]);

  const showFx = (text, color, big = false) => {
    const id = ++fxId;
    setFx({ id, text, color, big });
    setTimeout(() => setFx((f) => (f && f.id === id ? null : f)), 1100);
  };

  // 인트로: ROUND 1 → FIGHT!
  useEffect(() => {
    if (stage !== 'intro') return;
    const a = setTimeout(() => {
      setIntroText('FIGHT!');
      sfx.fight();
    }, 1000);
    const b = setTimeout(() => setStage('pre'), 1900);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [stage]);

  // 대사 시작 전: "이의 있음!"은 대사보다 먼저 외쳐요.
  useEffect(() => {
    if (stage !== 'pre') return;
    if (cur.type === 'objection') {
      showFx('이의 있음!', '#ffd400', true);
      sfx.objection();
      shake.start({ x: [0, -8, 8, -4, 0], transition: { duration: 0.3 } });
      const t = setTimeout(() => setStage('typing'), 950 / speedRef.current);
      return () => clearTimeout(t);
    }
    setStage('typing');
  }, [stage, turn]); // eslint-disable-line react-hooks/exhaustive-deps

  // 타이핑 효과
  useEffect(() => {
    if (stage !== 'typing') return;
    if (chars >= chars$.length) {
      setStage('impact');
      return;
    }
    const t = setTimeout(() => {
      setChars((c) => Math.min(chars$.length, c + speedRef.current));
      if (chars % 3 === 0) sfx.blip();
    }, 34);
    return () => clearTimeout(t);
  }, [stage, chars, chars$]);

  // 타격: 게이지 감소, 이펙트, 효과음, 화면 흔들림
  useEffect(() => {
    if (stage !== 'impact') return;
    const dmg = cur.damage;
    const crit = cur.type === 'critical' || dmg >= 22;
    setPops((p) => [...p, { id: ++fxId, target: cur.target, dmg, crit }]);
    if (crit) {
      sfx.critical();
      showFx(TYPE_FX.critical.text, TYPE_FX.critical.color, true);
      shake.start({ x: [0, -18, 16, -12, 10, -6, 3, 0], y: [0, 8, -8, 6, -4, 2, 0], transition: { duration: 0.55 } });
    } else if (cur.type === 'factbomb') {
      sfx.heavy();
      showFx(TYPE_FX.factbomb.text, TYPE_FX.factbomb.color);
      shake.start({ x: [0, -10, 9, -5, 0], transition: { duration: 0.35 } });
    } else if (cur.type === 'rebut') {
      sfx.hit();
      showFx(TYPE_FX.rebut.text, TYPE_FX.rebut.color);
    } else if (dmg > 0) {
      sfx.hit();
    }
  }, [stage, turn]); // eslint-disable-line react-hooks/exhaustive-deps

  // 자동 진행
  useEffect(() => {
    if (stage !== 'impact') return;
    if (isLast) {
      const t = setTimeout(() => setStage('ko'), 1000);
      return () => clearTimeout(t);
    }
    if (!auto) return;
    const t = setTimeout(next, (1100 + chars$.length * 18) / speed);
    return () => clearTimeout(t);
  }, [stage, turn, auto, speed, isLast, next, chars$.length]);

  // K.O.
  useEffect(() => {
    if (stage !== 'ko') return;
    sfx.ko();
    showFx('K.O.!', '#ff3b47', true);
    shake.start({ x: [0, -22, 20, -14, 10, -4, 0], transition: { duration: 0.7 } });
    const t = setTimeout(finish, 2600);
    return () => clearTimeout(t);
  }, [stage]); // eslint-disable-line react-hooks/exhaustive-deps

  const advance = useCallback(() => {
    if (stage === 'intro') setStage('pre');
    else if (stage === 'pre') setStage('typing');
    else if (stage === 'typing') setChars(chars$.length);
    else if (stage === 'impact') {
      if (isLast) setStage('ko');
      else next();
    } else if (stage === 'ko') finish();
  }, [stage, chars$.length, isLast, next, finish]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        e.preventDefault();
        advance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [advance]);

  const speaker = fighters[cur.speaker];
  const sc = PLAYER_COLORS[cur.speaker];
  const showLine = stage !== 'intro';

  const stateOf = (i) => {
    if (hp[i] <= 0) return 'lose';
    if (stage === 'ko' && i === winner) return 'win';
    if ((stage === 'pre' || stage === 'typing') && i === cur.speaker) return 'attack';
    if (stage === 'impact' && i === cur.target && cur.damage > 0) return 'hit';
    return 'idle';
  };

  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] select-none flex-col">
      {/* 멘탈 게이지 */}
      <div className="border-b-[3px] border-black bg-ink px-3 pb-3 pt-2">
        {n === 2 ? (
          <div className="mx-auto grid max-w-4xl grid-cols-[1fr_auto_1fr] items-center gap-3">
            {[0, 1].map((i) => {
              const f = fighters[i];
              const bar = (
                <div key={f.id} className={i === 1 ? 'text-right' : ''}>
                  <div className={`mb-1 flex items-baseline gap-2 ${i === 1 ? 'flex-row-reverse' : ''}`}>
                    <span className="shrink-0 whitespace-nowrap font-display text-lg leading-none" style={{ color: PLAYER_COLORS[i].main }}>
                      {f.name}
                    </span>
                    <span className="truncate text-[12px] text-mute">{f.title}</span>
                  </div>
                  <HpBar hp={hp[i]} color={PLAYER_COLORS[i].main} mirror={i === 1} />
                </div>
              );
              if (i === 1) {
                return [
                  <div key="turn" className="grid size-12 place-items-center rounded-lg border-[3px] border-black bg-panel2 font-display text-lg leading-none tabular-nums sm:size-14 sm:text-xl">
                    {Math.min(turn + 1, turns.length)}
                    <span className="text-[10px] text-mute">/{turns.length}</span>
                  </div>,
                  bar,
                ];
              }
              return bar;
            })}
          </div>
        ) : (
          <div className="mx-auto grid max-w-4xl grid-cols-2 gap-x-4 gap-y-2">
            {fighters.map((f, i) => (
              <div key={f.id}>
                <div className="mb-1 flex items-baseline gap-2">
                  <span className="shrink-0 whitespace-nowrap font-display text-[15px] leading-none" style={{ color: PLAYER_COLORS[i].main }}>
                    {f.name}
                  </span>
                  <span className="truncate text-[11px] text-mute">{f.title}</span>
                </div>
                <HpBar hp={hp[i]} color={PLAYER_COLORS[i].main} compact />
              </div>
            ))}
            <p className="col-span-2 text-center text-[12px] text-mute tabular-nums">
              턴 {Math.min(turn + 1, turns.length)} / {turns.length}
            </p>
          </div>
        )}
      </div>

      {/* 경기장 */}
      <motion.div animate={shake} className="relative flex-1 overflow-hidden" onClick={advance} style={{ minHeight: 250 }}>
        <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, #1d1826 0%, #241d30 60%, ${sc.dark} 100%)` }} />
        <div className="speedlines absolute inset-0 opacity-70" />
        <div className="halftone absolute inset-0" />
        <div className="absolute inset-x-0 bottom-0 h-[22%] border-t-[3px] border-black bg-black/40" />

        {n === 2 ? (
          [0, 1].map((i) => {
            const st = stateOf(i);
            const isSpeaker = (st === 'attack' || st === 'win') && stage !== 'intro';
            return (
              <motion.div
                key={fighters[i].id}
                className={`absolute bottom-[6%] w-[44%] max-w-[300px] ${i === 0 ? 'left-[3%]' : 'right-[3%]'}`}
                animate={
                  st === 'hit'
                    ? { x: [0, i === 0 ? -16 : 16, 0, i === 0 ? -8 : 8, 0], scale: 1 }
                    : { x: isSpeaker ? (i === 0 ? 22 : -22) : 0, scale: isSpeaker ? 1.07 : 1, rotate: st === 'lose' ? (i === 0 ? -10 : 10) : 0, y: st === 'lose' ? 24 : 0 }
                }
                transition={{ duration: st === 'hit' ? 0.4 : 0.25 }}
              >
                <motion.div animate={st === 'idle' ? { y: [0, -4, 0] } : { y: 0 }} transition={st === 'idle' ? { repeat: Infinity, duration: 1.3, delay: i * 0.4 } : { duration: 0.2 }}>
                  <Avatar look={fighters[i].look} color={PLAYER_COLORS[i].main} state={st} flip={i === 1} className={st === 'lose' ? 'grayscale' : ''} />
                </motion.div>
                <DamagePops pops={pops} target={i} />
              </motion.div>
            );
          })
        ) : (
          <div className="absolute inset-x-2 bottom-[6%] grid items-end gap-1" style={{ gridTemplateColumns: `repeat(${n}, minmax(0,1fr))` }}>
            {fighters.map((f, i) => {
              const st = stateOf(i);
              const isSpeaker = st === 'attack' || st === 'win';
              return (
                <motion.div
                  key={f.id}
                  className="relative mx-auto w-full max-w-[200px]"
                  animate={st === 'hit' ? { x: [0, -12, 12, -6, 0] } : { y: isSpeaker ? -18 : st === 'lose' ? 20 : 0, scale: isSpeaker ? 1.1 : 1, rotate: st === 'lose' ? 8 : 0 }}
                  transition={{ duration: st === 'hit' ? 0.4 : 0.25 }}
                >
                  <Avatar look={f.look} color={PLAYER_COLORS[i].main} state={st} flip={i >= n / 2} className={st === 'lose' ? 'grayscale' : ''} />
                  <DamagePops pops={pops} target={i} />
                </motion.div>
              );
            })}
          </div>
        )}

        {/* 인트로 */}
        <AnimatePresence>
          {stage === 'intro' && (
            <motion.div
              key={introText}
              className="pointer-events-none absolute inset-0 grid place-items-center"
              initial={{ scale: 3, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.6, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 16 }}
            >
              <span className={`comic font-display italic ${introText === 'FIGHT!' ? 'text-[84px] text-hot sm:text-[130px]' : 'text-[60px] text-white sm:text-[96px]'}`}>{introText}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 이펙트 텍스트 */}
        <AnimatePresence>
          {fx && (
            <motion.div
              key={fx.id}
              className="pointer-events-none absolute inset-x-0 top-[12%] grid place-items-center"
              initial={{ scale: 3.2, rotate: -14, opacity: 0 }}
              animate={{ scale: 1, rotate: -6, opacity: 1 }}
              exit={{ scale: 1.4, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 14 }}
            >
              <span className={`comic font-display italic ${fx.big ? 'text-[56px] sm:text-[92px]' : 'text-[40px] sm:text-[64px]'}`} style={{ color: fx.color }}>
                {fx.text}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* 대사 상자 */}
      <div className="border-t-[3px] border-black bg-ink px-3 pb-3 pt-4">
        <div className="mx-auto max-w-4xl">
          <button
            onClick={advance}
            className="relative block min-h-[118px] w-full rounded-2xl border-[4px] bg-panel px-4 pb-4 pt-6 text-left shadow-[0_6px_0_#000]"
            style={{ borderColor: showLine ? sc.main : '#3a3247' }}
            aria-label="다음 대사"
          >
            {showLine && (
              <span
                className="absolute -top-4 left-4 flex max-w-[85%] items-baseline gap-2 truncate rounded-lg border-[3px] border-black px-3 py-0.5"
                style={{ background: sc.main }}
              >
                <span className="font-display text-lg leading-tight text-white">{speaker.name}</span>
                <span className="truncate text-[12px] font-bold text-black/70">{speaker.title}</span>
              </span>
            )}
            <span className="block text-[17px] font-medium leading-relaxed sm:text-[19px]">
              {showLine ? chars$.slice(0, chars).join('') : ' '}
              {stage === 'typing' && <span className="ml-0.5 inline-block h-5 w-2 translate-y-1 animate-pulse bg-white/70" />}
            </span>
            {stage === 'impact' && !isLast && <span className="absolute bottom-2 right-3 animate-bounce text-hot">▼</span>}
          </button>

          <div className="mt-3 flex items-center gap-2">
            {stage === 'ko' ? (
              <button onClick={finish} className="press flex-1 rounded-xl border-[3px] border-black bg-hot py-3 font-display text-xl text-ink">
                판결 보러 가기 →
              </button>
            ) : (
              <>
                <CtrlButton onClick={() => setAuto((a) => !a)} active={auto} label={auto ? '자동 재생 중' : '자동 재생'}>
                  {auto ? <Pause size={17} /> : <Play size={17} />}
                  <span className="hidden sm:inline">자동</span>
                </CtrlButton>
                <CtrlButton onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))} active={speed === 2} label={`배속 ${speed}x`}>
                  <Gauge size={17} />
                  {speed}x
                </CtrlButton>
                <CtrlButton onClick={advance} label="다음 대사" className="flex-1">
                  <StepForward size={17} /> 다음
                </CtrlButton>
                <CtrlButton onClick={finish} label="판결로 건너뛰기">
                  <FastForward size={17} />
                  <span className="hidden sm:inline">판결로</span>
                </CtrlButton>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function CtrlButton({ children, onClick, active, label, className = '' }) {
  return (
    <button
      onClick={() => {
        sfx.click();
        onClick();
      }}
      aria-label={label}
      title={label}
      className={`press flex min-h-11 items-center justify-center gap-1.5 rounded-xl border-[3px] border-black px-3 text-[14px] font-bold ${active ? 'bg-hot text-ink' : 'bg-panel2 text-white'} ${className}`}
    >
      {children}
    </button>
  );
}

function DamagePops({ pops, target }) {
  return (
    <AnimatePresence>
      {pops
        .filter((p) => p.target === target)
        .slice(-1)
        .map((p) => (
          <motion.span
            key={p.id}
            className={`comic-sm pointer-events-none absolute left-1/2 top-[8%] -translate-x-1/2 font-display ${p.crit ? 'text-5xl text-p1' : 'text-4xl text-white'}`}
            initial={{ y: 10, opacity: 0, scale: 0.6 }}
            animate={{ y: -40, opacity: [0, 1, 1, 0], scale: 1 }}
            transition={{ duration: 1.1 }}
          >
            {p.dmg > 0 ? `-${p.dmg}` : 'MISS'}
          </motion.span>
        ))}
    </AnimatePresence>
  );
}
