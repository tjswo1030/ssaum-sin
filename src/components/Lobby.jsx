import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Users, Gavel, Zap, Flame, ChevronRight } from 'lucide-react';
import Avatar from './Avatar.jsx';
import { Button, Panel, Screen } from './ui.jsx';
import { MOODS, TOPIC_EXAMPLES, PLAYER_COLORS } from '../lib/constants.js';
import { normalizeLook } from '../lib/avatar.js';
import { makeRng } from '../lib/text.js';
import { sfx } from '../lib/sound.js';

const MOOD_ICON = { court: Gavel, factbomb: Zap, chaos: Flame };

export default function Lobby({ config, setConfig, onNext }) {
  const heroes = useMemo(() => {
    const r = makeRng(Date.now() % 100000);
    return [
      normalizeLook({ hat: 'headband', brows: 'angry', mouth: 'smirk', outfit: 'tank' }, r),
      normalizeLook({ glasses: 'square', eyes: 'sharp', outfit: 'suit', hat: 'none' }, r),
    ];
  }, []);
  const ready = config.topic.trim().length >= 2;

  return (
    <Screen>
      <section className="relative -mx-4 mb-6 overflow-hidden border-b-[3px] border-black px-4 pb-6 pt-6 sm:pt-10">
        <div className="absolute inset-0 grid grid-cols-2">
          <div className="bg-p1" />
          <div className="bg-p2" />
        </div>
        <div className="speedlines absolute inset-0" />
        <div className="halftone absolute inset-0 opacity-60" />
        <div className="relative mx-auto grid max-w-5xl grid-cols-[1fr_auto_1fr] items-end gap-2">
          <motion.div animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 1.6 }}>
            <Avatar look={heroes[0]} color={PLAYER_COLORS[0].main} state="attack" className="mx-auto w-full max-w-[220px]" />
          </motion.div>
          <div className="pb-6 text-center">
            <motion.h1
              initial={{ scale: 2.2, rotate: -8, opacity: 0 }}
              animate={{ scale: 1, rotate: -4, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 14 }}
              className="comic font-display text-[52px] leading-[1.02] text-white sm:text-[84px]"
            >
              싸움의
              <br />
              <span className="text-hot">신</span>
            </motion.h1>
            <p className="comic-sm mt-3 font-display text-[15px] text-white sm:text-xl">AI 말싸움 배틀 아레나</p>
          </div>
          <motion.div animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 1.6, delay: 0.8 }}>
            <Avatar look={heroes[1]} color={PLAYER_COLORS[1].main} state="attack" flip className="mx-auto w-full max-w-[220px]" />
          </motion.div>
        </div>
        <p className="relative mx-auto mt-2 max-w-md rounded-full border-[3px] border-black bg-ink px-4 py-2 text-center text-[15px] font-bold">
          의견이 갈렸다고요? 싸우지 말고, AI한테 대신 싸우게 하세요.
        </p>
      </section>

      <div className="grid gap-5 lg:grid-cols-[1fr_1.3fr]">
        <Panel className="p-5">
          <h2 className="mb-3 flex items-center gap-2 font-display text-xl">
            <Users size={20} /> 몇 명이 붙나요?
          </h2>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="플레이어 수">
            {[2, 3, 4].map((n) => (
              <button
                key={n}
                role="radio"
                aria-checked={config.count === n}
                onClick={() => {
                  sfx.select();
                  setConfig((c) => ({ ...c, count: n }));
                }}
                className={`press rounded-xl border-[3px] border-black py-3 font-display text-2xl ${config.count === n ? 'bg-hot text-ink' : 'bg-panel2 text-white'}`}
              >
                {n}명
              </button>
            ))}
          </div>

          <h2 className="mb-3 mt-6 font-display text-xl">배틀 분위기</h2>
          <div className="grid gap-2" role="radiogroup" aria-label="배틀 분위기">
            {MOODS.map((m) => {
              const Icon = MOOD_ICON[m.id];
              const on = config.mood === m.id;
              return (
                <button
                  key={m.id}
                  role="radio"
                  aria-checked={on}
                  onClick={() => {
                    sfx.select();
                    setConfig((c) => ({ ...c, mood: m.id }));
                  }}
                  className={`flex items-center gap-3 rounded-xl border-[3px] p-3 text-left transition-colors ${on ? 'border-hot bg-hot/10' : 'border-line hover:border-mute'}`}
                >
                  <span className={`grid size-10 shrink-0 place-items-center rounded-lg border-2 border-black ${on ? 'bg-hot text-ink' : 'bg-panel2'}`}>
                    <Icon size={20} />
                  </span>
                  <span>
                    <span className="block font-bold">{m.label}</span>
                    <span className="block text-[13px] text-mute">{m.desc}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </Panel>

        <Panel className="flex flex-col p-5">
          <h2 className="mb-1 font-display text-xl">오늘의 안건</h2>
          <p className="mb-3 text-[14px] text-mute">무엇 때문에 싸우고 있나요? 구체적일수록 재밌어요.</p>
          <textarea
            className="field min-h-28 text-[17px]"
            maxLength={120}
            placeholder="예) 어제 술값, 왜 민수가 더 내야 하는가?"
            value={config.topic}
            onChange={(e) => setConfig((c) => ({ ...c, topic: e.target.value }))}
          />
          <div className="mt-3 flex flex-wrap gap-2">
            {TOPIC_EXAMPLES.map((t) => (
              <button
                key={t}
                onClick={() => {
                  sfx.click();
                  setConfig((c) => ({ ...c, topic: t }));
                }}
                className="rounded-full border-2 border-line px-3 py-1.5 text-[13px] text-mute hover:border-hot hover:text-white"
              >
                {t}
              </button>
            ))}
          </div>
          <div className="flex-1" />
          <Button className="mt-6 w-full py-4 text-lg" disabled={!ready} onClick={onNext}>
            선수 등록하러 가기 <ChevronRight size={20} />
          </Button>
        </Panel>
      </div>
    </Screen>
  );
}
