import type { LevelResult, Mode } from './game/types';
import { ACHIEVEMENTS } from './game/data';

export interface Save {
  xp: number;
  char: number;
  done: Record<string, number>;
  ach: string[];
  sound: boolean;
  touch: boolean;
}

const KEY = 'aqua-slash-save-v1';

export const keyOf = (mode: Mode, level: number) => `${mode}-${level}`;

export function loadSave(): Save {
  const touch =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window ||
      (navigator?.maxTouchPoints ?? 0) > 0 ||
      !!window.matchMedia?.('(pointer: coarse)').matches);
  const base: Save = { xp: 0, char: 0, done: {}, ach: [], sound: true, touch };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...base, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return base;
}

export function writeSave(s: Save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

export function isUnlocked(s: Save, mode: Mode, level: number) {
  return level === 1 || !!s.done[keyOf(mode, level - 1)];
}

export function nextToPlay(s: Save): { mode: Mode; level: number; fresh: boolean } {
  for (const mode of ['rescue', 'self'] as Mode[]) {
    for (let l = 1; l <= 5; l++) {
      if (!s.done[keyOf(mode, l)]) return { mode, level: l, fresh: Object.keys(s.done).length === 0 };
    }
  }
  return { mode: 'rescue', level: 1, fresh: false };
}

export function nextAfter(mode: Mode, level: number): { mode: Mode; level: number } | null {
  if (level < 5) return { mode, level: level + 1 };
  if (mode === 'rescue') return { mode: 'self', level: 1 };
  return null;
}

export function rankOf(xp: number) {
  if (xp < 100) return 'Pool Rookie';
  if (xp < 300) return 'Safety Trainee';
  if (xp < 600) return 'Deck Guardian';
  return 'Aqua Legend';
}

/** Apply a finished level to the save; returns the new save and newly unlocked achievements. */
export function applyResult(s: Save, r: LevelResult): { save: Save; gained: number; newAch: string[] } {
  const k = keyOf(r.mode, r.level);
  const first = !s.done[k];
  const gained = first ? r.xp : Math.floor(r.xp / 2);
  const done = { ...s.done, [k]: Math.max(s.done[k] ?? 0, r.xp) };
  const xp = s.xp + gained;
  const has = new Set(s.ach);
  const got: string[] = [];
  const give = (id: string, cond: boolean) => {
    if (cond && !has.has(id)) {
      has.add(id);
      got.push(id);
    }
  };
  const all = (m: Mode) => [1, 2, 3, 4, 5].every((l) => !!done[keyOf(m, l)]);
  give('first_alert', r.mode === 'rescue' && r.level === 1);
  give('reach_out', r.mode === 'rescue' && r.level === 2);
  give('good_throw', r.mode === 'rescue' && r.level === 3 && !!r.flags.perfectThrow);
  give('watcher', r.mode === 'rescue' && r.level === 4);
  give('cool_head', r.mode === 'rescue' && r.level === 5 && !!r.flags.noUnsafe);
  give('rescue_grad', all('rescue'));
  give('calm', r.mode === 'self' && r.level === 1);
  give('floater', r.mode === 'self' && r.level === 2);
  give('breather', r.mode === 'self' && r.level === 3);
  give('wall_finder', r.mode === 'self' && r.level === 4);
  give('safe_exit', r.mode === 'self' && r.level === 5);
  give('self_grad', all('self'));
  give('xp_300', xp >= 300);
  give('xp_800', xp >= 800);
  void ACHIEVEMENTS;
  return { save: { ...s, xp, done, ach: [...has] }, gained, newAch: got };
}
