// ───────────────────────────────────────────────────────────
// Aqua Slash — POOL WORLD Save Store
// Separate localStorage key for Pool Drops 19–36 + shared preferences
// ───────────────────────────────────────────────────────────

import { POOL_DROPS, type PoolChapterId } from './poolData';

export interface PoolGameSave {
  xp: number;
  completed: Record<number, number>; // dropId (19..36) -> best XP
  char: number;
  sound: boolean;
  touch: boolean;
}

const KEY = 'aqua-slash-pool-game-v1';

const defaultTouch = () =>
  typeof window !== 'undefined' &&
  (navigator.maxTouchPoints > 0 || window.matchMedia('(pointer: coarse)').matches);

export function loadPoolGameSave(): PoolGameSave {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        xp: typeof p.xp === 'number' ? p.xp : 0,
        completed: p.completed && typeof p.completed === 'object' ? p.completed : {},
        char: typeof p.char === 'number' ? p.char : 0,
        sound: typeof p.sound === 'boolean' ? p.sound : true,
        touch: typeof p.touch === 'boolean' ? p.touch : defaultTouch(),
      };
    }
  } catch {
    /* ignore */
  }
  return { xp: 0, completed: {}, char: 0, sound: true, touch: defaultTouch() };
}

export function writePoolGameSave(s: PoolGameSave) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

export function poolChapterDoneCount(save: PoolGameSave, ch: PoolChapterId): number {
  return POOL_DROPS.filter((d) => d.chapter === ch && save.completed[d.id]).length;
}

export function totalPoolDone(save: PoolGameSave): number {
  return POOL_DROPS.filter((d) => save.completed[d.id]).length;
}
