import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Trophy, Gavel, Quote, RotateCcw, Copy, Image as ImageIcon, Home, Share2, Download, X, Check, Dices } from 'lucide-react';
import Avatar from './Avatar.jsx';
import { Button, Panel, Screen } from './ui.jsx';
import { PLAYER_COLORS } from '../lib/constants.js';
import { sfx } from '../lib/sound.js';
import { resultText, copyText, renderResultImage, saveBlob, canShareFiles, shareBlob } from '../lib/share.js';

export default function Result({ fighters, script, config, onRematch, onHome }) {
  const v = script.verdict;
  const W = fighters[v.winner];
  const L = fighters[v.loser];
  const n = fighters.length;
  const [toast, setToast] = useState('');
  const [image, setImage] = useState(null);
  const [busy, setBusy] = useState(false);
  const [penaltyIdx, setPenaltyIdx] = useState(0);
  const text = useMemo(() => resultText({ config, fighters, script }), [config, fighters, script]);
  const mvp = fighters[v.mvpQuote.speaker];

  useEffect(() => {
    sfx.gavel();
    const a = setTimeout(sfx.gavel, 260);
    const b = setTimeout(sfx.gavel, 520);
    const c = setTimeout(sfx.win, 1000);
    const d = setTimeout(sfx.lose, 2300);
    return () => [a, b, c, d].forEach(clearTimeout);
  }, []);

  const flash = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2200);
  };

  const onCopy = async () => flash((await copyText(text)) ? '판결문을 복사했어요. 단톡방에 붙여 넣어 보세요!' : '복사하지 못했어요. 길게 눌러 직접 복사해 주세요.');

  const onImage = async () => {
    setBusy(true);
    try {
      const blob = await renderResultImage({ config, fighters, script });
      setImage({ blob, url: URL.createObjectURL(blob) });
    } catch {
      flash('이미지를 만들지 못했어요.');
    } finally {
      setBusy(false);
    }
  };

  const rollPenalty = () => {
    sfx.select();
    setPenaltyIdx((i) => (i + 1) % v.penalties.length);
  };

  return (
    <Screen className="pt-6">
      <motion.div className="mb-5 text-center" initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
        <motion.div
          className="mx-auto mb-2 grid size-14 place-items-center rounded-full border-[3px] border-black bg-hot text-ink"
          animate={{ rotate: [0, -35, 0, -35, 0, -35, 0] }}
          transition={{ duration: 0.8 }}
        >
          <Gavel size={28} />
        </motion.div>
        <h1 className="comic font-display text-[44px] leading-none text-white sm:text-6xl">최종 판결</h1>
        <p className="mx-auto mt-3 max-w-2xl text-[15px] text-mute">안건: {config.topic}</p>
      </motion.div>

      {/* 승자와 패자 */}
      <div className="grid gap-4 md:grid-cols-[1.4fr_1fr]">
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.3, type: 'spring', stiffness: 200, damping: 15 }}>
          <Panel className="relative h-full overflow-hidden">
            <div className="absolute inset-0" style={{ background: PLAYER_COLORS[v.winner].main }} />
            <div className="speedlines absolute inset-0" />
            <div className="halftone absolute inset-0 opacity-60" />
            <Confetti />
            <div className="relative grid grid-cols-[1fr_1.1fr] items-end gap-2 p-4">
              <div className="pb-3">
                <p className="comic-sm flex items-center gap-2 font-display text-2xl text-hot">
                  <Trophy size={26} /> WINNER
                </p>
                <p className="comic mt-1 font-display text-[44px] leading-none text-white sm:text-6xl">{W.name}</p>
                <p className="mt-2 inline-block rounded-lg border-[3px] border-black bg-ink px-2 py-1 font-display text-[15px] text-hot">“{W.title}”</p>
              </div>
              <motion.div animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 1 }}>
                <Avatar look={{ ...W.look, hat: 'crown' }} color={PLAYER_COLORS[v.winner].main} state="win" flip />
              </motion.div>
            </div>
          </Panel>
        </motion.div>

        <motion.div initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.6 }}>
          <Panel className="relative h-full overflow-hidden p-4">
            <div className="grid grid-cols-[1fr_1fr] items-center gap-2">
              <div className="relative">
                <Avatar look={L.look} color={PLAYER_COLORS[v.loser].main} state="lose" className="grayscale" />
                <motion.span
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-lg border-[5px] border-p1 bg-ink/40 px-3 font-display text-4xl text-p1"
                  initial={{ scale: 3, rotate: -40, opacity: 0 }}
                  animate={{ scale: 1, rotate: -18, opacity: 1 }}
                  transition={{ delay: 1, type: 'spring', stiffness: 400, damping: 12 }}
                >
                  패배
                </motion.span>
              </div>
              <div>
                <p className="font-display text-lg text-mute">LOSER</p>
                <p className="font-display text-3xl leading-tight">{L.name}</p>
                <p className="mt-1 text-[13px] text-mute">“{L.title}”</p>
                <p className="mt-2 text-[13px] text-mute">멘탈 게이지 0으로 K.O.</p>
              </div>
            </div>
          </Panel>
        </motion.div>
      </div>

      {n > 2 && (
        <Panel className="mt-4 p-4">
          <h2 className="mb-3 font-display text-xl">최종 순위</h2>
          <ol className="grid gap-2 sm:grid-cols-2">
            {v.ranking.map((idx, r) => {
              const f = fighters[idx];
              return (
                <li key={f.id} className="flex items-center gap-3 rounded-xl bg-black/30 p-2">
                  <span className="w-10 text-center font-display text-2xl" style={{ color: r === 0 ? '#ffd400' : r === n - 1 ? '#ff3b47' : '#a79fb5' }}>
                    {r + 1}위
                  </span>
                  <Avatar look={f.look} color={PLAYER_COLORS[idx].main} state={r === 0 ? 'win' : r === n - 1 ? 'lose' : 'idle'} className="w-12 shrink-0" />
                  <span className="min-w-0">
                    <span className="block truncate font-bold">{f.name}</span>
                    <span className="block truncate text-[12px] text-mute">{f.title}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        </Panel>
      )}

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Panel className="p-5 md:col-span-2">
          <h2 className="mb-2 flex items-center gap-2 font-display text-xl text-hot">
            <Gavel size={20} /> 판결 이유
          </h2>
          <p className="text-[16px] leading-relaxed">{v.reason}</p>
          <p className="mt-3 text-[14px] font-bold text-mute">심판: {v.judgeComment}</p>
        </Panel>

        <Panel className="relative overflow-hidden p-5">
          <h2 className="mb-3 flex items-center gap-2 font-display text-xl text-p1">
            <Quote size={20} /> 오늘의 명대사
          </h2>
          <blockquote className="font-display text-[22px] leading-snug">“{v.mvpQuote.line}”</blockquote>
          <p className="mt-3 flex items-center gap-2 text-[14px] text-mute">
            <Avatar look={mvp.look} color={PLAYER_COLORS[v.mvpQuote.speaker].main} className="w-8" />
            {mvp.name} · {mvp.title}
          </p>
        </Panel>

        <Panel className="p-5">
          <h2 className="mb-1 font-display text-xl text-p2">{L.name}의 벌칙</h2>
          <p className="mb-3 text-[13px] text-mute">AI 심판 추천 벌칙이에요. 마음에 안 들면 다시 뽑기!</p>
          <AnimatePresence mode="wait">
            <motion.p
              key={penaltyIdx}
              className="rounded-xl border-[3px] border-black bg-p2 px-4 py-3 font-display text-[20px] leading-snug text-white"
              initial={{ rotateX: 90, opacity: 0 }}
              animate={{ rotateX: 0, opacity: 1 }}
              exit={{ rotateX: -90, opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              {v.penalties[penaltyIdx]}
            </motion.p>
          </AnimatePresence>
          {v.penalties.length > 1 && (
            <button onClick={rollPenalty} className="mt-3 flex items-center gap-1.5 text-[14px] font-bold text-mute hover:text-white">
              <Dices size={16} /> 다른 벌칙 뽑기 ({penaltyIdx + 1}/{v.penalties.length})
            </button>
          )}
        </Panel>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Button className="py-4 text-lg" onClick={onRematch}>
          <RotateCcw size={20} /> 다시 붙기
        </Button>
        <Button variant="dark" className="py-4 text-lg" onClick={onHome}>
          <Home size={20} /> 새 안건으로
        </Button>
        <Button variant="blue" onClick={onCopy}>
          <Copy size={18} /> 결과 텍스트 복사
        </Button>
        <Button variant="red" onClick={onImage} disabled={busy}>
          <ImageIcon size={18} /> {busy ? '판결문 그리는 중…' : '판결문 이미지 만들기'}
        </Button>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div
            className="fixed inset-x-4 bottom-6 z-50 mx-auto flex max-w-md items-center gap-2 rounded-xl border-[3px] border-black bg-hot px-4 py-3 font-bold text-ink"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            role="status"
          >
            <Check size={18} /> {toast}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>{image && <ImageModal image={image} text={text} onClose={() => setImage(null)} flash={flash} />}</AnimatePresence>
    </Screen>
  );
}

function ImageModal({ image, text, onClose, flash }) {
  const shareable = useMemo(() => canShareFiles(image.blob), [image]);
  useEffect(() => () => URL.revokeObjectURL(image.url), [image]);
  return (
    <motion.div className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="판결문 이미지"
        className="grid max-h-[94dvh] w-full max-w-sm gap-3 overflow-y-auto rounded-2xl border-[3px] border-black bg-panel p-4"
        initial={{ scale: 0.9 }}
        animate={{ scale: 1 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl">판결문 이미지</h2>
          <button onClick={onClose} className="grid size-10 place-items-center rounded-full border-2 border-line" aria-label="닫기">
            <X size={18} />
          </button>
        </div>
        <img src={image.url} alt="최종 판결문" className="w-full rounded-lg border-2 border-black" />
        <p className="text-center text-[12px] text-mute">휴대폰에서는 이미지를 길게 눌러 저장할 수도 있어요.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          <Button
            onClick={async () => {
              const ok = await saveBlob(image.blob, '싸움의신-판결.png');
              flash(ok ? '이미지를 저장했어요.' : '저장하지 못했어요. 이미지를 길게 눌러 저장해 주세요.');
            }}
          >
            <Download size={18} /> 저장
          </Button>
          {shareable && (
            <Button
              variant="blue"
              onClick={async () => {
                try {
                  await shareBlob(image.blob, text);
                } catch {
                  /* 사용자가 공유를 취소했어요 */
                }
              }}
            >
              <Share2 size={18} /> 공유
            </Button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

function Confetti() {
  const bits = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 1.2,
        dur: 1.8 + Math.random() * 1.6,
        color: ['#ffd400', '#ffffff', '#120f18', '#2f86ff', '#ff3b47'][i % 5],
        rot: Math.random() * 360,
      })),
    [],
  );
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {bits.map((b, i) => (
        <motion.span
          key={i}
          className="absolute top-0 block h-3 w-2"
          style={{ left: `${b.left}%`, background: b.color }}
          initial={{ y: -20, rotate: b.rot }}
          animate={{ y: 420, rotate: b.rot + 540 }}
          transition={{ duration: b.dur, delay: b.delay, repeat: Infinity, ease: 'linear' }}
        />
      ))}
    </div>
  );
}
