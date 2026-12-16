import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, Bot } from 'lucide-react';
import { Button, Panel, Screen } from './ui.jsx';

const TIPS = [
  'AI가 선수들의 TMI를 뒷조사하는 중…',
  '칭호를 지을 때 웃음을 참는 중…',
  '뻔뻔함 스탯을 측정하는 중…',
  '말투를 성대모사하는 중…',
  '아바타 머리 스타일을 고르는 중…',
  '심판이 의사봉을 닦는 중…',
];

export function Loading({ title = '선수 입장 준비 중', tips = TIPS }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % tips.length), 1400);
    return () => clearInterval(t);
  }, [tips.length]);
  return (
    <div className="grid place-items-center py-20 text-center">
      <div className="mb-6 flex gap-2">
        {[0, 1, 2].map((k) => (
          <motion.span
            key={k}
            className="block size-5 border-[3px] border-black"
            style={{ background: ['#ff3b47', '#ffd400', '#2f86ff'][k] }}
            animate={{ y: [0, -18, 0], rotate: [0, 90, 180] }}
            transition={{ repeat: Infinity, duration: 0.9, delay: k * 0.15 }}
          />
        ))}
      </div>
      <h2 className="font-display text-3xl">{title}</h2>
      <motion.p key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-3 text-mute">
        {tips[i]}
      </motion.p>
    </div>
  );
}

export function ErrorCard({ message, onRetry, onDemo, onBack }) {
  return (
    <Panel className="mx-auto mt-10 max-w-lg p-6 text-center">
      <h2 className="font-display text-2xl text-p1">앗, 경기 준비 중 사고 발생!</h2>
      <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-mute">{message}</p>
      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        <Button onClick={onRetry}>
          <RotateCcw size={18} /> 다시 시도
        </Button>
        <Button variant="dark" onClick={onDemo}>
          <Bot size={18} /> 데모 모드로 진행
        </Button>
      </div>
      {onBack && (
        <button onClick={onBack} className="mt-4 text-[13px] text-mute underline">
          입력 화면으로 돌아가기
        </button>
      )}
    </Panel>
  );
}

export default function Generating({ error, onRetry, onDemo, onBack }) {
  return <Screen className="pt-6">{error ? <ErrorCard message={error} onRetry={onRetry} onDemo={onDemo} onBack={onBack} /> : <Loading />}</Screen>;
}
