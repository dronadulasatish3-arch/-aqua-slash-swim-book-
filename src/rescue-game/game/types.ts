export type Mode = 'rescue' | 'self';

export interface HudInfo {
  mission: string;
  objective: string;
  tip: string;
  step: number;
  steps: number;
  progress: number;
  xp: number;
  canCheckpoint: boolean;
}

export interface LevelResult {
  mode: Mode;
  level: number;
  xp: number;
  flags: Record<string, boolean>;
}

export interface InputState {
  ax: number;
  ay: number;
  jumpHeld: boolean;
  interactHeld: boolean;
  jumpPressed: boolean;
  interactPressed: boolean;
  upPressed: boolean;
  downPressed: boolean;
  leftPressed: boolean;
  rightPressed: boolean;
}

export interface GameHandlers {
  onHud: (h: HudInfo) => void;
  onComplete: (r: LevelResult) => void;
}
