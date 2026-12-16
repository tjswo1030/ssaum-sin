import { Settings, Volume2, VolumeX, Bot } from 'lucide-react';

export default function Header({ engine, muted, onToggleMute, onOpenSettings, onHome }) {
  const real = engine.kind !== 'mock';
  return (
    <header className="sticky top-0 z-40 border-b-[3px] border-black bg-ink/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-2 px-4">
        <button onClick={onHome} className="flex items-baseline gap-2 rounded-lg" aria-label="처음 화면으로">
          <span className="font-display text-[22px] leading-none">
            <span className="text-p1">싸움</span>
            <span className="text-white">의 </span>
            <span className="text-p2">신</span>
          </span>
          <span className="hidden text-xs font-bold text-mute sm:inline">AI 말싸움 배틀 아레나</span>
        </button>
        <div className="flex-1" />
        <button
          onClick={onOpenSettings}
          className={`flex min-h-9 items-center gap-1.5 rounded-full border-2 px-3 text-[13px] font-bold ${real ? 'border-hot text-hot' : 'border-line text-mute'}`}
          title={engine.note || ''}
        >
          <Bot size={15} />
          <span className="max-w-[7.5rem] truncate">{engine.label}</span>
        </button>
        <button onClick={onToggleMute} className="grid size-10 place-items-center rounded-full border-2 border-line" aria-label={muted ? '소리 켜기' : '소리 끄기'}>
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
        <button onClick={onOpenSettings} className="grid size-10 place-items-center rounded-full border-2 border-line" aria-label="설정">
          <Settings size={18} />
        </button>
        <claude-share></claude-share>
      </div>
    </header>
  );
}
