import type { ReactNode } from 'react';
import { Btn, FigurePreview, Waves } from './common';
import { ACHIEVEMENTS, CHARS, LEVELS, MODE_INFO } from '../game/data';
import type { LevelResult, Mode } from '../game/types';
import { isUnlocked, keyOf, nextAfter, nextToPlay, rankOf, type Save } from '../store';
import { useAdmin } from '../../context/AdminContext';

function Shell({ children, title, onBack, right }: { children: ReactNode; title: string; onBack: () => void; right?: ReactNode }) {
  return (
    <div className="screen-bg relative h-full w-full overflow-hidden">
      <div className="thin-scroll relative z-10 h-full overflow-y-auto px-3 pb-20 pt-3 sm:px-8 sm:pb-24 sm:pt-4">
        <div className="mx-auto flex max-w-5xl items-center gap-2 sm:gap-3">
          <Btn variant="white" onClick={onBack} className="!px-3 !py-1.5 text-xs sm:!px-4 sm:!py-2 sm:text-sm shrink-0">◀ Back</Btn>
          <h1 className="logo-text min-w-0 flex-1 truncate text-center text-xl font-black uppercase sm:text-3xl md:text-4xl">{title}</h1>
          <div className="shrink-0 text-right">{right}</div>
        </div>
        <div className="mx-auto mt-4 sm:mt-5 max-w-5xl">{children}</div>
      </div>
      <Waves />
    </div>
  );
}

function XpChip({ xp }: { xp: number }) {
  return (
    <span className="cel inline-block rounded-full bg-[#ffd23f] px-3 py-1 text-sm font-black">⭐ {xp} XP</span>
  );
}

/* ---------------- Main menu ---------------- */
export function Menu({
  save, onPlay, onMode, onChars, onAch, onSound,
}: {
  save: Save;
  onPlay: () => void;
  onMode: (m: Mode) => void;
  onChars: () => void;
  onAch: () => void;
  onSound: () => void;
}) {
  const np = nextToPlay(save);
  const started = Object.keys(save.done).length > 0;
  return (
    <div className="screen-bg relative h-full w-full overflow-hidden">
      <div className="thin-scroll relative z-10 mx-auto flex h-full max-w-6xl flex-col items-center gap-4 sm:gap-6 overflow-y-auto px-4 pb-20 pt-4 sm:px-5 md:flex-row md:justify-between md:pt-0">
        <div className="flex w-full max-w-md flex-col items-center gap-3 sm:gap-4 md:items-start md:justify-center md:self-center">
          <div className="text-center md:text-left">
            <div className="cel inline-block rounded-full bg-white px-3 py-0.5 text-[11px] sm:text-xs font-black uppercase tracking-widest">Water Safety Adventure</div>
            <h1 className="logo-text mt-2 text-5xl font-black uppercase leading-none sm:text-6xl lg:text-7xl">Aqua<br />Slash</h1>
          </div>
          <Btn onClick={onPlay} className="w-full !py-3 sm:!py-4 text-xl sm:text-2xl">
            ▶ {started ? 'Continue' : 'Play'}
            <span className="block text-xs font-bold normal-case tracking-normal opacity-70">
              {MODE_INFO[np.mode].name} · Level {np.level} — {LEVELS[np.mode][np.level - 1].title}
            </span>
          </Btn>
          <div className="grid w-full grid-cols-2 gap-2.5 sm:gap-3">
            <Btn variant="blue" onClick={() => onMode('rescue')} className="!px-2 text-xs sm:text-sm">🛟 Rescue Mission</Btn>
            <Btn variant="blue" onClick={() => onMode('self')} className="!px-2 text-xs sm:text-sm">🏊 Self-Rescue</Btn>
            <Btn variant="white" onClick={onChars} className="!px-2 text-xs sm:text-sm">🧍 Character</Btn>
            <Btn variant="white" onClick={onAch} className="!px-2 text-xs sm:text-sm">🏆 Achievements</Btn>
          </div>
          <div className="flex w-full flex-wrap items-center justify-center sm:justify-between gap-2">
            <button onClick={onSound} className="cel rounded-full bg-white px-3 py-1 text-xs sm:text-sm font-black cursor-pointer">
              {save.sound ? '🔊 Sound ON' : '🔇 Sound OFF'}
            </button>
            <XpChip xp={save.xp} />
            <span className="cel rounded-full bg-white px-3 py-1 text-xs sm:text-sm font-black">{rankOf(save.xp)}</span>
          </div>
        </div>
        <div className="relative flex flex-1 items-center justify-center pb-4 md:pb-0">
          <div className="bob cel relative rounded-[2.2rem] bg-white/25 p-3 sm:p-4 backdrop-blur-sm">
            <FigurePreview char={save.char} anim="walk" size={200} />
            <div className="cel absolute -bottom-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#ffd23f] px-4 py-1 text-xs sm:text-sm font-black uppercase">{CHARS[save.char].name}</div>
          </div>
        </div>
      </div>
      <Waves />
    </div>
  );
}

/* ---------------- Character select ---------------- */
export function CharSelect({ save, onPick, onBack }: { save: Save; onPick: (i: number) => void; onBack: () => void }) {
  return (
    <Shell title="Choose Your Swimmer" onBack={onBack}>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {CHARS.map((c, i) => {
          const sel = save.char === i;
          return (
            <button
              key={c.name}
              onClick={() => onPick(i)}
              className={`cel flex flex-col items-center rounded-3xl p-3 transition hover:-translate-y-1 ${sel ? 'bg-[#ffd23f]' : 'bg-white'}`}
            >
              <FigurePreview char={i} anim={sel ? 'wave' : 'idle'} size={150} />
              <span className="text-lg font-black uppercase">{c.name}</span>
              <span className="text-xs font-bold opacity-70">{sel ? '✔ Selected' : 'Tap to select'}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-6 text-center font-bold text-white/90">Your swimmer joins you in every Rescue Mission and Self-Rescue level.</p>
    </Shell>
  );
}

/* ---------------- Level select ---------------- */
export function LevelSelect({
  mode, save, onStart, onBack, onMode,
}: {
  mode: Mode;
  save: Save;
  onStart: (m: Mode, l: number) => void;
  onBack: () => void;
  onMode: (m: Mode) => void;
}) {
  const { isAdmin } = useAdmin();
  const done = [1, 2, 3, 4, 5].filter((l) => save.done[keyOf(mode, l)]).length;
  return (
    <Shell title={MODE_INFO[mode].name} onBack={onBack} right={<XpChip xp={save.xp} />}>
      <div className="mb-4 flex flex-wrap items-center justify-center gap-3">
        {(['rescue', 'self'] as Mode[]).map((m) => (
          <Btn key={m} variant={m === mode ? 'yellow' : 'white'} onClick={() => onMode(m)} className="!py-2 text-sm">
            {MODE_INFO[m].icon} {MODE_INFO[m].name}
          </Btn>
        ))}
        {isAdmin && (
          <span className="cel rounded-full bg-emerald-300 px-3 py-1 text-xs font-black uppercase text-[#0b2545]">
            👑 Admin: All Levels Unlocked
          </span>
        )}
      </div>
      <div className="cel mb-5 rounded-2xl bg-white/90 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-black uppercase">
          <span>{MODE_INFO[mode].blurb}</span>
          <span>{done} / 5</span>
        </div>
        <div className="mt-2 h-3 overflow-hidden rounded-full border-2 border-[#0b2545] bg-[#eceff1]">
          <div className="h-full bg-[#43a047] transition-all" style={{ width: `${done * 20}%` }} />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {LEVELS[mode].map((lv) => {
          const unlocked = isAdmin || isUnlocked(save, mode, lv.n);
          const best = save.done[keyOf(mode, lv.n)];
          return (
            <button
              key={lv.n}
              disabled={!unlocked}
              onClick={() => onStart(mode, lv.n)}
              className={`cel group relative flex flex-col justify-between gap-1 rounded-3xl p-4 text-left transition enabled:hover:-translate-y-1 disabled:opacity-60 cursor-pointer ${best ? 'bg-[#e8fbe9]' : 'bg-white'}`}
            >
              <div>
                <div className="flex items-center gap-3">
                  <span className="cel flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ffd23f] text-2xl">{unlocked ? lv.icon : '🔒'}</span>
                  <div>
                    <div className="text-xs font-black uppercase tracking-widest text-[#1e88e5]">Level {lv.n}</div>
                    <div className="text-lg font-black uppercase leading-tight">{lv.title}</div>
                  </div>
                </div>
                <p className="mt-2 text-sm font-semibold opacity-80">{lv.blurb}</p>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#0b2545]/10 pt-2.5 text-xs font-black uppercase">
                <span className={best ? 'text-emerald-700' : unlocked ? 'text-[#1e88e5]' : 'text-slate-500'}>
                  {!unlocked ? 'Locked — finish previous' : best ? `✔ Best ${best} XP` : 'Ready'}
                </span>
                {unlocked && (
                  <span className="cel rounded-xl bg-[#ffd23f] px-3 py-1 text-[11px] font-black text-[#0b2545] group-hover:bg-amber-300">
                    👁️ Open &amp; Play →
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </Shell>
  );
}

/* ---------------- Achievements ---------------- */
export function Achievements({ save, onBack }: { save: Save; onBack: () => void }) {
  const got = new Set(save.ach);
  return (
    <Shell title="Achievements" onBack={onBack} right={<XpChip xp={save.xp} />}>
      <p className="mb-4 text-center font-black uppercase text-white">{got.size} / {ACHIEVEMENTS.length} unlocked</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ACHIEVEMENTS.map((a) => {
          const on = got.has(a.id);
          return (
            <div key={a.id} className={`cel flex items-center gap-3 rounded-2xl p-3 ${on ? 'bg-[#ffd23f]' : 'bg-white/80'}`}>
              <span className={`cel flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white text-3xl ${on ? '' : 'grayscale'}`}>{on ? a.icon : '🔒'}</span>
              <div>
                <div className="font-black uppercase leading-tight">{a.title}</div>
                <div className="text-xs font-semibold opacity-80">{a.desc}</div>
              </div>
            </div>
          );
        })}
      </div>
    </Shell>
  );
}

/* ---------------- Mission complete ---------------- */
export function Complete({
  result, gained, newAch, save, onNext, onReplay, onLevels, onMenu,
}: {
  result: LevelResult;
  gained: number;
  newAch: string[];
  save: Save;
  onNext: (m: Mode, l: number) => void;
  onReplay: () => void;
  onLevels: () => void;
  onMenu: () => void;
}) {
  const meta = LEVELS[result.mode][result.level - 1];
  const next = nextAfter(result.mode, result.level);
  const finished = result.level === 5;
  return (
    <div className="screen-bg relative h-full w-full overflow-hidden">
      <div className="relative z-10 flex h-full items-center justify-center p-2 sm:p-4">
        <div className="pop cel w-full max-w-2xl rounded-2xl sm:rounded-3xl bg-white p-3 sm:p-5 text-center">
          <div className="flex items-center justify-center gap-2">
            <span className="text-2xl sm:text-4xl">{meta.icon}</span>
            <h1 className="logo-text text-2xl font-black uppercase sm:text-4xl">Mission Complete!</h1>
          </div>
          <p className="mt-0.5 text-xs sm:text-sm font-black uppercase text-[#1e88e5]">
            {MODE_INFO[result.mode].name} · Level {result.level} — {meta.title}
          </p>
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            <div className="cel rounded-xl bg-[#ffd23f] px-2 py-1.5">
              <div className="text-lg sm:text-2xl font-black leading-tight">+{gained}</div>
              <div className="text-[10px] font-black uppercase">XP earned</div>
            </div>
            <div className="cel rounded-xl bg-[#e1f5fe] px-2 py-1.5">
              <div className="text-lg sm:text-2xl font-black leading-tight">{save.xp}</div>
              <div className="text-[10px] font-black uppercase">Total XP</div>
            </div>
            <div className="cel rounded-xl bg-[#e8fbe9] px-2 py-1.5">
              <div className="text-sm sm:text-lg font-black leading-tight pt-0.5">{rankOf(save.xp)}</div>
              <div className="text-[10px] font-black uppercase">Rank</div>
            </div>
          </div>
          {gained < result.xp && <p className="mt-1 text-[11px] font-bold opacity-70">Replays earn half XP.</p>}
          {newAch.length > 0 && (
            <div className="mt-2 rounded-xl border-2 border-dashed border-[#0b2545] bg-[#fff8dc] px-2.5 py-1.5">
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <span className="text-[11px] font-black uppercase">🏆 Unlocked:</span>
                {newAch.map((id) => {
                  const a = ACHIEVEMENTS.find((x) => x.id === id)!;
                  return (
                    <span key={id} className="cel rounded-full bg-[#ffd23f] px-2.5 py-0.5 text-xs font-black">{a.icon} {a.title}</span>
                  );
                })}
              </div>
            </div>
          )}
          {finished && (
            <p className="mt-2 text-xs font-bold">
              {result.mode === 'rescue'
                ? 'Rescue Mission complete! Remember: Shout, Reach, Throw — never go in. Get help!'
                : 'Self-Rescue complete! Stay calm, float, breathe, reach a wall, and tell an adult.'}
            </p>
          )}
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
            {next && (
              <Btn onClick={() => onNext(next.mode, next.level)} className="col-span-2 !py-2 text-sm">
                ▶ Next: {MODE_INFO[next.mode].name} {next.level}
              </Btn>
            )}
            <Btn variant="blue" onClick={onReplay} className="!py-2 text-xs sm:text-sm">↺ Replay</Btn>
            <Btn variant="white" onClick={onLevels} className="!py-2 text-xs sm:text-sm">☰ Levels</Btn>
            {!next && (
              <Btn variant="white" onClick={onMenu} className="col-span-2 !py-2 text-xs sm:text-sm">⌂ Main Menu</Btn>
            )}
          </div>
        </div>
      </div>
      <Waves />
    </div>
  );
}
