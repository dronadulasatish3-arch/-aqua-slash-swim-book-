// ───────────────────────────────────────────────────────────
// Aqua Slash — AQUA GAMES Progress & Achievement Store
// Tracks 6 Water Worlds: Explore, Experience, Challenge, Understand, Complete.
// Also integrates Rescue & Self-Rescue XP from aqua-slash-save-v1.
// ───────────────────────────────────────────────────────────

export type WorldId = 'glass' | 'pool' | 'pond' | 'lake' | 'river' | 'ocean';

export interface WorldProgress {
  explored: string[];     // hotspot IDs discovered
  experienced: boolean;   // interactive water simulation completed
  challenges: number[];   // challenge indices completed (0, 1, 2)
  understood: boolean;    // safety check quiz passed
  completed: boolean;     // world badge earned
}

export interface AquaGamesSave {
  xp: number;
  badges: string[];
  worlds: Record<WorldId, WorldProgress>;
}

const STORAGE_KEY = 'aquaslash-aqua-games-v1';

const emptyWorld = (): WorldProgress => ({
  explored: [],
  experienced: false,
  challenges: [],
  understood: false,
  completed: false,
});

export function defaultAquaGamesSave(): AquaGamesSave {
  return {
    xp: 0,
    badges: [],
    worlds: {
      glass: emptyWorld(),
      pool: emptyWorld(),
      pond: emptyWorld(),
      lake: emptyWorld(),
      river: emptyWorld(),
      ocean: emptyWorld(),
    },
  };
}

export function loadAquaGamesSave(): AquaGamesSave {
  const base = defaultAquaGamesSave();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AquaGamesSave>;
      return {
        xp: parsed.xp ?? 0,
        badges: parsed.badges ?? [],
        worlds: {
          glass: { ...emptyWorld(), ...parsed.worlds?.glass },
          pool: { ...emptyWorld(), ...parsed.worlds?.pool },
          pond: { ...emptyWorld(), ...parsed.worlds?.pond },
          lake: { ...emptyWorld(), ...parsed.worlds?.lake },
          river: { ...emptyWorld(), ...parsed.worlds?.river },
          ocean: { ...emptyWorld(), ...parsed.worlds?.ocean },
        },
      };
    }
  } catch {
    /* ignore */
  }
  return base;
}

export function writeAquaGamesSave(save: AquaGamesSave) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    /* ignore */
  }
}

export function getWorldPercent(wp: WorldProgress, totalHotspots: number, totalChallenges: number): number {
  const explorePart = Math.min(1, wp.explored.length / Math.max(1, totalHotspots)) * 25;
  const expPart = wp.experienced ? 25 : 0;
  const chalPart = Math.min(1, wp.challenges.length / Math.max(1, totalChallenges)) * 30;
  const underPart = wp.understood ? 20 : 0;
  return Math.round(explorePart + expPart + chalPart + underPart);
}
