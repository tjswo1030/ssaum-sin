import { ChevronLeft, Sparkles, Swords } from 'lucide-react';
import { Button, Panel, Screen, SectionTitle } from './ui.jsx';
import { PLAYER_COLORS } from '../lib/constants.js';
import { SAMPLE_PLAYERS } from '../lib/mock.js';

export default function PlayerSetup({ config, players, setPlayers, onBack, onSubmit }) {
  const update = (i, patch) => setPlayers((ps) => ps.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const valid = players.every((p) => p.name.trim() && p.claim.trim());
  const fillSample = () => setPlayers((ps) => ps.map((p, i) => ({ ...p, ...SAMPLE_PLAYERS[i] })));

  return (
    <Screen className="pt-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <SectionTitle sub={`안건: ${config.topic}`}>선수 등록</SectionTitle>
        <button onClick={fillSample} className="flex items-center gap-1.5 rounded-full border-2 border-line px-3 py-2 text-[13px] font-bold text-mute hover:border-hot hover:text-white">
          <Sparkles size={15} /> 예시로 채우기
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) onSubmit();
        }}
      >
        <div className="grid gap-4 md:grid-cols-2">
          {players.map((p, i) => {
            const c = PLAYER_COLORS[i];
            return (
              <Panel key={p.id} className="overflow-hidden">
                <div className="flex items-center gap-2 border-b-[3px] border-black px-4 py-2" style={{ background: c.main }}>
                  <span className="comic-sm font-display text-2xl text-white">{c.tag}</span>
                  <span className="truncate font-bold text-black/70">{p.name || `${i + 1}번 선수`}</span>
                </div>
                <div className="grid gap-3 p-4">
                  <label className="grid gap-1.5">
                    <span className="text-sm font-bold">이름 (닉네임)</span>
                    <input className="field" maxLength={12} placeholder="예) 민수" value={p.name} onChange={(e) => update(i, { name: e.target.value })} />
                  </label>
                  <label className="grid gap-1.5">
                    <span className="text-sm font-bold">나의 핵심 주장</span>
                    <textarea className="field min-h-20" maxLength={120} placeholder="예) 술값은 많이 마신 사람이 더 내는 게 맞다" value={p.claim} onChange={(e) => update(i, { claim: e.target.value })} />
                  </label>
                  <label className="grid gap-1.5">
                    <span className="text-sm font-bold">
                      배경 정보 & TMI <span className="font-normal text-mute">(선택)</span>
                    </span>
                    <textarea
                      className="field min-h-24"
                      maxLength={300}
                      placeholder="나이, 학교, 군대, 성격, 억울한 사연, 근거 등 자유롭게! 많이 쓸수록 캐릭터가 살아나요."
                      value={p.bio}
                      onChange={(e) => update(i, { bio: e.target.value })}
                    />
                  </label>
                </div>
              </Panel>
            );
          })}
        </div>

        <div className="sticky bottom-0 -mx-4 mt-6 flex gap-3 border-t-[3px] border-black bg-ink/95 px-4 py-3 backdrop-blur">
          <Button variant="dark" onClick={onBack} aria-label="뒤로">
            <ChevronLeft size={20} />
          </Button>
          <Button type="submit" className="flex-1 py-3 text-lg" disabled={!valid}>
            <Swords size={20} /> AI 캐릭터 생성
          </Button>
        </div>
        {!valid && <p className="mt-2 text-center text-[13px] text-mute">모든 선수의 이름과 주장을 적어 주세요.</p>}
      </form>
    </Screen>
  );
}
