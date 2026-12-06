export interface Emit {
  kind: "splash" | "airOut" | "airIn" | "bubble";
  x: number;
  y: number;
  z: number;
  n: number;
  power?: number;
  tx?: number;
  ty?: number;
  tz?: number;
}

export const fxBus = {
  queue: [] as Emit[],
  ripples: [] as { x: number; z: number; s: number }[],
  playing: false,
  clearAll: false,
  onSplash: null as null | ((p: number) => void),
};
