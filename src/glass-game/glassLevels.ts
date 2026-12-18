// ───────────────────────────────────────────────────────────
// Aqua Slash — GLASS WORLD (18 Unique Playable Drop Scenes)
// Each Drop extends Scene from the Rescue Game engine with distinct
// gameplay mechanics, coach supervision, animations, VFX, and XP.
// ───────────────────────────────────────────────────────────

import { Scene, type StepDef } from '../rescue-game/game/scene';
import type { Game } from '../rescue-game/game/game';
import type { InputState } from '../rescue-game/game/types';
import {
  drawFigure,
  poseIdle,
  poseWalk,
  poseSit,
  poseClimb,
  poseTread,
  poseFloat2D,
  poseSwim,
  poseWave,
  type Pose,
} from '../rescue-game/game/figure';
import { LOOK_COACH } from '../rescue-game/game/data';
import {
  W,
  H,
  C,
  clamp,
  lerp,
  rrect,
  txt,
  bubble,
  prompt,
  caption,
} from '../rescue-game/game/art';
import {
  DECK_Y,
  FLOOR_Y,
  LADDER_X,
  POOL_R,
  POOL_X,
  SURF_Y,
  drawGlassHall,
  drawGlassLadder,
  drawGlassWater,
  drawMeterBar,
  drawProgressRing,
} from './glassPoolArt';

abstract class GlassBaseScene extends Scene {
  px = 110;
  py = DECK_Y;
  face: 1 | -1 = 1;
  moving = false;
  coachX = 245;

  protected walkDeck(dt: number, s: InputState, minX = 55, maxX = POOL_X - 24, speed = 155) {
    this.moving = Math.abs(s.ax) > 0.15;
    if (this.moving) {
      this.face = s.ax > 0 ? 1 : -1;
      this.px = clamp(this.px + s.ax * speed * dt, minX, maxX);
    }
  }

  protected poolMove(dt: number, s: InputState, minX = LADDER_X + 20, maxX = POOL_R - 45, speed = 140) {
    this.moving = Math.abs(s.ax) > 0.15;
    if (this.moving) {
      this.face = s.ax > 0 ? 1 : -1;
      this.px = clamp(this.px + s.ax * speed * dt, minX, maxX);
    }
  }

  protected drawCoach(ctx: CanvasRenderingContext2D, cx = this.coachX, cy = DECK_Y, facing: 1 | -1 = -1, say?: string, wave = false) {
    const p = wave ? poseWave(this.t, facing) : poseIdle(this.t, facing);
    drawFigure(ctx, p, LOOK_COACH, cx, cy);
    if (say) {
      bubble(ctx, say, cx, cy - 112, { size: 13, name: 'Coach', maxW: 210 });
    }
  }
}

/* =====================================================================
   DROP 1 — Pool Deck Comfort & Edge Observation
   ===================================================================== */
class GlassDrop1 extends GlassBaseScene {
  mission = 'DROP 1 · POOL DECK COMFORT';
  steps: StepDef[] = [
    { objective: 'Walk slowly (◀ / ▶) to the yellow edge line — do NOT run', tip: 'Wet pool decks are slippery. Walk calmly!' },
    { objective: 'Press ⚡ USE to inspect the Shallow Sign (0.9m) & Ladder', tip: 'Always find the shallow end and steps before entering.' },
    { objective: 'Hold ★ ACTION for 2 seconds to take calm breaths', tip: 'Relax your shoulders and breathe steadily.' },
  ];
  breathe = 0;

  protected setup(step: number, restore: boolean) {
    if (restore || step === 0) {
      this.px = 85;
      this.breathe = 0;
    }
  }

  update(dt: number, s: InputState) {
    this.fx.update(dt);
    if (this.step === 0) {
      this.walkDeck(dt, s, 55, POOL_X - 30, 145);
      if (s.jumpPressed) {
        this.g.sfx('wrong');
        this.g.toast('Walk slowly on the deck — no jumping!', 1.8);
      }
      if (this.px >= POOL_X - 52) this.advance();
    } else if (this.step === 1) {
      this.walkDeck(dt, s, 55, POOL_X - 24, 145);
      if (s.interactPressed && this.px >= POOL_X - 95) {
        this.g.sfx('ding');
        this.advance();
      }
    } else if (this.step === 2) {
      if (s.jumpHeld) {
        this.breathe += dt;
        if (this.breathe >= 2.0) this.advance();
      } else {
        this.breathe = Math.max(0, this.breathe - dt * 0.5);
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawGlassHall(ctx, this.t, { showToys: true });
    drawGlassLadder(ctx, this.step === 1, this.t);
    this.drawCoach(ctx, 215, DECK_Y, -1, this.step === 0 ? 'Walk slowly to the yellow edge!' : undefined);
    const pose = this.moving ? poseWalk(this.t, this.face, 1.0) : poseIdle(this.t, this.face);
    drawFigure(ctx, pose, this.g.look, this.px, DECK_Y);
    drawGlassWater(ctx, this.t);

    if (this.step === 1) prompt(ctx, '⚡ USE (E) — Spot Shallow & Ladder', POOL_X - 25, DECK_Y - 108);
    if (this.step === 2) {
      drawProgressRing(ctx, this.px, DECK_Y - 58, this.breathe / 2.0, 'BREATHE CALMLY...');
      caption(ctx, 'Hold ★ ACTION (Space) to take calm breaths', H - 28);
    }
  }
}

/* =====================================================================
   DROP 2 — Sitting Comfortably on Pool Steps
   ===================================================================== */
class GlassDrop2 extends GlassBaseScene {
  mission = 'DROP 2 · SITTING ON POOL STEPS';
  steps: StepDef[] = [
    { objective: 'Walk (▶) to the pool steps & rail', tip: 'Steps let you feel the water calmly first.' },
    { objective: 'Press ⚡ USE to hold the rail and sit on the first step', tip: 'Keep your hands steady on the rail.' },
    { objective: 'Tap or hold ★ ACTION to kick your feet gently in water', tip: 'Relax and enjoy the cool splashes!' },
  ];
  seated = false;
  kickProg = 0;

  protected setup(step: number) {
    this.seated = step >= 2;
    if (step === 0) {
      this.px = 95;
      this.kickProg = 0;
    }
  }

  update(dt: number, s: InputState) {
    this.fx.update(dt);
    if (this.step === 0) {
      this.walkDeck(dt, s, 55, POOL_X - 18, 150);
      if (this.px >= POOL_X - 48) this.advance();
    } else if (this.step === 1) {
      if (s.interactPressed || s.jumpPressed) {
        this.seated = true;
        this.px = POOL_X - 4;
        this.g.sfx('splash');
        this.fx.burst(POOL_X + 20, SURF_Y, 6);
        this.advance();
      }
    } else if (this.step === 2) {
      if (s.jumpHeld || s.interactHeld) {
        this.kickProg += dt * 0.4;
        if (Math.random() < dt * 8) this.fx.burst(POOL_X + 26, SURF_Y, 2);
        if (this.kickProg >= 1) this.advance();
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawGlassHall(ctx, this.t);
    drawGlassLadder(ctx, this.step <= 1, this.t);
    this.drawCoach(ctx, 210, DECK_Y, 1, this.step === 2 ? 'Gentle kicks — feel the water!' : undefined);

    if (this.seated) {
      const p = poseSit(this.t, 1, false);
      if (this.step === 2) {
        p.legF = { a: 1.5, b: -1.35 + Math.sin(this.t * 9) * 0.38 };
        p.legB = { a: 1.45, b: -1.35 - Math.sin(this.t * 9) * 0.38 };
      }
      drawFigure(ctx, p, this.g.look, POOL_X - 8, DECK_Y + 4);
    } else {
      const p = this.moving ? poseWalk(this.t, this.face, 1.0) : poseIdle(this.t, this.face);
      drawFigure(ctx, p, this.g.look, this.px, DECK_Y);
    }
    drawGlassWater(ctx, this.t);
    this.fx.draw(ctx);

    if (this.step === 1) prompt(ctx, '⚡ USE (E) — Sit on Step', POOL_X, DECK_Y - 108);
    if (this.step === 2) drawMeterBar(ctx, 'RELAX', this.kickProg, '#38bdf8');
  }
}

/* =====================================================================
   DROP 3 — Safe Basic Pool Entry
   ===================================================================== */
class GlassDrop3 extends GlassBaseScene {
  mission = 'DROP 3 · SAFE POOL ENTRY';
  steps: StepDef[] = [
    { objective: 'Walk to the ladder and wait for Coach READY signal', tip: 'Never enter until your coach says Ready!' },
    { objective: 'Press ⚡ USE to hold the rails', tip: 'Face the ladder and grip both rails.' },
    { objective: 'Hold ▼ DOWN or ★ ACTION to climb down step by step', tip: 'Slide in slowly, feet first!' },
  ];
  waitT = 0;
  ready = false;
  rung = 0; // 0..1

  protected setup(step: number) {
    if (step === 0) {
      this.px = 100;
      this.waitT = 0;
      this.ready = false;
      this.rung = 0;
    }
  }

  update(dt: number, s: InputState) {
    this.fx.update(dt);
    if (this.step === 0) {
      this.walkDeck(dt, s, 55, POOL_X - 18, 150);
      this.waitT += dt;
      if (this.waitT >= 2.2) {
        if (!this.ready) {
          this.ready = true;
          this.g.sfx('whistle');
        }
        if (this.px >= POOL_X - 45) this.advance();
      } else if (s.jumpPressed) {
        this.g.sfx('wrong');
        this.g.toast('Wait for Coach READY signal!', 1.5);
      }
    } else if (this.step === 1) {
      if (s.interactPressed) {
        this.px = LADDER_X - 10;
        this.g.sfx('click');
        this.advance();
      }
    } else if (this.step === 2) {
      if (s.ay > 0.3 || s.jumpHeld) {
        this.rung = clamp(this.rung + dt * 0.45, 0, 1);
        if (Math.random() < dt * 4) this.fx.bubble(LADDER_X + 10, SURF_Y + 30);
        if (this.rung >= 1) {
          this.g.sfx('splash');
          this.fx.burst(LADDER_X + 20, SURF_Y, 10);
          this.advance();
        }
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawGlassHall(ctx, this.t);
    drawGlassLadder(ctx, this.step >= 1, this.t);
    this.drawCoach(ctx, 210, DECK_Y, 1, this.ready ? 'READY! Hold rails & step down!' : 'Wait for my signal...');

    if (this.step <= 1) {
      const p = this.moving ? poseWalk(this.t, this.face, 1.0) : poseIdle(this.t, this.face);
      drawFigure(ctx, p, this.g.look, this.px, DECK_Y);
    } else {
      const y = lerp(DECK_Y + 18, SURF_Y + 62, this.rung);
      const p = this.rung < 0.95 ? poseClimb(-1, this.rung * 2.5) : poseTread(this.t, 1, 0.2);
      drawFigure(ctx, p, this.g.look, LADDER_X + 20, y, { anchor: 'hip' });
    }
    drawGlassWater(ctx, this.t);
    this.fx.draw(ctx);

    if (this.step === 1) prompt(ctx, '⚡ USE (E) — Hold Rails', LADDER_X, DECK_Y - 108);
    if (this.step === 2) drawMeterBar(ctx, 'ENTRY', this.rung, '#22c55e');
  }
}

/* =====================================================================
   DROP 4 — Safe Basic Pool Exit
   ===================================================================== */
class GlassDrop4 extends GlassBaseScene {
  mission = 'DROP 4 · SAFE POOL EXIT';
  steps: StepDef[] = [
    { objective: 'Swim/walk (◀) in shallow water to the ladder', tip: 'Head calmly toward the steps or ladder.' },
    { objective: 'Press ⚡ USE to grab the rails, then hold ▲ UP / ★ ACTION to climb', tip: 'Climb one rung at a time!' },
    { objective: 'Walk (◀) safely away from the pool edge', tip: 'Step back from the edge after exiting.' },
  ];
  climb = 0;

  protected setup(step: number) {
    if (step === 0) {
      this.px = 600;
      this.climb = 0;
    }
  }

  update(dt: number, s: InputState) {
    this.fx.update(dt);
    if (this.step === 0) {
      this.poolMove(dt, s, LADDER_X + 16, POOL_R - 40, 165);
      if (this.px <= LADDER_X + 34) this.advance();
    } else if (this.step === 1) {
      if (s.interactHeld || s.ay < -0.3 || s.jumpHeld) {
        this.climb = clamp(this.climb + dt * 0.5, 0, 1);
        if (this.climb >= 1) {
          this.px = POOL_X - 24;
          this.g.sfx('ding');
          this.advance();
        }
      }
    } else if (this.step === 2) {
      this.walkDeck(dt, s, 50, POOL_X - 18, 155);
      if (this.px <= 145) this.advance();
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawGlassHall(ctx, this.t);
    drawGlassLadder(ctx, this.step <= 1, this.t);
    this.drawCoach(ctx, 200, DECK_Y, 1, this.step === 2 ? 'Step back from the edge — well done!' : undefined);

    if (this.step === 0) {
      const p = this.moving ? poseSwim(this.t, this.face, 1.0) : poseTread(this.t, this.face, 0.25);
      drawFigure(ctx, p, this.g.look, this.px, SURF_Y + 34, { anchor: 'hip' });
    } else if (this.step === 1) {
      const y = lerp(SURF_Y + 55, DECK_Y + 10, this.climb);
      drawFigure(ctx, poseClimb(-1, this.climb * 2.5), this.g.look, LADDER_X + 20, y, { anchor: 'hip' });
    } else {
      const p = this.moving ? poseWalk(this.t, this.face, 1.0) : poseIdle(this.t, this.face);
      drawFigure(ctx, p, this.g.look, this.px, DECK_Y);
    }
    drawGlassWater(ctx, this.t);
    if (this.step === 1) drawMeterBar(ctx, 'CLIMB', this.climb, '#22c55e');
  }
}

/* =====================================================================
   DROP 5 — Water Touch & Body Familiarity
   ===================================================================== */
class GlassDrop5 extends GlassBaseScene {
  mission = 'DROP 5 · WATER TOUCH';
  steps: StepDef[] = [
    { objective: 'Press ★ ACTION or ⚡ USE to touch & scoop water with your hands', tip: 'Reach down and feel the cool water on your hands & arms.' },
    { objective: 'Press ★ ACTION again to pour water onto your shoulders', tip: 'Lift your hands up and pour gently over your shoulders.' },
    { objective: 'Hold ▼ DOWN or ★ ACTION to bend down to neck depth', tip: 'Stay relaxed as water reaches your neck!' },
  ];
  duck = 0;
  armAnim = 0;

  protected setup(step: number) {
    if (step === 0) {
      this.px = 490;
      this.duck = 0;
      this.armAnim = 0;
    }
  }

  update(dt: number, s: InputState) {
    this.fx.update(dt);
    this.poolMove(dt, s, POOL_X + 60, POOL_R - 60, 120);
    if (this.armAnim > 0) this.armAnim = Math.max(0, this.armAnim - dt);

    if (this.step === 0 && (s.jumpPressed || s.interactPressed)) {
      this.armAnim = 0.65;
      this.fx.burst(this.px + this.face * 22, SURF_Y, 10);
      this.g.sfx('water');
      this.advance();
    } else if (this.step === 1 && (s.jumpPressed || s.interactPressed)) {
      this.armAnim = 0.65;
      this.fx.burst(this.px, SURF_Y - 14, 12);
      this.g.sfx('splash');
      this.advance();
    } else if (this.step === 2) {
      if (s.ay > 0.3 || s.jumpHeld) {
        this.duck = clamp(this.duck + dt * 0.55, 0, 1);
        if (Math.random() < dt * 4) this.g.sfx('bubble');
        if (this.duck >= 1) this.advance();
      } else {
        this.duck = Math.max(0, this.duck - dt * 0.3);
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawGlassHall(ctx, this.t);
    drawGlassLadder(ctx, false, this.t);
    this.drawCoach(ctx, 235, DECK_Y, 1, 'Touch water with hands, pour on shoulders, bend to neck!');
    const y = SURF_Y + 32 + this.duck * 28;
    const p = this.moving ? poseSwim(this.t, this.face, 0.9) : poseTread(this.t, this.face, 0.25);
    if (this.step === 0) {
      // Hands reaching forward/down to touch the water surface
      const reach = 0.55 + Math.sin(this.t * 4) * 0.15;
      p.armF = { a: reach, b: 0.35 };
      p.armB = { a: reach - 0.15, b: 0.35 };
    } else if (this.step === 1 || this.armAnim > 0) {
      // Hands lifting up toward shoulders/arms
      p.armF = { a: 2.25, b: -1.35 };
      p.armB = { a: 2.15, b: -1.35 };
    }
    drawFigure(ctx, p, this.g.look, this.px, y, { anchor: 'hip' });
    drawGlassWater(ctx, this.t);
    this.fx.draw(ctx);
    if (this.step === 2) drawMeterBar(ctx, 'NECK', this.duck, '#0ea5e9');
  }
}

/* =====================================================================
   DROP 6 — Splash Tolerance & Willing Face Splashing
   ===================================================================== */
class GlassDrop6 extends GlassBaseScene {
  mission = 'DROP 6 · FACE SPLASHING';
  steps: StepDef[] = [
    { objective: 'Press ⚡ USE to cup water in both hands at the surface', tip: 'Reach your hands into the water to scoop.' },
    { objective: 'Press ★ ACTION 3 times to splash cheeks & face calmly!', tip: 'Splash, blink, and smile — no wiping!' },
  ];
  splashes = 0;
  splashAnim = 0;

  protected setup(step: number) {
    if (step === 0) {
      this.px = 520;
      this.splashes = 0;
      this.splashAnim = 0;
    }
  }

  update(dt: number, s: InputState) {
    this.fx.update(dt);
    this.poolMove(dt, s, POOL_X + 60, POOL_R - 60, 120);
    if (this.splashAnim > 0) this.splashAnim = Math.max(0, this.splashAnim - dt);

    if (this.step === 0 && (s.interactPressed || s.jumpPressed)) {
      this.g.sfx('water');
      this.fx.burst(this.px + this.face * 20, SURF_Y, 8);
      this.advance();
    } else if (this.step === 1 && (s.jumpPressed || s.interactPressed)) {
      this.splashes++;
      this.splashAnim = 0.5;
      this.g.sfx('splash');
      this.fx.burst(this.px, SURF_Y - 22, 14);
      if (this.splashes >= 3) this.advance();
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawGlassHall(ctx, this.t, { showToys: true });
    drawGlassLadder(ctx, false, this.t);
    this.drawCoach(ctx, 235, DECK_Y, 1, `Cup water & splash face! (${this.splashes}/3)`);
    const p = poseTread(this.t, this.face, 0.25);
    if (this.step === 0) {
      p.armF = { a: 0.65, b: 0.4 };
      p.armB = { a: 0.55, b: 0.4 };
    } else if (this.splashAnim > 0) {
      // Hands lifting to splash face
      p.armF = { a: 2.35, b: -1.55 };
      p.armB = { a: 2.25, b: -1.55 };
    } else {
      p.armF = { a: 1.1, b: -0.7 };
      p.armB = { a: 1.0, b: -0.7 };
    }
    drawFigure(ctx, p, this.g.look, this.px, SURF_Y + 34, { anchor: 'hip' });
    drawGlassWater(ctx, this.t);
    this.fx.draw(ctx);
    if (this.step === 1) drawMeterBar(ctx, 'SPLASH', this.splashes / 3, '#38bdf8');
  }
}

/* =====================================================================
   DROPS 7–10 — Shared Bubble / Submersion Helper
   ===================================================================== */
class BubbleDrillScene extends GlassBaseScene {
  dip = 0; // 0 = above water, 1 = target depth
  prog = 0;
  cycles = 0;
  needCycles = 1;
  dipDepth = 26;
  targetSec = 2.5;
  labelName = 'BUBBLES';
  useWall = false;

  constructor(
    g: Game,
    public mission: string,
    public steps: StepDef[],
    cfg: { needCycles?: number; dipDepth?: number; targetSec?: number; labelName?: string; useWall?: boolean },
  ) {
    super(g);
    this.needCycles = cfg.needCycles ?? 1;
    this.dipDepth = cfg.dipDepth ?? 26;
    this.targetSec = cfg.targetSec ?? 2.5;
    this.labelName = cfg.labelName ?? 'BUBBLES';
    this.useWall = cfg.useWall ?? false;
  }

  protected setup(step: number) {
    if (step === 0) {
      this.px = this.useWall ? POOL_X + 46 : 510;
      this.dip = 0;
      this.prog = 0;
      this.cycles = 0;
    }
  }

  update(dt: number, s: InputState) {
    this.fx.update(dt);
    this.poolMove(dt, s, POOL_X + 42, POOL_R - 55, 115);

    const blowing = s.jumpHeld || s.ay > 0.3;
    if (blowing) {
      this.dip = clamp(this.dip + dt * 2.5, 0, 1);
      if (this.dip > 0.55) {
        this.prog += dt / this.targetSec;
        if (Math.random() < dt * 11) this.fx.bubble(this.px + this.face * 10, SURF_Y + 6);
        if (Math.random() < dt * 3.5) this.g.sfx('bubble');
      }
      if (this.prog >= 1) {
        if (this.needCycles > 1) {
          this.cycles++;
          this.prog = 0;
          this.g.sfx('ding');
          if (this.cycles >= this.needCycles) this.advance();
        } else {
          this.advance();
        }
      }
    } else {
      this.dip = clamp(this.dip - dt * 2.5, 0, 1);
      if (this.needCycles === 1 && this.prog > 0 && this.step === 0) {
        this.prog = Math.max(0, this.prog - dt * 0.15);
      }
    }

    if (this.step === 1 && !blowing && this.dip < 0.2) {
      this.advance();
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawGlassHall(ctx, this.t);
    drawGlassLadder(ctx, false, this.t);
    const coachTxt =
      this.needCycles > 1
        ? `Breath cycle ${this.cycles}/${this.needCycles} — inhale up, bubbles below!`
        : this.steps[this.step]?.tip;
    this.drawCoach(ctx, 225, DECK_Y, 1, coachTxt);

    const y = SURF_Y + 26 + this.dip * this.dipDepth;
    const p = this.moving ? poseSwim(this.t, this.face, 0.9) : poseTread(this.t, this.face, 0.25);
    if (this.useWall && this.px < POOL_X + 75) {
      p.armB = { a: -1.4, b: 0 };
      p.armF = { a: -1.4, b: 0 };
    }
    drawFigure(ctx, p, this.g.look, this.px, y, { anchor: 'hip' });
    drawGlassWater(ctx, this.t);
    this.fx.draw(ctx);

    const ratio = this.needCycles > 1 ? (this.cycles + this.prog) / this.needCycles : this.prog;
    drawMeterBar(ctx, this.labelName, ratio, '#22d3ee');
    if (this.dip > 0.55) {
      drawProgressRing(ctx, this.px, SURF_Y - 40, this.prog, 'BLOWING BUBBLES...', '#22d3ee');
    }
  }
}

/* =====================================================================
   DROP 11 — Assisted Back Float
   ===================================================================== */
class GlassDrop11 extends GlassBaseScene {
  mission = 'DROP 11 · ASSISTED BACK FLOAT';
  steps: StepDef[] = [
    { objective: 'Swim/walk (▶) to Coach Maya in shallow water', tip: 'Your coach supports your head & back.' },
    { objective: 'Hold ★ ACTION to lie back (ears in water, tummy up) for 4s', tip: 'Relax and breathe normally!' },
    { objective: 'Press ▲ UP to tuck knees and stand calmly', tip: 'Tuck knees to chest and plant feet.' },
  ];
  floatT = 0;

  protected setup(step: number) {
    if (step === 0) {
      this.px = 380;
      this.floatT = 0;
    }
  }

  update(dt: number, s: InputState) {
    this.fx.update(dt);
    if (this.step === 0) {
      this.poolMove(dt, s, POOL_X + 45, POOL_R - 80, 140);
      if (this.px >= 520) this.advance();
    } else if (this.step === 1) {
      if (s.jumpHeld) {
        this.floatT += dt;
        if (this.floatT >= 4.0) this.advance();
      } else {
        this.floatT = Math.max(0, this.floatT - dt * 0.4);
      }
    } else if (this.step === 2) {
      if (s.ay < -0.3 || s.jumpPressed || s.interactPressed) {
        this.g.sfx('ok');
        this.advance();
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawGlassHall(ctx, this.t);
    drawGlassLadder(ctx, false, this.t);
    // Coach standing in shallow water supporting at x=560
    drawFigure(ctx, poseTread(this.t, -1, 0.15), LOOK_COACH, 595, SURF_Y + 34, { anchor: 'hip' });
    bubble(ctx, 'Ears in water, tummy up!', 595, SURF_Y - 75, { size: 13, name: 'Coach', maxW: 190 });

    const floating = this.step === 1 && this.floatT > 0.1;
    const p: Pose = floating
      ? poseFloat2D(this.t, -1)
      : this.moving
      ? poseSwim(this.t, this.face, 1.0)
      : poseTread(this.t, this.face, 0.2);
    drawFigure(ctx, p, this.g.look, this.px, floating ? SURF_Y + 6 : SURF_Y + 34, { anchor: 'hip' });
    drawGlassWater(ctx, this.t);
    if (this.step === 1) drawProgressRing(ctx, this.px, SURF_Y - 45, this.floatT / 4.0, 'BACK FLOAT...');
  }
}

/* =====================================================================
   DROP 12 — Supported Kicking
   ===================================================================== */
class GlassDrop12 extends GlassBaseScene {
  mission = 'DROP 12 · SUPPORTED KICKING';
  steps: StepDef[] = [
    { objective: 'Move (◀) to the pool wall & press ⚡ USE to hold on', tip: 'Hold the wall with both hands.' },
    { objective: 'Hold or tap ★ ACTION to kick smoothly from your hips!', tip: 'Keep legs long and kicks small.' },
  ];
  kickMeter = 0;

  protected setup(step: number) {
    if (step === 0) {
      this.px = 500;
      this.kickMeter = 0;
    }
  }

  update(dt: number, s: InputState) {
    this.fx.update(dt);
    if (this.step === 0) {
      this.poolMove(dt, s, POOL_X + 46, POOL_R - 60, 150);
      if (this.px <= POOL_X + 85 && s.interactPressed) {
        this.px = POOL_X + 66;
        this.g.sfx('click');
        this.advance();
      }
    } else if (this.step === 1) {
      if (s.jumpHeld) {
        this.kickMeter += dt * 0.28;
        if (Math.random() < dt * 12) this.fx.burst(this.px + 60, SURF_Y, 3);
        if (this.kickMeter >= 1) this.advance();
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawGlassHall(ctx, this.t);
    drawGlassLadder(ctx, false, this.t);
    this.drawCoach(ctx, 225, DECK_Y, 1, 'Long loose legs — kick from your hips!');
    const p = this.step === 1 ? poseSwim(this.t, -1, 1.3) : this.moving ? poseSwim(this.t, this.face, 1) : poseTread(this.t, this.face, 0.2);
    if (this.step === 1) {
      p.armF = { a: -1.5, b: 0 };
      p.armB = { a: -1.5, b: 0 };
    }
    drawFigure(ctx, p, this.g.look, this.px, this.step === 1 ? SURF_Y + 8 : SURF_Y + 34, { anchor: 'hip' });
    drawGlassWater(ctx, this.t);
    this.fx.draw(ctx);
    if (this.step === 0 && this.px <= POOL_X + 95) prompt(ctx, '⚡ USE (E) — Hold Wall', POOL_X + 60, SURF_Y - 70);
    if (this.step === 1) drawMeterBar(ctx, 'KICK', this.kickMeter, '#22c55e');
  }
}

/* =====================================================================
   DROP 14 — Voluntary Eyes Open Underwater (Discover 3 Objects)
   ===================================================================== */
class GlassDrop14 extends GlassBaseScene {
  mission = 'DROP 14 · EYES OPEN UNDERWATER';
  steps: StepDef[] = [
    { objective: 'Hold ▼ DOWN to submerge, then press ⚡ USE near each of the 3 pool toys!', tip: 'Open your eyes gently underwater to spot toys.' },
    { objective: 'Release ▼ DOWN / press ▲ UP to surface and blink!', tip: 'Come up calmly and smile!' },
  ];
  toys = [
    { x: 430, y: 390, icon: '⭐', name: 'Starfish', found: false },
    { x: 580, y: 375, icon: '🟡', name: 'Dive Ring', found: false },
    { x: 720, y: 405, icon: '🐠', name: 'Toy Fish', found: false },
  ];
  under = 0;

  protected setup(step: number) {
    if (step === 0) {
      this.px = 380;
      this.under = 0;
      this.toys.forEach((t) => (t.found = false));
    }
  }

  update(dt: number, s: InputState) {
    this.fx.update(dt);
    this.poolMove(dt, s, POOL_X + 45, POOL_R - 50, 155);
    const submerging = s.ay > 0.3 || s.jumpHeld;
    this.under = clamp(this.under + (submerging ? 1 : -1) * dt * 2.5, 0, 1);

    if (this.step === 0 && this.under > 0.55) {
      if (Math.random() < dt * 7) this.fx.bubble(this.px, SURF_Y + 45);
      for (const toy of this.toys) {
        if (!toy.found && Math.abs(toy.x - this.px) < 75 && s.interactPressed) {
          toy.found = true;
          this.g.sfx('ding');
          this.g.toast(`Spotted ${toy.icon} ${toy.name}!`, 1.4);
        }
      }
      if (this.toys.every((t) => t.found)) this.advance();
    } else if (this.step === 1 && this.under < 0.2) {
      this.advance();
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawGlassHall(ctx, this.t);
    drawGlassLadder(ctx, false, this.t);
    this.drawCoach(ctx, 225, DECK_Y, 1, `Found ${this.toys.filter((t) => t.found).length}/3 toys underwater!`);

    const y = SURF_Y + 30 + this.under * 85;
    const p = this.moving ? poseSwim(this.t, this.face, 1.0) : poseTread(this.t, this.face, 0.2);
    drawFigure(ctx, p, this.g.look, this.px, y, { anchor: 'hip' });
    drawGlassWater(ctx, this.t);

    for (const toy of this.toys) {
      ctx.save();
      ctx.translate(toy.x, toy.y);
      rrect(ctx, -20, -20, 40, 40, 20, toy.found ? '#86efac' : '#ffd23f', 3);
      ctx.font = '20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(toy.icon, 0, 1);
      ctx.restore();
    }
    this.fx.draw(ctx);
  }
}

/* =====================================================================
   DROP 15 — Full Submersion & Calm Return
   ===================================================================== */
class GlassDrop15 extends GlassBaseScene {
  mission = 'DROP 15 · SUBMERSION & CALM RETURN';
  steps: StepDef[] = [
    { objective: 'Hold ▼ DOWN to go fully underwater & stay still for 2.5s', tip: 'Blow gentle bubbles and stay relaxed.' },
    { objective: 'Press ▲ UP or ★ ACTION to push up calmly to standing!', tip: 'Return to standing in full control.' },
  ];
  under = 0;
  calmT = 0;

  protected setup(step: number) {
    if (step === 0) {
      this.px = 520;
      this.under = 0;
      this.calmT = 0;
    }
  }

  update(dt: number, s: InputState) {
    this.fx.update(dt);
    if (this.step === 0) {
      if (s.ay > 0.3) {
        this.under = clamp(this.under + dt * 2.2, 0, 1);
        if (this.under > 0.8) {
          this.calmT += dt;
          if (Math.random() < dt * 8) this.fx.bubble(this.px, SURF_Y + 70);
          if (this.calmT >= 2.5) this.advance();
        }
      } else {
        this.under = clamp(this.under - dt * 2.0, 0, 1);
      }
    } else if (this.step === 1) {
      if (s.ay < -0.3 || s.jumpPressed) {
        this.under = 0;
        this.g.sfx('ok');
        this.advance();
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawGlassHall(ctx, this.t);
    drawGlassLadder(ctx, false, this.t);
    this.drawCoach(ctx, 225, DECK_Y, 1, 'Go under, pause calmly, push up slowly!');
    drawFigure(ctx, poseTread(this.t, 1, 0.15), this.g.look, this.px, SURF_Y + 30 + this.under * 80, { anchor: 'hip' });
    drawGlassWater(ctx, this.t);
    this.fx.draw(ctx);
    if (this.step === 0 && this.under > 0.8) {
      drawProgressRing(ctx, this.px, SURF_Y - 30, this.calmT / 2.5, 'CALM PAUSE...');
    }
  }
}

/* =====================================================================
   DROP 16 — Safe Supervised Entry
   ===================================================================== */
class GlassDrop16 extends GlassBaseScene {
  mission = 'DROP 16 · SAFE SUPERVISED ENTRY';
  steps: StepDef[] = [
    { objective: 'Walk (▶) to the pool edge & press ⚡ USE to sit safely', tip: 'Sit on the edge and wait for Coach signal.' },
    { objective: 'Wait for Coach ALL CLEAR, then press ▼ DOWN or ★ ACTION to lower in!', tip: 'Turn, hold the edge, and lower in feet-first.' },
  ];
  waitT = 0;
  clear = false;
  lower = 0;

  protected setup(step: number) {
    if (step === 0) {
      this.px = 110;
      this.waitT = 0;
      this.clear = false;
      this.lower = 0;
    }
  }

  update(dt: number, s: InputState) {
    this.fx.update(dt);
    if (this.step === 0) {
      this.walkDeck(dt, s, 55, POOL_X - 10, 150);
      if (this.px >= POOL_X - 42 && s.interactPressed) {
        this.px = POOL_X - 4;
        this.g.sfx('click');
        this.advance();
      }
    } else if (this.step === 1) {
      this.waitT += dt;
      if (this.waitT >= 2.0 && !this.clear) {
        this.clear = true;
        this.g.sfx('whistle');
      }
      if (this.clear && (s.ay > 0.3 || s.jumpHeld)) {
        this.lower = clamp(this.lower + dt * 0.7, 0, 1);
        if (this.lower >= 1) {
          this.g.sfx('splash');
          this.fx.burst(POOL_X + 35, SURF_Y, 10);
          this.advance();
        }
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawGlassHall(ctx, this.t);
    drawGlassLadder(ctx, false, this.t);
    this.drawCoach(ctx, 210, DECK_Y, 1, this.clear ? 'ALL CLEAR! Lower in safely!' : 'Sit on edge & wait for signal...');
    if (this.step === 0) {
      drawFigure(ctx, this.moving ? poseWalk(this.t, this.face, 1) : poseIdle(this.t, this.face), this.g.look, this.px, DECK_Y);
    } else {
      const x = lerp(POOL_X - 2, POOL_X + 38, this.lower);
      const y = lerp(DECK_Y + 6, SURF_Y + 34, this.lower);
      drawFigure(ctx, this.lower < 0.2 ? poseSit(this.t, 1) : poseTread(this.t, 1, 0.2), this.g.look, x, y, { anchor: 'hip' });
    }
    drawGlassWater(ctx, this.t);
    this.fx.draw(ctx);
    if (this.step === 0 && this.px >= POOL_X - 48) prompt(ctx, '⚡ USE (E) — Sit on Edge', POOL_X, DECK_Y - 108);
  }
}

/* =====================================================================
   DROP 17 — Supervised Jump Entry
   ===================================================================== */
class GlassDrop17 extends GlassBaseScene {
  mission = 'DROP 17 · SUPERVISED JUMP ENTRY';
  steps: StepDef[] = [
    { objective: 'Wait at the edge for Coach to shout "JUMP!"', tip: 'Only jump when your coach is ready in the water.' },
    { objective: 'Press ★ ACTION to jump in FEET FIRST!', tip: 'Feet first — never dive headfirst!' },
    { objective: 'Swim back (◀) to the pool wall safely', tip: 'Surface calmly and swim back to the wall.' },
  ];
  waitT = 0;
  canJump = false;
  jumpT = 0;

  protected setup(step: number) {
    if (step === 0) {
      this.px = POOL_X - 18;
      this.waitT = 0;
      this.canJump = false;
      this.jumpT = 0;
    }
  }

  update(dt: number, s: InputState) {
    this.fx.update(dt);
    if (this.step === 0) {
      this.waitT += dt;
      if (this.waitT >= 2.2) {
        this.canJump = true;
        this.g.sfx('whistle');
        this.advance();
      } else if (s.jumpPressed) {
        this.g.sfx('wrong');
        this.g.toast('Wait until Coach says JUMP!', 1.4);
      }
    } else if (this.step === 1) {
      if (s.jumpPressed && this.jumpT === 0) {
        this.jumpT = 0.01;
        this.g.sfx('splash');
      }
      if (this.jumpT > 0) {
        this.jumpT += dt;
        this.px = lerp(POOL_X - 18, POOL_X + 115, clamp(this.jumpT / 1.1, 0, 1));
        if (this.jumpT > 0.65 && this.jumpT < 0.72) this.fx.burst(this.px, SURF_Y, 14);
        if (this.jumpT >= 1.25) this.advance();
      }
    } else if (this.step === 2) {
      this.poolMove(dt, s, POOL_X + 38, POOL_R - 50, 165);
      if (this.px <= POOL_X + 60) this.advance();
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawGlassHall(ctx, this.t);
    drawGlassLadder(ctx, false, this.t);
    drawFigure(ctx, poseTread(this.t, -1, 0.15), LOOK_COACH, POOL_X + 175, SURF_Y + 34, { anchor: 'hip' });
    bubble(ctx, this.canJump ? 'JUMP! Feet first!' : 'Wait for my signal...', POOL_X + 175, SURF_Y - 75, { size: 13, name: 'Coach', maxW: 190 });

    let py = DECK_Y;
    let p: Pose = poseIdle(this.t, 1);
    if (this.step === 1 && this.jumpT > 0) {
      const arc = Math.sin(clamp(this.jumpT / 1.1, 0, 1) * Math.PI);
      py = lerp(DECK_Y, SURF_Y + 34, clamp(this.jumpT / 1.1, 0, 1)) - arc * 55;
      p = poseTread(this.t, 1, 0.4);
    } else if (this.step === 2) {
      py = SURF_Y + 34;
      p = this.moving ? poseSwim(this.t, this.face, 1.1) : poseTread(this.t, this.face, 0.25);
    }
    drawFigure(ctx, p, this.g.look, this.px, py, { anchor: this.step >= 1 ? 'hip' : 'foot' });
    drawGlassWater(ctx, this.t);
    this.fx.draw(ctx);
  }
}

/* =====================================================================
   DROP 18 — Assisted Kicking & Short Movement (Graduation!)
   ===================================================================== */
class GlassDrop18 extends GlassBaseScene {
  mission = 'DROP 18 · ASSISTED KICKING & MOVEMENT';
  steps: StepDef[] = [
    { objective: 'Hold ★ ACTION + ▶ RIGHT to kick & swim across to Coach Maya!', tip: 'Stretch out long and kick smoothly from the hips!' },
  ];

  protected setup() {
    this.px = POOL_X + 55;
  }

  update(dt: number, s: InputState) {
    this.fx.update(dt);
    const boost = s.jumpHeld ? 1.45 : 1.0;
    this.poolMove(dt, s, POOL_X + 40, POOL_R - 40, 145 * boost);
    if (this.moving && Math.random() < dt * 10) this.fx.burst(this.px - this.face * 30, SURF_Y, 2);
    if (this.px >= 760) this.advance();
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawGlassHall(ctx, this.t, { showToys: true });
    drawGlassLadder(ctx, false, this.t);
    drawFigure(ctx, poseWave(this.t, -1), LOOK_COACH, 800, SURF_Y + 32, { anchor: 'hip' });
    bubble(ctx, 'Kick long & smooth — swim to me!', 800, SURF_Y - 78, { size: 13, name: 'Coach', maxW: 200 });

    const p = this.moving ? poseSwim(this.t, this.face, 1.2) : poseTread(this.t, this.face, 0.25);
    drawFigure(ctx, p, this.g.look, this.px, SURF_Y + 12, { anchor: 'hip' });
    drawGlassWater(ctx, this.t);
    this.fx.draw(ctx);
    drawMeterBar(ctx, 'GOAL', clamp((this.px - (POOL_X + 55)) / (760 - (POOL_X + 55)), 0, 1), '#22c55e');
  }
}

/* =====================================================================
   FACTORY — All 18 Playable Glass Drops
   ===================================================================== */
export function makeGlassScene(dropId: number, g: Game): Scene {
  switch (dropId) {
    case 1: return new GlassDrop1(g);
    case 2: return new GlassDrop2(g);
    case 3: return new GlassDrop3(g);
    case 4: return new GlassDrop4(g);
    case 5: return new GlassDrop5(g);
    case 6: return new GlassDrop6(g);
    case 7:
      return new BubbleDrillScene(g, 'DROP 7 · BUBBLE INTRODUCTION', [
        { objective: 'Hold ★ ACTION (or ▼ DOWN) for 2.5s to blow gentle mouth bubbles', tip: 'Inhale above water, dip lips, blow soft bubbles!' },
      ], { targetSec: 2.5, labelName: 'BUBBLES' });
    case 8:
      return new BubbleDrillScene(g, 'DROP 8 · CONTINUOUS BUBBLE BREATHING', [
        { objective: 'Hold ★ ACTION for 1.5s, release to breathe — repeat 5 times!', tip: 'Inhale above, bubble out below, repeat calmly!' },
      ], { needCycles: 5, targetSec: 1.4, labelName: 'RHYTHM' });
    case 9:
      return new BubbleDrillScene(g, 'DROP 9 · PARTIAL FACE SUBMERSION', [
        { objective: 'Hold ★ ACTION (or ▼ DOWN) for 3s to hum bubbles with mouth & nose in water', tip: 'Hum out bubbles smoothly through nose & mouth.' },
      ], { dipDepth: 36, targetSec: 3.0, labelName: 'HUM', useWall: true });
    case 10:
      return new BubbleDrillScene(g, 'DROP 10 · FACE-IN-WATER COMFORT', [
        { objective: 'Hold the wall & hold ★ ACTION for 3s with whole face in water', tip: 'Short, relaxed, gentle bubbles — then lift & smile!' },
      ], { dipDepth: 46, targetSec: 3.0, labelName: 'COMFORT', useWall: true });
    case 11: return new GlassDrop11(g);
    case 12: return new GlassDrop12(g);
    case 13:
      return new BubbleDrillScene(g, 'DROP 13 · FULL FACE SUBMERSION', [
        { objective: 'Hold ★ ACTION (or ▼ DOWN) until whole head dips under with bubbles', tip: 'Bend knees calmly, blow bubbles, then stand!' },
      ], { dipDepth: 66, targetSec: 2.6, labelName: 'SUBMERGE', useWall: true });
    case 14: return new GlassDrop14(g);
    case 15: return new GlassDrop15(g);
    case 16: return new GlassDrop16(g);
    case 17: return new GlassDrop17(g);
    default: return new GlassDrop18(g);
  }
}
