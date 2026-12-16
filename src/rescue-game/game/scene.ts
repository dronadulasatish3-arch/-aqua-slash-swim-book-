import type { Game } from './game';
import type { InputState } from './types';
import { Fx } from './fx';

export interface StepDef {
  objective: string;
  tip: string;
}

export abstract class Scene {
  t = 0;
  step = 0;
  checkpoint = 0;
  done = false;
  tipOverride: string | null = null;
  fx = new Fx();
  abstract mission: string;
  abstract steps: StepDef[];

  constructor(public g: Game) {}

  init() {
    this.setup(0, false);
    this.refresh();
  }

  /** Prepare state for a step. `restore` is true when jumping back to a checkpoint. */
  protected abstract setup(step: number, restore: boolean): void;
  abstract update(dt: number, s: InputState): void;
  abstract draw(ctx: CanvasRenderingContext2D): void;
  onTap?(x: number, y: number): void;
  onKey?(key: string): void;

  advance() {
    if (this.done) return;
    this.g.addXp(20);
    this.g.sfx('ok');
    this.tipOverride = null;
    this.step++;
    if (this.step >= this.steps.length) {
      this.step = this.steps.length - 1;
      this.done = true;
      this.g.complete();
      this.refresh();
      return;
    }
    this.checkpoint = this.step;
    this.g.toast('✔ CHECKPOINT SAVED');
    this.setup(this.step, false);
    this.refresh();
  }

  restoreCheckpoint() {
    this.step = this.checkpoint;
    this.tipOverride = null;
    this.setup(this.step, true);
    this.refresh();
    this.g.toast('↺ BACK AT CHECKPOINT');
  }

  say(text: string) {
    this.tipOverride = text;
    this.refresh();
  }

  refresh() {
    this.g.pushHud(this);
  }
}
