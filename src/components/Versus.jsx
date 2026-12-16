import { motion } from 'framer-motion';
import { ChevronLeft, MessageSquareQuote } from 'lucide-react';
import Avatar from './Avatar.jsx';
import StatBars from './StatBars.jsx';
import { Button, Panel, Screen } from './ui.jsx';
import { ErrorCard, Loading } from './Generating.jsx';
import { PLAYER_COLORS, MOODS } from '../lib/constants.js';

function FighterCard({ f, i }) {
  const c = PLAYER_COLORS[i];
  return (
    <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + i * 0.12 }}>
      <Panel className="h-full overflow-hidden">
        <div className="flex items-baseline gap-2 border-b-[3px] border-black px-4 py-2" style={{ background: c.main }}>
          <span className="comic-sm font-display text-xl text-white">{c.tag}</span>
          <span className="truncate font-display text-xl text-black">{f.name}</span>
        </div>
        <div className="grid gap-3 p-4">
          <p className="font-display text-[22px] leading-tight" style={{ color: c.main }}>
            “{f.title}”
          </p>
          <dl className="grid gap-1 text-[14px] leading-relaxed">
            <div>
              <dt className="inline font-bold text-mute">성격 </dt>
              <dd className="inline">{f.personality}</dd>
            </div>
            <div>
              <dt className="inline font-bold text-mute">말투 </dt>
              <dd className="inline">{f.speech}</dd>
            </div>
          </dl>
          <p className="flex items-start gap-2 rounded-xl bg-black/40 px-3 py-2 text-[14px] font-bold">
            <MessageSquareQuote size={16} className="mt-0.5 shrink-0" style={{ color: c.main }} />
            {f.catchphrase}
          </p>
          <StatBars stats={f.stats} color={c.main} delay={0.7 + i * 0.12} />
        </div>
      </Panel>
    </motion.div>
  );
}

export default function Versus({ fighters, config, round, scriptState, waiting, onFight, onRetryScript, onDemo, onBack }) {
  const n = fighters.length;
  const mood = MOODS.find((m) => m.id === config.mood);

  if (waiting && scriptState.error) {
    return (
      <Screen className="pt-6">
        <ErrorCard message={scriptState.error} onRetry={onRetryScript} onDemo={onDemo} />
      </Screen>
    );
  }
  if (waiting) {
    return (
      <Screen className="pt-6">
        <Loading title="심판이 대본을 검토 중" tips={['선수들이 몸을 푸는 중…', '첫 마디를 고르는 중…', '팩트를 장전하는 중…', '심판이 호루라기를 무는 중…']} />
      </Screen>
    );
  }

  return (
    <Screen className="pt-0">
      <section className="relative -mx-4 overflow-hidden border-b-[3px] border-black">
        {n === 2 ? (
          <div className="absolute inset-0">
            {[0, 1].map((i) => (
              <motion.div
                key={i}
                className="absolute inset-0"
                style={{
                  background: PLAYER_COLORS[i].main,
                  clipPath: i === 0 ? 'polygon(0 0,57% 0,43% 100%,0 100%)' : 'polygon(57% 0,100% 0,100% 100%,43% 100%)',
                }}
                initial={{ x: i === 0 ? '-100%' : '100%' }}
                animate={{ x: 0 }}
                transition={{ type: 'spring', stiffness: 120, damping: 18 }}
              />
            ))}
          </div>
        ) : (
          <div className="absolute inset-0 flex">
            {fighters.map((_, i) => (
              <motion.div
                key={i}
                className="flex-1"
                style={{ background: PLAYER_COLORS[i].main }}
                initial={{ y: i % 2 ? '100%' : '-100%' }}
                animate={{ y: 0 }}
                transition={{ type: 'spring', stiffness: 120, damping: 18, delay: i * 0.05 }}
              />
            ))}
          </div>
        )}
        <div className="speedlines absolute inset-0" />
        <div className="halftone absolute inset-0 opacity-50" />
        <div className="relative px-4 pt-4 text-center">
          <span className="inline-block rounded-full border-[3px] border-black bg-ink px-4 py-1.5 text-[13px] font-bold">
            {round > 1 ? `재대결 ${round}라운드 · ` : ''}
            {mood?.label}
          </span>
          <p className="comic-sm mx-auto mt-2 max-w-2xl font-display text-[19px] leading-snug text-white sm:text-2xl">{config.topic}</p>
        </div>
        <div className={`relative mx-auto grid max-w-4xl items-end ${n === 2 ? 'grid-cols-[1fr_auto_1fr]' : n === 3 ? 'grid-cols-3' : 'grid-cols-4'} gap-1 px-2 pt-2`}>
          {fighters.map((f, i) => {
            const flip = i >= n / 2;
            const el = (
              <motion.div
                key={f.id}
                className="text-center"
                initial={{ x: flip ? 200 : -200, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 160, damping: 16, delay: 0.15 + i * 0.1 }}
              >
                <motion.div animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 1.4, delay: i * 0.3 }}>
                  <Avatar look={f.look} color={PLAYER_COLORS[i].main} flip={flip} className={`mx-auto w-full ${n === 2 ? 'max-w-[240px]' : 'max-w-[170px]'}`} />
                </motion.div>
                <p className="comic-sm -mt-3 truncate pb-1 font-display text-[22px] text-white sm:text-3xl">{f.name}</p>
              </motion.div>
            );
            if (n === 2 && i === 1) {
              return [
                <motion.div
                  key="vs"
                  className="comic self-center font-display text-[64px] italic text-hot sm:text-[110px]"
                  initial={{ scale: 4, opacity: 0, rotate: -20 }}
                  animate={{ scale: 1, opacity: 1, rotate: -8 }}
                  transition={{ delay: 0.45, type: 'spring', stiffness: 300, damping: 12 }}
                >
                  VS
                </motion.div>,
                el,
              ];
            }
            return el;
          })}
        </div>
        {n > 2 && (
          <motion.p
            className="comic relative pb-3 pt-2 text-center font-display text-[40px] italic text-hot sm:text-6xl"
            initial={{ scale: 3, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.5, type: 'spring', stiffness: 300, damping: 12 }}
          >
            {n}파전 난투!
          </motion.p>
        )}
      </section>

      <div className={`mt-5 grid gap-4 ${n === 2 ? 'md:grid-cols-2' : 'sm:grid-cols-2'}`}>
        {fighters.map((f, i) => (
          <FighterCard key={f.id} f={f} i={i} />
        ))}
      </div>

      <div className="sticky bottom-0 -mx-4 mt-6 border-t-[3px] border-black bg-ink/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <Button variant="dark" onClick={onBack} aria-label="선수 정보 수정">
            <ChevronLeft size={20} />
          </Button>
          <motion.button
            onClick={onFight}
            className="press flex-1 rounded-2xl border-[3px] border-black bg-hot py-3 font-display text-[34px] italic leading-none text-ink sm:text-[40px]"
            animate={{ scale: [1, 1.04, 1] }}
            transition={{ repeat: Infinity, duration: 0.9 }}
          >
            🔥 FIGHT!
          </motion.button>
        </div>
        <p className="mt-1.5 text-center text-[12px] text-mute">
          {scriptState.error ? '대본 준비 중 문제가 생겼어요. FIGHT를 누르면 다시 시도할 수 있어요.' : scriptState.script ? '대본 준비 완료! 소리를 켜면 더 재밌어요.' : '심판이 대본을 쓰는 중이에요…'}
        </p>
      </div>
    </Screen>
  );
}
