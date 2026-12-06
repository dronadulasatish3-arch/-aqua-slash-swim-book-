export interface Engine {
  t: number;
  playing: boolean;
  speed: number;
  rate: number;
  duration: number;
  talking: Record<string, boolean>;
}

export function createEngine(duration: number): Engine {
  return { t: 0, playing: false, speed: 1, rate: 1, duration, talking: {} };
}
