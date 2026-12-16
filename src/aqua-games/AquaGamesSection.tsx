import { useState, type PointerEvent as RPointerEvent } from 'react';
import RescueGameSection from '../rescue-game/RescueGameSection';
import { loadSave as loadRescueSave } from '../rescue-game/store';
import {
  getWorldPercent,
  loadAquaGamesSave,
  writeAquaGamesSave,
  type AquaGamesSave,
  type WorldId,
} from './store';
import { getWorldConfig, WATER_WORLDS, type Hotspot } from './worlds';
import { WorldCanvas } from './WorldCanvas';
import type { MainTab } from '../App';

type ViewMode = 'hub' | 'world' | 'rescue';

function dispatchWorldKey(type: 'keydown' | 'keyup', key: string, code: string) {
  window.dispatchEvent(new KeyboardEvent(type, { key, code, bubbles: true }));
}

export default function AquaGamesSection({
  onOpenSwimStage,
}: {
  onOpenSwimStage?: (tab: MainTab) => void;
}) {
  const [save, setSave] = useState<AquaGamesSave>(() => loadAquaGamesSave());
  const [rescueXp] = useState<number>(() => loadRescueSave().xp || 0);
  const [view, setView] = useState<ViewMode>('hub');
  const [activeWorldId, setActiveWorldId] = useState<WorldId>('glass');
  const [activeHotspot, setActiveHotspot] = useState<Hotspot | null>(null);
  const [expActive, setExpActive] = useState(false);
  const [actionCount, setActionCount] = useState(0);
  const [showButtons, setShowButtons] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || (navigator?.maxTouchPoints ?? 0) > 0),
  );

  const updateSave = (fn: (prev: AquaGamesSave) => AquaGamesSave) => {
    setSave((prev) => {
      const next = fn(prev);
      writeAquaGamesSave(next);
      return next;
    });
  };

  const openWorld = (id: WorldId) => {
    setActiveWorldId(id);
    setActiveHotspot(null);
    setExpActive(false);
    setActionCount(0);
    setView('world');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (view === 'rescue') {
    return (
      <div className="relative">
        <div className="bg-[#06214a] px-3 py-2 flex items-center justify-between border-b border-white/10">
          <button
            onClick={() => setView('hub')}
            className="rounded-xl bg-white/15 hover:bg-white/25 px-3 py-1.5 text-xs font-black text-white cursor-pointer"
          >
            ◀ Back to Aqua Games
          </button>
          <span className="text-xs font-black uppercase tracking-wider text-cyan-300">
            🛟 Rescue &amp; Self-Rescue Simulator
          </span>
          <span className="text-xs font-bold text-amber-300">⭐ {rescueXp + save.xp} XP</span>
        </div>
        <RescueGameSection />
      </div>
    );
  }

  if (view === 'world') {
    const world = getWorldConfig(activeWorldId);
    const wp = save.worlds[world.id];
    const pct = getWorldPercent(wp, world.hotspots.length, 1);

    const checkAutoComplete = (nextExplored: string[], nextExp: boolean) => {
      if (nextExplored.length >= world.hotspots.length && nextExp) {
        updateSave((s) => {
          const alreadyDone = s.worlds[world.id].completed;
          const badges = s.badges.includes(world.badgeName) ? s.badges : [...s.badges, world.badgeName];
          return {
            ...s,
            xp: s.xp + (alreadyDone ? 0 : 100),
            badges,
            worlds: {
              ...s.worlds,
              [world.id]: {
                ...s.worlds[world.id],
                explored: nextExplored,
                experienced: true,
                challenges: [0],
                understood: true,
                completed: true,
              },
            },
          };
        });
      }
    };

    const handleDiscover = (hs: Hotspot) => {
      setActiveHotspot(hs);
      if (!wp.explored.includes(hs.id)) {
        const nextExplored = [...wp.explored, hs.id];
        updateSave((s) => ({
          ...s,
          xp: s.xp + 25,
          worlds: {
            ...s.worlds,
            [world.id]: { ...s.worlds[world.id], explored: nextExplored },
          },
        }));
        checkAutoComplete(nextExplored, wp.experienced);
      }
    };

    const handleExperience = () => {
      setExpActive((v) => !v);
      const nextCount = actionCount + 1;
      setActionCount(nextCount);
      if (!wp.experienced) {
        updateSave((s) => ({
          ...s,
          xp: s.xp + 40,
          worlds: {
            ...s.worlds,
            [world.id]: { ...s.worlds[world.id], experienced: true, challenges: [0] },
          },
        }));
        checkAutoComplete(wp.explored, true);
      }
    };

    const worldIndex = WATER_WORLDS.findIndex((w) => w.id === world.id);
    const nextWorld = worldIndex >= 0 && worldIndex < WATER_WORLDS.length - 1 ? WATER_WORLDS[worldIndex + 1] : null;

    return (
      <div className="min-h-screen bg-[#06182e] text-white pb-16">
        {/* Compact Top World Bar */}
        <div className="border-b border-white/10 bg-[#082246] px-3 py-2.5 sm:px-6">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setView('hub')}
                className="rounded-xl bg-white/15 hover:bg-white/25 px-3 py-1.5 text-xs font-black cursor-pointer"
              >
                ◀ Worlds
              </button>
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-cyan-300">
                  {world.num} · {world.environmentType}
                </p>
                <h2 className="font-display text-base sm:text-xl font-black leading-tight">
                  {world.badgeIcon} {world.name} — {world.subtitle}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowButtons((b) => !b)}
                className={`rounded-full px-3 py-1 text-xs font-black cursor-pointer border-2 border-[#0b2545] ${
                  showButtons ? 'bg-amber-300 text-[#0b2545]' : 'bg-white/15 text-white'
                }`}
              >
                🎮 Buttons {showButtons ? 'ON' : 'OFF'}
              </button>
              <span className="rounded-full bg-cyan-400/20 border border-cyan-300/30 px-3 py-1 text-xs font-black text-cyan-200">
                {wp.explored.length}/{world.hotspots.length} Spots · {pct}%
              </span>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-3 pt-3 sm:px-6 space-y-3">
          {/* Playable Interactive World Canvas */}
          <div className="overflow-hidden rounded-3xl border-2 border-cyan-400/30 bg-[#0b2545] shadow-2xl">
            <div className="relative aspect-[16/9] w-full">
              <WorldCanvas
                world={world}
                exploredIds={wp.explored}
                experienceActive={expActive}
                onDiscoverHotspot={handleDiscover}
                onExperienceAction={handleExperience}
              />

              {/* Compact Toast when Hotspot Tapped */}
              {activeHotspot && (
                <div className="pointer-events-auto absolute left-3 right-3 top-3 sm:left-4 sm:right-auto sm:max-w-md rounded-2xl border-2 border-amber-300 bg-[#06214a]/95 px-3.5 py-2.5 shadow-xl backdrop-blur">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-black text-amber-300">
                        {activeHotspot.icon} {activeHotspot.title}
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-white">{activeHotspot.fact}</p>
                    </div>
                    <button
                      onClick={() => setActiveHotspot(null)}
                      className="rounded-lg bg-white/15 px-2 py-0.5 text-[11px] font-black cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Arcade Game Controls Bar */}
            <div className="border-t border-white/10 bg-[#082246] px-3 py-2.5 sm:px-5 flex flex-wrap items-center justify-between gap-2">
              {showButtons ? (
                <div className="flex w-full flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <HoldKeyBtn label="◀" keyName="ArrowLeft" code="ArrowLeft" />
                    <HoldKeyBtn label="▶" keyName="ArrowRight" code="ArrowRight" />
                  </div>
                  <div className="flex items-center gap-2">
                    <HoldKeyBtn label="⚡ INSPECT" keyName="e" code="KeyE" cls="bg-sky-500 text-white" />
                    <button
                      onClick={handleExperience}
                      className="rounded-xl border-2 border-[#0b2545] bg-gradient-to-r from-amber-300 to-yellow-400 px-3.5 py-2 text-xs font-black text-[#06214a] shadow-[0_3px_0_#0b2545] cursor-pointer active:translate-y-0.5"
                    >
                      {world.experienceActionLabel}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex w-full flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-cyan-200">
                    Move with <b>A / D</b>, press <b>E</b> (or tap icons) to inspect, <b>Space</b> for water action!
                  </span>
                  <button
                    onClick={handleExperience}
                    className="rounded-xl bg-gradient-to-r from-amber-300 to-yellow-400 px-3.5 py-2 text-xs font-black text-[#06214a] shadow cursor-pointer"
                  >
                    {world.experienceActionLabel}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* World Complete Banner (Zero Quiz Walls — Earned by Playing!) */}
          {wp.completed && (
            <div className="rounded-2xl border-2 border-emerald-300/60 bg-emerald-500/20 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-black text-emerald-200">
                  🏆 {world.badgeIcon} {world.name} Complete — Earned {world.badgeName}!
                </p>
                <p className="text-xs font-semibold text-emerald-100/90">{world.realWorldExample}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {world.linkedStage && onOpenSwimStage && (
                  <button
                    onClick={() => onOpenSwimStage('book')}
                    className="rounded-xl bg-white/15 px-3.5 py-2 text-xs font-black cursor-pointer"
                  >
                    📘 Open {world.name} Swim Book
                  </button>
                )}
                {nextWorld && (
                  <button
                    onClick={() => openWorld(nextWorld.id)}
                    className="rounded-xl bg-amber-300 px-4 py-2 text-xs font-black text-[#06214a] cursor-pointer shadow"
                  >
                    Next: {nextWorld.badgeIcon} {nextWorld.name} →
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Rescue Simulator Launcher in Pool World */}
          {world.includesRescueGame && (
            <div className="rounded-2xl bg-gradient-to-r from-sky-600/40 to-cyan-600/40 border border-cyan-300/40 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-black uppercase text-amber-300">🛟 Playable Safety Mission</p>
                <p className="text-sm font-bold">Play the 10-Level Rescue &amp; Self-Rescue Game (112 Phone, Reach, Throw, Stay Calm)</p>
              </div>
              <button
                onClick={() => setView('rescue')}
                className="rounded-xl bg-amber-300 px-4 py-2 text-xs font-black text-[#06214a] shadow cursor-pointer"
              >
                ▶ Play Rescue Game
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── 6-WORLD HUB VIEW ──
  const completedWorlds = WATER_WORLDS.filter((w) => save.worlds[w.id].completed).length;

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,#0c3875_0%,#06214a_55%,#04142d_100%)] text-white pb-20">
      <div className="mx-auto max-w-6xl px-3 pt-6 sm:px-6">
        {/* Hero Banner */}
        <div className="rounded-3xl border border-cyan-300/25 bg-white/10 p-5 sm:p-7 backdrop-blur-md shadow-2xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-400/20 border border-cyan-300/30 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-cyan-200">
                🎮 Six Water Worlds · Interactive Adventure
              </span>
              <h1 className="mt-2 font-display text-3xl sm:text-5xl font-black tracking-tight">
                AQUA GAMES
              </h1>
              <p className="mt-1 text-sm sm:text-base font-semibold text-sky-100/90">
                Explore water. Experience water. Understand water. Stay safe.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="rounded-2xl bg-[#06214a]/80 border border-white/15 px-4 py-2.5 text-center">
                <p className="text-[10px] font-black uppercase text-cyan-300">Worlds</p>
                <p className="text-xl font-black">{completedWorlds}/6</p>
              </div>
              <div className="rounded-2xl bg-[#06214a]/80 border border-white/15 px-4 py-2.5 text-center">
                <p className="text-[10px] font-black uppercase text-amber-300">Total XP</p>
                <p className="text-xl font-black">⭐ {save.xp + rescueXp}</p>
              </div>
              <button
                onClick={() => setView('rescue')}
                className="rounded-2xl bg-gradient-to-r from-amber-300 to-yellow-400 px-4 py-3 text-xs sm:text-sm font-black text-[#06214a] shadow-lg hover:brightness-105 transition cursor-pointer"
              >
                🛟 Play Rescue Simulator →
              </button>
            </div>
          </div>

          {save.badges.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 pt-3 border-t border-white/10">
              <span className="text-[11px] font-black uppercase text-cyan-200">🏆 Badges:</span>
              {save.badges.map((b) => (
                <span key={b} className="rounded-full bg-amber-300/20 border border-amber-300/40 px-3 py-0.5 text-xs font-bold text-amber-200">
                  {b}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* 6 Large Water World Cards */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {WATER_WORLDS.map((w) => {
            const wp = save.worlds[w.id];
            const pct = getWorldPercent(wp, w.hotspots.length, 1);
            return (
              <button
                key={w.id}
                onClick={() => openWorld(w.id)}
                className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-white/15 bg-white/10 p-5 text-left shadow-xl transition hover:-translate-y-1 hover:border-cyan-300/60 cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`rounded-full bg-gradient-to-r ${w.gradient} px-3 py-1 text-xs font-black text-white shadow`}>
                      {w.num} · {w.badgeIcon} {w.name}
                    </span>
                    <span className="rounded-full bg-black/30 px-2.5 py-0.5 text-[10px] font-bold text-cyan-200">
                      {w.environmentType === 'Controlled Pool' ? '🏊 Pool' : '🧭 Virtual Trip'}
                    </span>
                  </div>

                  <h2 className="mt-3 font-display text-xl font-black text-white">{w.subtitle}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-sky-100/85">{w.description}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-white/10">
                  <div className="flex items-center justify-between text-[11px] font-black mb-1.5">
                    <span className={wp.completed ? 'text-emerald-300' : 'text-cyan-200'}>
                      {wp.completed ? `✓ ${w.badgeName}` : `${pct}% Explored`}
                    </span>
                    <span className="text-amber-300 group-hover:translate-x-0.5 transition">Play World →</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-black/30">
                    <div
                      className={`h-full bg-gradient-to-r ${w.gradient} transition-all duration-500`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function HoldKeyBtn({
  label,
  keyName,
  code,
  cls = 'bg-white text-[#0b2545]',
}: {
  label: string;
  keyName: string;
  code: string;
  cls?: string;
}) {
  const down = (e: RPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    dispatchWorldKey('keydown', keyName, code);
  };
  const up = (e: RPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    dispatchWorldKey('keyup', keyName, code);
  };
  return (
    <button
      onPointerDown={down}
      onPointerUp={up}
      onPointerCancel={up}
      onPointerLeave={up}
      style={{ touchAction: 'manipulation', userSelect: 'none' }}
      className={`rounded-xl border-2 border-[#0b2545] px-4 py-2 text-xs font-black shadow-[0_3px_0_#0b2545] active:translate-y-0.5 cursor-pointer ${cls}`}
    >
      {label}
    </button>
  );
}
