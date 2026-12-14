import type { Game } from './game';
import type { Mode } from './types';
import type { Scene } from './scene';
import { Rescue1, Rescue2, Rescue3, Rescue4, Rescue5 } from './rescue';
import { Self1, Self2, Self3, Self4, Self5 } from './selfrescue';

export function makeScene(mode: Mode, level: number, g: Game): Scene {
  if (mode === 'rescue') {
    switch (level) {
      case 1: return new Rescue1(g);
      case 2: return new Rescue2(g);
      case 3: return new Rescue3(g);
      case 4: return new Rescue4(g);
      default: return new Rescue5(g);
    }
  }
  switch (level) {
    case 1: return new Self1(g);
    case 2: return new Self2(g);
    case 3: return new Self3(g);
    case 4: return new Self4(g);
    default: return new Self5(g);
  }
}
