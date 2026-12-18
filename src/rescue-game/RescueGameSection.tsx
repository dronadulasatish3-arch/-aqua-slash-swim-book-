import { useCallback, useEffect, useState } from 'react';
import { Menu, CharSelect, LevelSelect, Achievements, Complete } from './ui/screens';
import { GameScreen } from './ui/GameScreen';
import { applyResult, loadSave, nextToPlay, writeSave, type Save } from './store';
import type { LevelResult, Mode } from './game/types';
import { sfx } from './game/audio';

type Screen = 'menu' | 'chars' | 'levels' | 'ach' | 'game' | 'complete';

function exitRescueFullscreen() {
  try {
    const ori = screen.orientation as { unlock?: () => void } | undefined;
    ori?.unlock?.();
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  } catch {
    /* ignore */
  }
}

export default function RescueGameSection() {
  const [save, setSave] = useState<Save>(() => loadSave());
  const [screen, setScreen] = useState<Screen>('menu');
  const [mode, setMode] = useState<Mode>('rescue');
  const [level, setLevel] = useState(1);
  const [runId, setRunId] = useState(0);
  const [outcome, setOutcome] = useState<{ result: LevelResult; gained: number; newAch: string[] } | null>(null);

  const update = useCallback((fn: (s: Save) => Save) => {
    setSave((s) => {
      const n = fn(s);
      writeSave(n);
      return n;
    });
  }, []);

  useEffect(() => {
    sfx.setEnabled(save.sound);
  }, [save.sound]);

  useEffect(() => {
    if (screen !== 'game' && screen !== 'complete') {
      exitRescueFullscreen();
    }
  }, [screen]);

  useEffect(() => () => exitRescueFullscreen(), []);

  const start = (m: Mode, l: number) => {
    setMode(m);
    setLevel(l);
    setRunId((r) => r + 1);
    setScreen('game');
    try {
      const el = document.documentElement;
      if (el.requestFullscreen && !document.fullscreenElement) {
        el.requestFullscreen()
          .then(() => {
            const ori = screen.orientation as { lock?: (o: string) => Promise<void> } | undefined;
            ori?.lock?.('landscape').catch(() => {});
          })
          .catch(() => {});
      } else {
        const ori = screen.orientation as { lock?: (o: string) => Promise<void> } | undefined;
        ori?.lock?.('landscape').catch(() => {});
      }
    } catch {
      /* ignore */
    }
  };

  const onComplete = useCallback(
    (r: LevelResult) => {
      const out = applyResult(save, r);
      writeSave(out.save);
      setSave(out.save);
      setOutcome({ result: r, gained: out.gained, newAch: out.newAch });
      setScreen('complete');
    },
    [save],
  );

  const isPlayingFull = screen === 'game' || screen === 'complete';

  return (
    <div
      className={
        isPlayingFull
          ? 'rescue-game-root fixed inset-0 z-[60] overflow-hidden bg-[#06182e]'
          : 'rescue-game-root relative w-full h-[calc(100dvh-112px)] md:h-[calc(100dvh-76px)] min-h-[480px] overflow-hidden bg-[#0b2545]'
      }
    >
      {screen === 'menu' && (
        <Menu
          save={save}
          onPlay={() => {
            const n = nextToPlay(save);
            start(n.mode, n.level);
          }}
          onMode={(m) => {
            setMode(m);
            setScreen('levels');
          }}
          onChars={() => setScreen('chars')}
          onAch={() => setScreen('ach')}
          onSound={() => update((s) => ({ ...s, sound: !s.sound }))}
        />
      )}
      {screen === 'chars' && (
        <CharSelect save={save} onPick={(i) => update((s) => ({ ...s, char: i }))} onBack={() => setScreen('menu')} />
      )}
      {screen === 'levels' && (
        <LevelSelect mode={mode} save={save} onStart={start} onBack={() => setScreen('menu')} onMode={setMode} />
      )}
      {screen === 'ach' && <Achievements save={save} onBack={() => setScreen('menu')} />}
      {screen === 'game' && (
        <GameScreen
          key={runId}
          mode={mode}
          level={level}
          charIdx={save.char}
          sound={save.sound}
          touch={save.touch}
          onSound={(v) => update((s) => ({ ...s, sound: v }))}
          onTouch={(v) => update((s) => ({ ...s, touch: v }))}
          onComplete={onComplete}
          onQuit={() => setScreen('levels')}
        />
      )}
      {screen === 'complete' && outcome && (
        <Complete
          result={outcome.result}
          gained={outcome.gained}
          newAch={outcome.newAch}
          save={save}
          onNext={start}
          onReplay={() => start(outcome.result.mode, outcome.result.level)}
          onLevels={() => {
            setMode(outcome.result.mode);
            setScreen('levels');
          }}
          onMenu={() => setScreen('menu')}
        />
      )}
    </div>
  );
}
