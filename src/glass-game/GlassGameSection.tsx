import { useCallback, useEffect, useState } from 'react';
import RescueGameSection from '../rescue-game/RescueGameSection';
import PoolGameSection from '../pool-game/PoolGameSection';
import { GameScreen } from '../rescue-game/ui/GameScreen';
import { Btn, FigurePreview, Waves } from '../rescue-game/ui/common';
import { CHARS } from '../rescue-game/game/data';
import { sfx } from '../rescue-game/game/audio';
import type { LevelResult } from '../rescue-game/game/types';
import { GLASS_CHAPTERS, GLASS_DROPS, getGlassDropMeta, type GlassChapterId } from './glassData';
import {
  chapterDoneCount,
  loadGlassGameSave,
  totalGlassDone,
  writeGlassGameSave,
  type GlassGameSave,
} from './glassStore';
import { makeGlassScene } from './glassLevels';

type Screen = 'hub' | 'chars' | 'game' | 'complete' | 'rescue' | 'pool';

function exitGameFullscreen() {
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

export default function GlassGameSection() {
  const [save, setSave] = useState<GlassGameSave>(() => loadGlassGameSave());
  const [screen, setScreen] = useState<Screen>('hub');
  const [chapter, setChapter] = useState<GlassChapterId>(1);
  const [dropId, setDropId] = useState<number>(1);
  const [runId, setRunId] = useState<number>(0);
  const [lastXp, setLastXp] = useState<number>(0);

  const update = useCallback((fn: (s: GlassGameSave) => GlassGameSave) => {
    setSave((s) => {
      const n = fn(s);
      writeGlassGameSave(n);
      return n;
    });
  }, []);

  useEffect(() => {
    sfx.setEnabled(save.sound);
  }, [save.sound]);

  useEffect(() => {
    if (screen !== 'game' && screen !== 'complete') {
      exitGameFullscreen();
    }
  }, [screen]);

  useEffect(() => () => exitGameFullscreen(), []);

  const startDrop = (id: number) => {
    setDropId(id);
    setRunId((r) => r + 1);
    setScreen('game');
  };

  const handleComplete = useCallback(
    (r: LevelResult) => {
      const earned = Math.max(50, r.xp);
      setLastXp(earned);
      update((s) => {
        const prevBest = s.completed[r.level] ?? 0;
        const gained = prevBest > 0 ? Math.round(earned * 0.5) : earned;
        return {
          ...s,
          xp: s.xp + gained,
          completed: { ...s.completed, [r.level]: Math.max(prevBest, earned) },
        };
      });
      setScreen('complete');
    },
    [update],
  );

  if (screen === 'pool') {
    return (
      <PoolGameSection
        onSwitchWorld={(w) => setScreen(w === 'glass' ? 'hub' : w)}
      />
    );
  }

  if (screen === 'rescue') {
    return (
      <div className="relative">
        <div className="bg-[#06214a] px-3 py-2 flex items-center justify-between border-b border-white/10">
          <button
            onClick={() => setScreen('hub')}
            className="rounded-xl bg-white/15 hover:bg-white/25 px-3 py-1.5 text-xs font-black text-white cursor-pointer"
          >
            ◀ Back to Glass World
          </button>
          <span className="text-xs font-black uppercase tracking-wider text-cyan-300">
            🛟 Rescue &amp; Self-Rescue Simulator
          </span>
          <span className="text-xs font-bold text-amber-300">⭐ {save.xp} XP</span>
        </div>
        <RescueGameSection />
      </div>
    );
  }

  if (screen === 'game' || screen === 'complete') {
    const meta = getGlassDropMeta(dropId);
    const ch = GLASS_CHAPTERS.find((c) => c.id === meta.chapter)!;

    return (
      <div className="rescue-game-root fixed inset-0 z-[60] overflow-hidden bg-[#06182e]">
        {screen === 'game' && (
          <GameScreen
            key={`${dropId}-${runId}`}
            mode="self"
            level={dropId}
            charIdx={save.char}
            sound={save.sound}
            touch={save.touch}
            onSound={(v) => update((s) => ({ ...s, sound: v }))}
            onTouch={(v) => update((s) => ({ ...s, touch: v }))}
            onComplete={handleComplete}
            onQuit={() => setScreen('hub')}
            sceneFactory={(g) => makeGlassScene(dropId, g)}
            customMeta={{
              title: `Drop ${meta.id} — ${meta.name}`,
              blurb: meta.coachStory,
              subtitle: `${ch.title} · Drop ${meta.id} of 18`,
              showUpDown: true,
            }}
          />
        )}

        {screen === 'complete' && (
          <div className="screen-bg relative h-full w-full overflow-hidden">
            <div className="relative z-10 flex h-full items-center justify-center p-3">
              <div className="pop cel w-full max-w-xl rounded-3xl bg-white p-4 sm:p-6 text-center">
                <div className="flex items-center justify-center gap-2">
                  <span className="text-3xl sm:text-4xl">{meta.icon}</span>
                  <h1 className="logo-text text-2xl sm:text-4xl font-black uppercase">Drop {dropId} Complete!</h1>
                </div>
                <p className="mt-1 text-xs sm:text-sm font-black uppercase text-[#1e88e5]">
                  {ch.title} — {meta.name}
                </p>

                <div className="mt-3 grid grid-cols-3 gap-2">
                  <div className="cel rounded-xl bg-[#ffd23f] px-2 py-1.5">
                    <div className="text-lg sm:text-2xl font-black">+{lastXp}</div>
                    <div className="text-[10px] font-black uppercase">Drop XP</div>
                  </div>
                  <div className="cel rounded-xl bg-[#e1f5fe] px-2 py-1.5">
                    <div className="text-lg sm:text-2xl font-black">{totalGlassDone(save)}/18</div>
                    <div className="text-[10px] font-black uppercase">Drops Done</div>
                  </div>
                  <div className="cel rounded-xl bg-[#e8fbe9] px-2 py-1.5">
                    <div className="text-lg sm:text-2xl font-black">⭐ {save.xp}</div>
                    <div className="text-[10px] font-black uppercase">Total XP</div>
                  </div>
                </div>

                {chapterDoneCount(save, meta.chapter) === 6 && (
                  <div className="mt-2.5 rounded-xl border-2 border-dashed border-[#0b2545] bg-[#fff8dc] px-3 py-1.5 text-xs font-black">
                    🏆 Chapter Badge Unlocked: {ch.emoji} {ch.badgeName}!
                  </div>
                )}

                {totalGlassDone(save) === 18 && (
                  <div className="mt-2 rounded-xl bg-emerald-100 border-2 border-emerald-500 px-3 py-1.5 text-xs font-black text-emerald-900">
                    👑 GLASS WORLD MASTER BADGE UNLOCKED!
                  </div>
                )}

                <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {dropId < 18 && (
                    <Btn onClick={() => startDrop(dropId + 1)} className="col-span-2 !py-2 text-sm">
                      ▶ Next: Drop {dropId + 1}
                    </Btn>
                  )}
                  <Btn variant="blue" onClick={() => startDrop(dropId)} className="!py-2 text-xs sm:text-sm">
                    ↺ Replay
                  </Btn>
                  <Btn variant="white" onClick={() => setScreen('hub')} className="!py-2 text-xs sm:text-sm">
                    ☰ All Drops
                  </Btn>
                </div>
              </div>
            </div>
            <Waves />
          </div>
        )}
      </div>
    );
  }

  if (screen === 'chars') {
    return (
      <div className="rescue-game-root min-h-screen screen-bg relative overflow-hidden pb-16">
        <div className="relative z-10 mx-auto max-w-5xl px-4 pt-5">
          <div className="flex items-center justify-between gap-3">
            <Btn variant="white" onClick={() => setScreen('hub')} className="!px-3 !py-1.5 text-xs sm:text-sm">
              ◀ Back
            </Btn>
            <h1 className="logo-text text-2xl sm:text-4xl font-black uppercase text-center">Choose Your Swimmer</h1>
            <div className="w-16" />
          </div>
          <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
            {CHARS.map((c, i) => {
              const sel = save.char === i;
              return (
                <button
                  key={c.name}
                  onClick={() => update((s) => ({ ...s, char: i }))}
                  className={`cel flex flex-col items-center rounded-3xl p-3 transition hover:-translate-y-1 cursor-pointer ${
                    sel ? 'bg-[#ffd23f]' : 'bg-white'
                  }`}
                >
                  <FigurePreview char={i} anim={sel ? 'wave' : 'idle'} size={140} />
                  <span className="text-base font-black uppercase">{c.name}</span>
                  <span className="text-xs font-bold opacity-70">{sel ? '✔ Selected' : 'Tap to select'}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ── GLASS WORLD 18-DROP HUB ──
  const activeChapter = GLASS_CHAPTERS.find((c) => c.id === chapter)!;
  const chapterDrops = GLASS_DROPS.filter((d) => d.chapter === chapter);
  const doneTotal = totalGlassDone(save);

  return (
    <div className="rescue-game-root screen-bg relative min-h-screen overflow-hidden pb-20">
      <div className="relative z-10 mx-auto max-w-6xl px-3 pt-5 sm:px-6">
        {/* Stage Switcher */}
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <button
            onClick={() => setScreen('hub')}
            className="cel rounded-2xl bg-[#ffd23f] px-3.5 py-2 text-xs font-black uppercase text-[#0b2545] cursor-pointer"
          >
            🥛 Glass World (1–18)
          </button>
          <button
            onClick={() => setScreen('pool')}
            className="cel rounded-2xl bg-white/90 hover:bg-white px-3.5 py-2 text-xs font-black uppercase text-[#0b2545] cursor-pointer"
          >
            🏊 Pool World (19–36)
          </button>
          <button
            onClick={() => setScreen('rescue')}
            className="cel rounded-2xl bg-white/90 hover:bg-white px-3.5 py-2 text-xs font-black uppercase text-[#0b2545] cursor-pointer"
          >
            🛟 Rescue Game
          </button>
        </div>

        {/* Hero Header */}
        <div className="cel rounded-3xl bg-white/95 p-4 sm:p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="cel inline-block rounded-full bg-[#ffd23f] px-3 py-0.5 text-[11px] font-black uppercase tracking-wider">
                🥛 Aqua Slash · Glass World (18 Drops)
              </span>
              <h1 className="logo-text mt-1.5 text-3xl sm:text-5xl font-black uppercase leading-none">
                Glass Adventure
              </h1>
              <p className="mt-1.5 text-xs sm:text-sm font-bold text-[#0b2545]/80">
                Play all 18 Glass Drops across 3 chapters! Every Drop is open to explore with Coach Maya.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="cel rounded-2xl bg-[#e1f5fe] px-3.5 py-2 text-center">
                <div className="text-[10px] font-black uppercase text-[#1e88e5]">Drops</div>
                <div className="text-lg font-black">{doneTotal}/18</div>
              </div>
              <div className="cel rounded-2xl bg-[#ffd23f] px-3.5 py-2 text-center">
                <div className="text-[10px] font-black uppercase">XP</div>
                <div className="text-lg font-black">⭐ {save.xp}</div>
              </div>
              <Btn variant="white" onClick={() => setScreen('chars')} className="!px-3 !py-2 text-xs">
                🧍 {CHARS[save.char].name}
              </Btn>
              <Btn variant="blue" onClick={() => setScreen('rescue')} className="!px-3.5 !py-2 text-xs">
                🛟 Rescue Game →
              </Btn>
            </div>
          </div>

          {/* Badges Row */}
          <div className="mt-3 flex flex-wrap items-center gap-2 pt-3 border-t-2 border-[#0b2545]/10">
            {GLASS_CHAPTERS.map((ch) => {
              const earned = chapterDoneCount(save, ch.id) === 6;
              return (
                <span
                  key={ch.id}
                  className={`rounded-full border-2 border-[#0b2545] px-3 py-0.5 text-[11px] font-black ${
                    earned ? 'bg-[#ffd23f]' : 'bg-slate-100 opacity-60'
                  }`}
                >
                  {earned ? '🏆 ' : '○ '}
                  {ch.emoji} {ch.badgeName} ({chapterDoneCount(save, ch.id)}/6)
                </span>
              );
            })}
            <span
              className={`rounded-full border-2 border-[#0b2545] px-3 py-0.5 text-[11px] font-black ${
                doneTotal === 18 ? 'bg-emerald-300' : 'bg-slate-100 opacity-60'
              }`}
            >
              {doneTotal === 18 ? '👑 Glass World Master!' : '👑 Master (18/18)'}
            </span>
          </div>
        </div>

        {/* 3 Chapter Tabs */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          {GLASS_CHAPTERS.map((ch) => (
            <button
              key={ch.id}
              onClick={() => setChapter(ch.id)}
              className={`cel rounded-2xl p-2.5 sm:p-3 text-left transition cursor-pointer ${
                chapter === ch.id ? 'bg-[#ffd23f]' : 'bg-white/90 hover:bg-white'
              }`}
            >
              <div className="text-xs sm:text-sm font-black uppercase">
                {ch.emoji} World {ch.id}
              </div>
              <div className="text-[11px] sm:text-xs font-bold opacity-80 truncate">{ch.title.replace(/^WORLD \d — /, '')}</div>
              <div className="mt-1 text-[10px] font-black text-[#1e88e5]">
                {chapterDoneCount(save, ch.id)}/6 Drops
              </div>
            </button>
          ))}
        </div>

        {/* Coach Story Banner */}
        <div className="cel mt-3 rounded-2xl bg-[#e1f5fe] px-4 py-2.5 text-xs sm:text-sm font-bold text-[#0b2545]">
          <span className="font-black text-[#1e88e5]">📣 {activeChapter.title}: </span>
          {activeChapter.storyIntro}
        </div>

        {/* 6 Playable Drops Grid */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {chapterDrops.map((d) => {
            const best = save.completed[d.id];
            return (
              <button
                key={d.id}
                onClick={() => startDrop(d.id)}
                className={`cel group flex flex-col justify-between rounded-3xl p-4 text-left transition hover:-translate-y-1 cursor-pointer ${
                  best ? 'bg-[#e8fbe9]' : 'bg-white'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="cel flex h-11 w-11 items-center justify-center rounded-2xl bg-[#ffd23f] text-2xl">
                      {d.icon}
                    </span>
                    <span className="rounded-full bg-[#0b2545] px-2.5 py-0.5 text-[10px] font-black uppercase text-white">
                      Drop {d.id}
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-base font-black leading-snug text-[#0b2545]">{d.name}</h3>
                  <p className="mt-1 text-xs font-semibold text-[#0b2545]/75">{d.blurb}</p>
                </div>
                <div className="mt-3 pt-2 border-t border-[#0b2545]/10 flex items-center justify-between text-xs font-black uppercase">
                  <span className={best ? 'text-emerald-700' : 'text-[#1e88e5]'}>
                    {best ? `✔ Completed (${best} XP)` : '▶ Play Drop'}
                  </span>
                  <span className="group-hover:translate-x-1 transition">→</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
      <Waves />
    </div>
  );
}
