// ───────────────────────────────────────────────────────────
// Aqua Slash — GLASS WORLD Progress & Badges Store
// Tracks all 18 playable Glass Drops, XP, Chapter Badges, and Master Badge.
// ───────────────────────────────────────────────────────────

export interface GlassGameSave {
  xp: number;
  completed: Record<number, number>; // dropId -> best XP
  char: number;
  sound: boolean;
  touch: boolean;
}

const KEY = 'aquaslash-glass-world-v1';

export function loadGlassGameSave(): GlassGameSave {
  const touch =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window ||
      (navigator?.maxTouchPoints ?? 0) > 0 ||
      !!window.matchMedia?.('(pointer: coarse)').matches);
  const base: GlassGameSave = { xp: 0, completed: {}, char: 0, sound: true, touch };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...base, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return base;
}

export function writeGlassGameSave(s: GlassGameSave) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

export function chapterDoneCount(s: GlassGameSave, chapter: 1 | 2 | 3): number {
  const start = (chapter - 1) * 6 + 1;
  let count = 0;
  for (let i = start; i < start + 6; i++) {
    if (s.completed[i]) count++;
  }
  return count;
}

export function totalGlassDone(s: GlassGameSave): number {
  return Object.keys(s.completed).length;
}
