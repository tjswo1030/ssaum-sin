import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Info } from 'lucide-react';
import Header from './components/Header.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import Lobby from './components/Lobby.jsx';
import PlayerSetup from './components/PlayerSetup.jsx';
import Generating from './components/Generating.jsx';
import Versus from './components/Versus.jsx';
import Battle from './components/Battle.jsx';
import Result from './components/Result.jsx';
import { useSettings, useBuiltinClaude } from './lib/settings.js';
import { resolveEngine, createFighters, createBattle } from './lib/engine.js';
import { initAudio, setMuted } from './lib/sound.js';

const DEMO = { kind: 'mock', label: '데모 모드' };
let pid = 0;
const newPlayer = () => ({ id: `p${++pid}-${Date.now().toString(36)}`, name: '', claim: '', bio: '' });

export default function App() {
  const [settings, setSettings] = useSettings();
  const sample = useBuiltinClaude();
  const engine = useMemo(() => resolveEngine(settings, sample), [settings, sample]);
  const [showSettings, setShowSettings] = useState(false);

  const [phase, setPhase] = useState('lobby'); // lobby | setup | generating | versus | battle | result
  const [config, setConfig] = useState({ count: 2, topic: '', mood: 'factbomb' });
  const [players, setPlayers] = useState(() => [newPlayer(), newPlayer()]);
  const [fighters, setFighters] = useState(null);
  const [round, setRound] = useState(1);
  const [genError, setGenError] = useState('');
  const [scriptState, setScriptState] = useState({ script: null, error: '' });
  const [waiting, setWaiting] = useState(false);
  const [notice, setNotice] = useState('');
  const noticeTimer = useRef(null);
  const genReq = useRef(0);
  const scriptReq = useRef(0);

  useEffect(() => setMuted(settings.muted), [settings.muted]);
  useEffect(() => {
    const unlock = () => initAudio();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);
  useEffect(() => {
    setPlayers((ps) => (config.count > ps.length ? [...ps, ...Array.from({ length: config.count - ps.length }, newPlayer)] : ps.slice(0, config.count)));
  }, [config.count]);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [phase]);

  const showNotice = useCallback((msg) => {
    setNotice(msg);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(''), 4500);
  }, []);

  const prefetchScript = useCallback(
    (fs, r, eng) => {
      const id = ++scriptReq.current;
      setScriptState({ script: null, error: '' });
      createBattle({ engine: eng, fighters: fs, config, round: r, onNotice: showNotice })
        .then((script) => id === scriptReq.current && setScriptState({ script, error: '' }))
        .catch((e) => id === scriptReq.current && setScriptState({ script: null, error: e?.message || String(e) }));
    },
    [config, showNotice],
  );

  const makeFighters = useCallback(
    async (eng) => {
      const id = ++genReq.current;
      setGenError('');
      setPhase('generating');
      try {
        const fs = await createFighters({ engine: eng, players, config, round: 1, onNotice: showNotice });
        if (id !== genReq.current) return;
        setFighters(fs);
        setRound(1);
        setWaiting(false);
        setPhase('versus');
        prefetchScript(fs, 1, eng);
      } catch (e) {
        if (id === genReq.current) setGenError(e?.message || String(e));
      }
    },
    [players, config, prefetchScript],
  );

  useEffect(() => {
    if (waiting && scriptState.script) {
      setWaiting(false);
      setPhase('battle');
    }
  }, [waiting, scriptState.script]);

  const switchToDemo = () => setSettings((s) => ({ ...s, provider: 'mock' }));

  const onFight = () => {
    initAudio();
    if (scriptState.script) setPhase('battle');
    else {
      if (scriptState.error) prefetchScript(fighters, round, engine);
      setWaiting(true);
    }
  };

  const onRematch = () => {
    const r = round + 1;
    setRound(r);
    prefetchScript(fighters, r, engine);
    setWaiting(true);
    setPhase('versus');
  };

  const goHome = () => {
    genReq.current++;
    scriptReq.current++;
    setWaiting(false);
    setScriptState({ script: null, error: '' });
    setPhase('lobby');
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh">
        <Header
          engine={engine}
          muted={settings.muted}
          onToggleMute={() => setSettings((s) => ({ ...s, muted: !s.muted }))}
          onOpenSettings={() => setShowSettings(true)}
          onHome={goHome}
        />

        <AnimatePresence mode="wait">
          {phase === 'lobby' && <Lobby key="lobby" config={config} setConfig={setConfig} onNext={() => setPhase('setup')} />}
          {phase === 'setup' && (
            <PlayerSetup key="setup" config={config} players={players} setPlayers={setPlayers} onBack={() => setPhase('lobby')} onSubmit={() => makeFighters(engine)} />
          )}
          {phase === 'generating' && (
            <Generating
              key="gen"
              error={genError}
              onRetry={() => makeFighters(engine)}
              onDemo={() => {
                switchToDemo();
                makeFighters(DEMO);
              }}
              onBack={() => setPhase('setup')}
            />
          )}
          {phase === 'versus' && fighters && (
            <Versus
              key={`vs-${round}`}
              fighters={fighters}
              config={config}
              round={round}
              scriptState={scriptState}
              waiting={waiting}
              onFight={onFight}
              onRetryScript={() => prefetchScript(fighters, round, engine)}
              onDemo={() => {
                switchToDemo();
                prefetchScript(fighters, round, DEMO);
              }}
              onBack={() => {
                setWaiting(false);
                setPhase('setup');
              }}
            />
          )}
          {phase === 'battle' && scriptState.script && (
            <Battle key={`battle-${round}`} fighters={fighters} script={scriptState.script} onEnd={() => setPhase('result')} />
          )}
          {phase === 'result' && scriptState.script && (
            <Result key={`result-${round}`} fighters={fighters} script={scriptState.script} config={config} onRematch={onRematch} onHome={goHome} />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {notice && (
            <motion.div
              className="fixed inset-x-4 top-16 z-50 mx-auto flex max-w-md items-start gap-2 rounded-xl border-[3px] border-black bg-panel2 px-4 py-3 text-[14px] font-bold shadow-[0_5px_0_#000]"
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -20, opacity: 0 }}
              role="status"
              onClick={() => setNotice('')}
            >
              <Info size={18} className="mt-0.5 shrink-0 text-hot" />
              {notice}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showSettings && (
            <SettingsModal settings={settings} setSettings={setSettings} builtinAvailable={!!sample} onClose={() => setShowSettings(false)} />
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
