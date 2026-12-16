import { motion } from 'framer-motion';
import { X, KeyRound, Check } from 'lucide-react';
import { PROVIDERS, hasFreeAI } from '../lib/ai.js';
import { Button } from './ui.jsx';

const ORDER = ['auto', 'server', 'mock', 'builtin', 'anthropic', 'openai', 'gemini'];
const DESC = {
  auto: '쓸 수 있는 AI를 알아서 골라요. 아무것도 없으면 데모 모드로 해요.',
  server: '이 사이트에 연결된 무료 AI(Gemini)예요. 키가 필요 없고, 하루 사용량을 다 쓰면 자동으로 데모 모드로 바뀌어요.',
  mock: '키 없이 바로! 입력한 내용을 반영한 미리 짜인 대사로 싸워요.',
  builtin: 'Claude 아티팩트에서 열었을 때만 쓸 수 있어요. 키가 필요 없어요.',
  anthropic: '내 Anthropic API 키로 Claude가 캐릭터와 대본을 써요.',
  openai: '내 OpenAI API 키로 생성해요.',
  gemini: '내 Google AI Studio 키로 생성해요.',
};

export default function SettingsModal({ settings, setSettings, builtinAvailable, onClose }) {
  const set = (patch) => setSettings((s) => ({ ...s, ...patch }));
  const p = PROVIDERS[settings.provider];
  return (
    <motion.div
      className="fixed inset-0 z-50 grid place-items-end bg-black/70 p-0 sm:place-items-center sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="AI 설정"
        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border-[3px] border-black bg-panel p-5 sm:max-w-lg sm:rounded-3xl"
        initial={{ y: 40 }}
        animate={{ y: 0 }}
        exit={{ y: 40 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-2xl">AI 설정</h2>
          <button onClick={onClose} className="grid size-10 place-items-center rounded-full border-2 border-line" aria-label="닫기">
            <X size={18} />
          </button>
        </div>

        <div className="grid gap-2">
          {ORDER.map((id) => {
            const label = id === 'auto' ? '자동' : PROVIDERS[id].label;
            const disabled = (id === 'builtin' && !builtinAvailable) || (id === 'server' && !hasFreeAI());
            const on = settings.provider === id;
            return (
              <button
                key={id}
                disabled={disabled}
                onClick={() => set({ provider: id })}
                className={`flex items-start gap-3 rounded-xl border-[3px] p-3 text-left disabled:opacity-40 ${on ? 'border-hot bg-hot/10' : 'border-line'}`}
              >
                <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 ${on ? 'border-hot bg-hot text-ink' : 'border-line'}`}>
                  {on && <Check size={13} strokeWidth={3} />}
                </span>
                <span>
                  <span className="block font-bold">
                    {label}
                    {((id === 'builtin' && builtinAvailable) || (id === 'server' && hasFreeAI() && !builtinAvailable)) && <span className="ml-2 rounded bg-hot px-1.5 py-0.5 text-[11px] text-ink">추천</span>}
                  </span>
                  <span className="block text-[13px] text-mute">{disabled ? '지금 화면에서는 쓸 수 없어요.' : DESC[id]}</span>
                </span>
              </button>
            );
          })}
        </div>

        {p?.needsKey && (
          <div className="mt-4 grid gap-3 rounded-xl border-2 border-line p-3">
            <label className="grid gap-1.5">
              <span className="flex items-center gap-1.5 text-sm font-bold">
                <KeyRound size={15} /> {p.label} API 키
              </span>
              <input
                className="field"
                type="password"
                autoComplete="off"
                placeholder={p.keyHint}
                value={settings.keys[settings.provider] || ''}
                onChange={(e) => set({ keys: { ...settings.keys, [settings.provider]: e.target.value } })}
              />
            </label>
            <label className="grid gap-1.5">
              <span className="text-sm font-bold">모델 이름</span>
              <input
                className="field"
                placeholder={p.defaultModel}
                value={settings.models[settings.provider] || ''}
                onChange={(e) => set({ models: { ...settings.models, [settings.provider]: e.target.value } })}
              />
              <span className="text-[12px] text-mute">비워 두면 {p.defaultModel}을(를) 써요.</span>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="size-5 accent-[#ffd400]" checked={settings.remember} onChange={(e) => set({ remember: e.target.checked })} />
              이 기기에 키 기억하기
            </label>
            <p className="text-[12px] leading-relaxed text-mute">
              키는 이 브라우저에서 {p.label} 서버로만 바로 전송되고, 다른 서버를 거치지 않아요. 공용 기기라면 "기억하기"를 끄세요. 키가 없거나 틀리면 데모 모드로 바꿔 진행할 수 있어요.
            </p>
          </div>
        )}

        <Button className="mt-5 w-full" onClick={onClose}>
          확인
        </Button>
      </motion.div>
    </motion.div>
  );
}
