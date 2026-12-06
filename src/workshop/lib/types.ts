import type { Keys } from "./anim";

export type CastId = "swimmer" | "bystander" | "lifeguard";
export type PropId = "buoy" | "pole" | "marker";
export type Speaker = "narrator" | "bystander" | "swimmer" | "lifeguard" | "dispatcher";
export type V3 = [number, number, number];

export interface Shot {
  t0: number;
  t1: number;
  type: string;
  p0: V3;
  l0: V3;
  p1: V3;
  l1: V3;
  fov: number;
  shake: number;
}

export interface Cue {
  t: number;
  d: number;
  who: Speaker;
  text: string;
}

export interface Stage {
  label: string;
  caption: string;
  action: string; // animation direction used for the production bible
}

export interface Inset {
  t0: number;
  t1: number;
  kind: "phone112" | "energy" | "breath" | "danger" | "rewind" | "tip";
  text?: string;
}

export interface Episode {
  id: string;
  no: number;
  collection: "rescue" | "self-rescue";
  title: string;
  tagline: string;
  steps: Stage[];
  message: { headline: string; body: string };
  note?: string;
  cast: CastId[];
  chars: Partial<Record<CastId, Keys>>;
  props: Partial<Record<PropId, Keys>>;
  shots: Shot[];
  cues: Cue[];
  slowmo: [number, number, number][];
  sfx: [number, "splash" | "whistle" | "whoosh" | "ding" | "bigsplash" | "beep"][];
  insets: Inset[];
  chips?: { t: number; label: string }[];
  breath?: [number, number, "out" | "in" | "rest"][];
}

export const DURATION = 38;
export const STAGE_START = 6;
export const STAGE_LEN = 6;

export function S(
  t0: number,
  t1: number,
  type: string,
  p0: V3,
  l0: V3,
  p1: V3,
  l1: V3,
  fov = 50,
  shake = 0,
): Shot {
  return { t0, t1, type, p0, l0, p1, l1, fov, shake };
}

export function C(t: number, d: number, who: Speaker, text: string): Cue {
  return { t, d, who, text };
}

// Shared bookends -----------------------------------------------------------
export const introShot = (): Shot =>
  S(0, 3, "WATER-LEVEL TRACKING", [-9, 0.05, 3.4], [0, 0.5, -0.5], [-2, 0.05, 3.4], [2, 0.6, -0.5], 55);

export const endShots = (): Shot[] => [
  S(30, 34, "WIDE ORBIT", [13, 4, 12], [0, 0.4, 0], [8, 3.2, 14], [0, 0.4, 0], 48),
  S(34, 38, "OVERHEAD", [0, 20, 3], [0, 0, 0], [0, 27, 0.6], [0, 0, 0], 50),
];

export const commonCues = (title: string, message: string): Cue[] => [
  C(0.7, 2.6, "narrator", "Aqua Slash. Cut through fear of water. One drop at a time."),
  C(3.5, 2.4, "narrator", title),
  C(30.4, 3.4, "narrator", message),
  C(34.5, 3.3, "narrator", "Water safety is everyone's responsibility."),
];
