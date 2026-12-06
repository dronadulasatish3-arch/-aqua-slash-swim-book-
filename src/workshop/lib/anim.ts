// Tiny keyframe engine: monotone cubic (PCHIP) interpolation per channel.
// Every character / prop pose is a pure function of episode time, so scrubbing works.

export type Keys = [number, Record<string, number>][];
export interface Chan {
  t: number[];
  v: number[];
  m: number[];
}
export type Track = Record<string, Chan>;

export function buildTrack(keys: Keys): Track {
  const tmp: Record<string, [number, number][]> = {};
  const sorted = [...keys].sort((a, b) => a[0] - b[0]);
  for (const [t, o] of sorted) {
    for (const k in o) {
      (tmp[k] ??= []).push([t, o[k]]);
    }
  }
  // Channels first keyed later than t=0 start from their neutral value
  // (position channels excluded: they hold their first value).
  const NEUTRAL: Record<string, number> = { eyeS: 1, smile: 0.6, vis: 1 };
  const SKIP = new Set(["px", "py", "pz"]);
  for (const k in tmp) {
    if (SKIP.has(k)) continue;
    const first = tmp[k][0][0];
    if (first > 0.05) {
      const n = NEUTRAL[k] ?? 0;
      const hold = first - 0.5;
      if (hold > 0.05) tmp[k].unshift([0, n], [hold, n]);
      else tmp[k].unshift([0, n]);
    }
  }
  const out: Track = {};
  for (const k in tmp) {
    const pts = tmp[k];
    const n = pts.length;
    const t = pts.map((p) => p[0]);
    const v = pts.map((p) => p[1]);
    const m: number[] = new Array(n).fill(0);
    if (n > 2) {
      const h: number[] = [];
      const d: number[] = [];
      for (let i = 0; i < n - 1; i++) {
        h[i] = Math.max(t[i + 1] - t[i], 1e-4);
        d[i] = (v[i + 1] - v[i]) / h[i];
      }
      for (let i = 1; i < n - 1; i++) {
        if (d[i - 1] * d[i] <= 0) m[i] = 0;
        else {
          const w1 = 2 * h[i] + h[i - 1];
          const w2 = h[i] + 2 * h[i - 1];
          m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
        }
      }
    }
    out[k] = { t, v, m };
  }
  return out;
}

export function sample(
  tr: Track | undefined,
  time: number,
  base: Record<string, number>,
): Record<string, number> {
  const o: Record<string, number> = { ...base };
  if (!tr) return o;
  for (const k in tr) {
    const { t: ts, v, m } = tr[k];
    const n = ts.length;
    if (time <= ts[0]) {
      o[k] = v[0];
      continue;
    }
    if (time >= ts[n - 1]) {
      o[k] = v[n - 1];
      continue;
    }
    let i = 0;
    while (i < n - 2 && time >= ts[i + 1]) i++;
    const h = ts[i + 1] - ts[i];
    const s = (time - ts[i]) / h;
    const s2 = s * s;
    const s3 = s2 * s;
    o[k] =
      (2 * s3 - 3 * s2 + 1) * v[i] +
      (s3 - 2 * s2 + s) * h * m[i] +
      (-2 * s3 + 3 * s2) * v[i + 1] +
      (s3 - s2) * h * m[i + 1];
  }
  return o;
}
