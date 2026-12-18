// ───────────────────────────────────────────────────────────
// Aqua Slash — POOL WORLD (18 Unique Playable Drop Scenes: 19–36)
// Pool 1: Water Controller (19–24)
// Pool 2: Movement Master  (25–30)
// Pool 3: Stroke Creator   (31–36)
// ───────────────────────────────────────────────────────────

import { Scene, type StepDef } from '../rescue-game/game/scene';
import type { Game } from '../rescue-game/game/game';
import type { InputState } from '../rescue-game/game/types';
import {
  drawFigure,
  poseIdle,
  poseWalk,
  poseClimb,
  poseTread,
  poseFloat2D,
  poseSwim,
  poseWave,
  type Pose,
} from '../rescue-game/game/figure';
import { LOOK_COACH } from '../rescue-game/game/data';
import {
  H,
  clamp,
  lerp,
  bubble,
  prompt,
  caption,
} from '../rescue-game/game/art';
import {
  P_DECK_Y,
  P_LADDER_X,
  P_POOL_R,
  P_POOL_X,
  P_SURF_Y,
  drawPoolHall,
  drawPoolLadder,
  drawPoolWater,
  drawPoolMeter,
  drawTargetRing,
} from './poolArt';

abstract class PoolBaseScene extends Scene {
  px = 100;
  py = P_DECK_Y;
  face: 1 | -1 = 1;
  moving = false;
  coachX = 165;

  protected walkDeck(dt: number, s: InputState, minX = 45, maxX = P_POOL_X - 24, speed = 155) {
    this.moving = Math.abs(s.ax) > 0.15;
    if (this.moving) {
      this.face = s.ax > 0 ? 1 : -1;
      this.px = clamp(this.px + s.ax * speed * dt, minX, maxX);
    }
  }

  protected poolMove(dt: number, s: InputState, minX = P_LADDER_X + 24, maxX = P_POOL_R - 45, speed = 145) {
    this.moving = Math.abs(s.ax) > 0.15;
    if (this.moving) {
      this.face = s.ax > 0 ? 1 : -1;
      this.px = clamp(this.px + s.ax * speed * dt, minX, maxX);
    }
  }

  protected drawCoach(
    ctx: CanvasRenderingContext2D,
    cx = this.coachX,
    cy = P_DECK_Y,
    facing: 1 | -1 = -1,
    say?: string,
    wave = false,
  ) {
    const p = wave ? poseWave(this.t, facing) : poseIdle(this.t, facing);
    drawFigure(ctx, p, LOOK_COACH, cx, cy);
    if (say) {
      bubble(ctx, say, cx, cy - 112, { size: 12.5, name: 'Coach', maxW: 215 });
    }
  }
}

// ── DROP 19: Water Entry & Confidence ──
class Drop19Entry extends PoolBaseScene {
  mission = 'DROP 19 · WATER ENTRY & CONFIDENCE';
  steps: StepDef[] = [
    { objective: 'Walk to the pool edge and press USE to check the 1.2 m depth sign', tip: 'Always check water depth before entering.' },
    { objective: 'Wait for Coach READY signal, then hold DOWN / ACTION on the ladder', tip: 'Face the ladder and climb down calmly feet-first.' },
    { objective: 'Walk to the 5 m marker in chest-deep water and hold balance', tip: 'Keep knees soft and arms relaxed for balance.' },
  ];
  readyTimer = 0;
  ready = false;
  climbProg = 0;
  balProg = 0;

  protected setup(step: number) {
    if (step === 0) {
      this.px = 75;
      this.py = P_DECK_Y;
    } else if (step === 1) {
      this.px = P_LADDER_X - 8;
      this.py = P_DECK_Y;
      this.readyTimer = 0;
      this.ready = false;
      this.climbProg = 0;
    } else {
      this.px = P_LADDER_X + 35;
      this.py = P_SURF_Y + 70;
      this.balProg = 0;
    }
  }

  update(dt: number, s: InputState) {
    this.t += dt;
    this.fx.update(dt);
    if (this.step === 0) {
      this.walkDeck(dt, s);
      if (this.px > P_POOL_X - 70 && s.interactPressed) {
        this.g.sfx('step');
        this.advance();
      }
    } else if (this.step === 1) {
      this.readyTimer += dt;
      if (this.readyTimer >= 1.3 && !this.ready) {
        this.ready = true;
        this.g.sfx('ok');
      }
      if (this.ready && (s.ay > 0.2 || s.jumpHeld || s.interactHeld)) {
        this.climbProg = clamp(this.climbProg + dt * 0.65, 0, 1);
        this.py = lerp(P_DECK_Y, P_SURF_Y + 70, this.climbProg);
        this.px = lerp(P_LADDER_X - 8, P_LADDER_X + 20, this.climbProg);
        if (this.climbProg >= 0.7 && Math.random() < dt * 6) {
          this.fx.burst(this.px, P_SURF_Y, 4);
        }
        if (this.climbProg >= 1) {
          this.g.sfx('splash');
          this.advance();
        }
      }
    } else {
      this.poolMove(dt, s, P_LADDER_X + 25, P_POOL_X + 240, 130);
      if (this.px >= P_POOL_X + 190) {
        this.balProg = clamp(this.balProg + dt * 0.75, 0, 1);
        if (this.balProg >= 1) this.advance();
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawPoolHall(ctx, this.t, { depthLabel: 'POOL · 1.2 m', showDistanceMarkers: true });
    drawPoolLadder(ctx, this.step === 1 && this.ready, this.t);
    this.drawCoach(
      ctx,
      115,
      P_DECK_Y,
      1,
      this.step === 0
        ? 'Check the 1.2 m depth!'
        : this.step === 1
          ? this.ready
            ? 'READY! Climb down calmly!'
            : 'Wait for my signal...'
          : 'Walk to 5 m and stand steady!',
      this.ready,
    );

    if (this.step === 0 && this.px > P_POOL_X - 70) prompt(ctx, 'E / USE: CHECK DEPTH', this.px, this.py - 115, this.t);
    if (this.step === 1) {
      drawPoolMeter(ctx, 720, 112, 175, 26, this.climbProg, `ENTRY ${Math.round(this.climbProg * 100)}%`);
      if (this.ready) prompt(ctx, 'HOLD ▼ / ACTION', this.px + 20, this.py - 105, this.t);
    }
    if (this.step === 2) {
      drawTargetRing(ctx, P_POOL_X + 210, P_SURF_Y + 35, 28, this.balProg >= 1, this.t);
      drawPoolMeter(ctx, 720, 112, 175, 26, this.balProg, `BALANCE ${Math.round(this.balProg * 100)}%`);
    }

    const pose: Pose =
      this.step === 1 && this.climbProg > 0
        ? poseClimb(-1, this.climbProg * 4)
        : this.step === 2
          ? poseTread(this.t, this.face)
          : this.moving
            ? poseWalk(this.t * 2, this.face)
            : poseIdle(this.t, this.face);
    drawFigure(ctx, pose, this.g.look, this.px, this.py);
    drawPoolWater(ctx, this.t);
    this.fx.draw(ctx);
  }
}

// ── DROP 20: Breath Control & Bubbles ──
class Drop20Bubbles extends PoolBaseScene {
  mission = 'DROP 20 · BREATH CONTROL & BUBBLES';
  steps: StepDef[] = [
    { objective: 'Press ▲ UP or USE above water to take a calm breath in', tip: 'Breathe in calmly through your mouth above the surface.' },
    { objective: 'Hold ▼ DOWN to dip mouth in water, then hold ACTION to blow bubbles (4 rounds)', tip: 'Exhale steady, calm bubbles — never hold your breath tight.' },
  ];
  rounds = 0;
  inhaled = false;
  mouthDown = false;
  bubbleHold = 0;

  protected setup(step: number) {
    this.px = P_POOL_X + 190;
    this.py = P_SURF_Y + 68;
    if (step === 0) {
      this.inhaled = false;
      this.rounds = 0;
    } else {
      this.mouthDown = false;
      this.bubbleHold = 0;
    }
  }

  update(dt: number, s: InputState) {
    this.t += dt;
    this.fx.update(dt);
    if (this.step === 0) {
      if (s.ay < -0.2 || s.interactPressed || s.jumpPressed) {
        this.inhaled = true;
        this.g.sfx('ok');
        this.fx.spark(this.px, this.py - 80, 6);
        this.advance();
      }
    } else {
      if (!this.inhaled) {
        if (s.ay < -0.2 || s.interactPressed) {
          this.inhaled = true;
          this.g.sfx('step');
        }
      } else {
        this.mouthDown = s.ay > 0.2;
        if (this.mouthDown && s.jumpHeld) {
          this.bubbleHold = clamp(this.bubbleHold + dt * 0.85, 0, 1);
          if (Math.random() < dt * 16) {
            this.fx.bubble(this.px + 12 * this.face, P_SURF_Y + 12);
          }
          if (Math.random() < dt * 3.5) this.g.sfx('bubble');
          if (this.bubbleHold >= 1) {
            this.rounds++;
            this.bubbleHold = 0;
            this.inhaled = false;
            this.mouthDown = false;
            this.g.sfx('ok');
            this.fx.spark(this.px, P_SURF_Y - 20, 8);
            if (this.rounds >= 4) this.advance();
          }
        }
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawPoolHall(ctx, this.t, { depthLabel: 'POOL · 1.2 m' });
    drawPoolLadder(ctx, false, this.t);
    this.drawCoach(
      ctx,
      125,
      P_DECK_Y,
      1,
      this.step === 0 ? 'Take a calm breath in!' : !this.inhaled ? 'Breathe in UP top!' : 'Dip mouth DOWN & blow bubbles!',
    );

    const headDip = this.step === 1 && this.mouthDown ? 26 : 0;
    const pose = poseTread(this.t, 1);
    drawFigure(ctx, pose, this.g.look, this.px, this.py + headDip);
    drawPoolWater(ctx, this.t);
    this.fx.draw(ctx);

    drawPoolMeter(ctx, 720, 112, 190, 26, this.rounds / 4, `BUBBLE ROUNDS ${this.rounds}/4`, '#38bdf8');
    if (this.step === 0) prompt(ctx, '▲ UP / USE: INHALE', this.px, this.py - 115, this.t);
    else if (!this.inhaled) prompt(ctx, '▲ UP / USE: INHALE', this.px, this.py - 115, this.t);
    else prompt(ctx, 'HOLD ▼ DOWN + ★ ACTION', this.px, this.py - 115, this.t);
  }
}

// ── DROP 21: Submersion & Face Control ──
class Drop21Submersion extends PoolBaseScene {
  mission = 'DROP 21 · SUBMERSION & FACE CONTROL';
  steps: StepDef[] = [
    { objective: 'Hold ▼ DOWN to submerge your whole face underwater (2 calm dips)', tip: 'Keep your eyes relaxed and face pointed gently downward.' },
    { objective: 'Release gentle bubbles underwater, then release to rise calmly', tip: 'Exhale smoothly underwater before returning to the surface.' },
  ];
  dips = 0;
  subDepth = 0;
  exhaled = false;

  protected setup(step: number) {
    this.px = P_POOL_X + 260;
    this.py = P_SURF_Y + 68;
    if (step === 0) this.dips = 0;
    this.subDepth = 0;
    this.exhaled = false;
  }

  update(dt: number, s: InputState) {
    this.t += dt;
    this.fx.update(dt);
    if (s.ay > 0.2) {
      this.subDepth = clamp(this.subDepth + dt * 1.4, 0, 1);
      if (this.subDepth > 0.7 && (s.jumpHeld || this.step === 0)) {
        this.exhaled = true;
        if (Math.random() < dt * 14) this.fx.bubble(this.px + 10, this.py - 30);
        if (Math.random() < dt * 3) this.g.sfx('bubble');
      }
    } else if (s.ay < -0.2 || !s.ay) {
      const wasSub = this.subDepth > 0.75;
      this.subDepth = clamp(this.subDepth - dt * 1.8, 0, 1);
      if (wasSub && this.exhaled && this.subDepth < 0.2) {
        this.exhaled = false;
        this.dips++;
        this.g.sfx('ok');
        this.fx.spark(this.px, P_SURF_Y - 15, 8);
        if (this.step === 0 && this.dips >= 2) this.advance();
        else if (this.step === 1 && this.dips >= 3) this.advance();
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawPoolHall(ctx, this.t, { depthLabel: 'POOL · 1.2 m' });
    drawPoolLadder(ctx, false, this.t);
    this.drawCoach(ctx, 130, P_DECK_Y, 1, this.subDepth > 0.7 ? 'Blow gentle bubbles, then rise!' : 'Submerge your face calmly!');

    drawFigure(ctx, poseTread(this.t, 1), this.g.look, this.px, this.py + this.subDepth * 48);
    drawPoolWater(ctx, this.t);
    this.fx.draw(ctx);

    drawPoolMeter(ctx, 720, 112, 195, 26, this.dips / 3, `CALM SUBMERSIONS ${this.dips}/3`, '#0ea5e9');
    prompt(ctx, this.subDepth > 0.7 ? 'HOLD ★ ACTION, THEN RELEASE' : 'HOLD ▼ DOWN TO SUBMERGE', this.px, P_SURF_Y - 45, this.t);
  }
}

// ── DROP 22: Front Float & Recovery ──
class Drop22FrontFloat extends PoolBaseScene {
  mission = 'DROP 22 · FRONT FLOAT & RECOVERY';
  steps: StepDef[] = [
    { objective: 'Hold ★ ACTION to stretch forward into a relaxed face-down front float', tip: 'Stretch arms forward and let your hips rise to the surface.' },
    { objective: 'Keep balanced in the green zone until the float meter fills', tip: 'Use ◀ / ▶ gently if you drift.' },
    { objective: 'Press ▲ UP or USE to tuck knees and recover safely to standing', tip: 'Tuck knees to chest, press palms down, and stand up calmly.' },
  ];
  floatProg = 0;
  tilt = 0;

  protected setup(step: number) {
    this.px = P_POOL_X + 300;
    this.py = P_SURF_Y + 62;
    if (step === 0) {
      this.floatProg = 0;
      this.tilt = 0;
    }
  }

  update(dt: number, s: InputState) {
    this.t += dt;
    this.fx.update(dt);
    if (this.step === 0) {
      if (s.jumpHeld) {
        this.g.sfx('splash');
        this.advance();
      }
    } else if (this.step === 1) {
      this.tilt = clamp(this.tilt + (Math.sin(this.t * 2.5) * 0.4 + s.ax * 1.1) * dt, -1, 1);
      if (Math.abs(this.tilt) < 0.65) {
        this.floatProg = clamp(this.floatProg + dt * 0.36, 0, 1);
      }
      if (Math.random() < dt * 8) this.fx.bubble(this.px + 25, P_SURF_Y + 12);
      if (this.floatProg >= 1) this.advance();
    } else {
      if (s.ay < -0.2 || s.interactPressed) {
        this.g.sfx('ok');
        this.fx.burst(this.px, P_SURF_Y, 10);
        this.advance();
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawPoolHall(ctx, this.t, { depthLabel: 'POOL · 1.2 m' });
    drawPoolLadder(ctx, false, this.t);
    this.drawCoach(
      ctx,
      130,
      P_DECK_Y,
      1,
      this.step === 0 ? 'Stretch forward & float!' : this.step === 1 ? 'Relax face-down & balance!' : 'Tuck knees & stand safely!',
    );

    const pose = this.step === 1 ? poseFloat2D(this.t, 1, true) : poseTread(this.t, 1);
    const drawY = this.step === 1 ? P_SURF_Y + 10 + this.tilt * 8 : this.py;
    drawFigure(ctx, pose, this.g.look, this.px, drawY);
    drawPoolWater(ctx, this.t);
    this.fx.draw(ctx);

    if (this.step === 0) prompt(ctx, 'HOLD ★ ACTION: FRONT FLOAT', this.px, P_SURF_Y - 50, this.t);
    if (this.step === 1) {
      drawPoolMeter(ctx, 720, 112, 195, 26, this.floatProg, `FRONT FLOAT ${Math.round(this.floatProg * 100)}%`);
    }
    if (this.step === 2) prompt(ctx, '▲ UP / USE: TUCK & STAND', this.px, P_SURF_Y - 50, this.t);
  }
}

// ── DROP 23: Back Float & Recovery ──
class Drop23BackFloat extends PoolBaseScene {
  mission = 'DROP 23 · BACK FLOAT & RECOVERY';
  steps: StepDef[] = [
    { objective: 'Hold ★ ACTION to lean back with ears in the water and tummy up', tip: 'Look straight up at the ceiling — keep ears submerged.' },
    { objective: 'Stay relaxed and balanced on your back for 3 seconds', tip: 'Use ◀ / ▶ gently to stay centered.' },
    { objective: 'Press ▲ UP or USE to tuck your chin & knees and stand up safely', tip: 'Scoop hands forward as you lift your knees to stand.' },
  ];
  floatProg = 0;
  drift = 0;

  protected setup(step: number) {
    this.px = P_POOL_X + 320;
    this.py = P_SURF_Y + 62;
    if (step === 0) {
      this.floatProg = 0;
      this.drift = 0;
    }
  }

  update(dt: number, s: InputState) {
    this.t += dt;
    this.fx.update(dt);
    if (this.step === 0) {
      if (s.jumpHeld) {
        this.g.sfx('splash');
        this.advance();
      }
    } else if (this.step === 1) {
      this.drift = clamp(this.drift + (Math.cos(this.t * 2.1) * 0.45 + s.ax * 1.1) * dt, -1, 1);
      if (Math.abs(this.drift) < 0.7) {
        this.floatProg = clamp(this.floatProg + dt * 0.35, 0, 1);
      }
      if (this.floatProg >= 1) this.advance();
    } else {
      if (s.ay < -0.2 || s.interactPressed) {
        this.g.sfx('ok');
        this.fx.burst(this.px, P_SURF_Y, 10);
        this.advance();
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawPoolHall(ctx, this.t, { depthLabel: 'POOL · 1.2 m' });
    drawPoolLadder(ctx, false, this.t);
    this.drawCoach(
      ctx,
      130,
      P_DECK_Y,
      1,
      this.step === 0 ? 'Ears in water, tummy up!' : this.step === 1 ? 'Relax on your back!' : 'Tuck chin & stand up!',
    );

    const pose = this.step === 1 ? poseFloat2D(this.t, -1, true) : poseTread(this.t, 1);
    const drawY = this.step === 1 ? P_SURF_Y + 8 + this.drift * 7 : this.py;
    drawFigure(ctx, pose, this.g.look, this.px, drawY);
    drawPoolWater(ctx, this.t);
    this.fx.draw(ctx);

    if (this.step === 0) prompt(ctx, 'HOLD ★ ACTION: BACK FLOAT', this.px, P_SURF_Y - 50, this.t);
    if (this.step === 1) {
      drawPoolMeter(ctx, 720, 112, 195, 26, this.floatProg, `BACK FLOAT ${Math.round(this.floatProg * 100)}%`, '#6366f1');
    }
    if (this.step === 2) prompt(ctx, '▲ UP / USE: STAND UP', this.px, P_SURF_Y - 50, this.t);
  }
}

// ── DROP 24: Front & Back Glide ──
class Drop24Glides extends PoolBaseScene {
  mission = 'DROP 24 · FRONT & BACK GLIDE';
  steps: StepDef[] = [
    { objective: 'Press ★ ACTION at the left wall to push off in a Front Glide to 5 m', tip: 'Push gently from the wall and hold a long, still body line.' },
    { objective: 'Press ★ ACTION to push off in a Back Glide to the 10 m marker', tip: 'Keep hips high and ears in the water while gliding on your back.' },
  ];
  gliding = false;
  vx = 0;

  protected setup(step: number) {
    this.gliding = false;
    this.vx = 0;
    if (step === 0) {
      this.px = P_POOL_X + 55;
      this.py = P_SURF_Y + 12;
    } else {
      this.px = P_POOL_X + 225;
      this.py = P_SURF_Y + 12;
    }
  }

  update(dt: number, s: InputState) {
    this.t += dt;
    this.fx.update(dt);
    if (!this.gliding && (s.jumpPressed || s.interactPressed || s.ax > 0.3)) {
      this.gliding = true;
      this.vx = 175;
      this.g.sfx('splash');
      this.fx.burst(this.px - 15, P_SURF_Y, 12);
    }
    if (this.gliding) {
      this.px += this.vx * dt;
      this.vx = Math.max(70, this.vx - 40 * dt);
      if (Math.random() < dt * 10) this.fx.bubble(this.px - 28, P_SURF_Y + 14);
      const target = this.step === 0 ? P_POOL_X + 225 : P_POOL_X + 435;
      if (this.px >= target) {
        this.g.sfx('ok');
        this.advance();
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawPoolHall(ctx, this.t, { depthLabel: 'POOL · 1.2 m', showDistanceMarkers: true });
    drawPoolLadder(ctx, false, this.t);
    this.drawCoach(
      ctx,
      120,
      P_DECK_Y,
      1,
      this.step === 0 ? 'Push & hold a long Front Glide!' : 'Now push into a smooth Back Glide!',
    );

    const targetX = this.step === 0 ? P_POOL_X + 225 : P_POOL_X + 435;
    drawTargetRing(ctx, targetX, P_SURF_Y + 12, 24, false, this.t);

    const pose = this.gliding
      ? poseFloat2D(this.t, this.step === 0 ? 1 : -1, true)
      : poseTread(this.t, 1);
    drawFigure(ctx, pose, this.g.look, this.px, this.gliding ? P_SURF_Y + 12 : P_SURF_Y + 62);
    drawPoolWater(ctx, this.t);
    this.fx.draw(ctx);

    if (!this.gliding) prompt(ctx, '★ ACTION: WALL PUSH-OFF', this.px + 20, P_SURF_Y - 45, this.t);
  }
}

// ── DROP 25: Streamline Position ──
class Drop25Streamline extends PoolBaseScene {
  mission = 'DROP 25 · STREAMLINE POSITION';
  steps: StepDef[] = [
    { objective: 'Hold ▲ UP + ★ ACTION to lock hands overhead into an arrow Streamline', tip: 'Squeeze your ears with your upper arms and point your toes.' },
    { objective: 'Guide your streamlined body through all 3 floating rings to 15 m', tip: 'Use ▲ / ▼ to steer cleanly through the rings!' },
  ];
  locked = false;
  rings = [
    { x: P_POOL_X + 250, y: P_SURF_Y + 24, hit: false },
    { x: P_POOL_X + 440, y: P_SURF_Y + 42, hit: false },
    { x: P_POOL_X + 630, y: P_SURF_Y + 20, hit: false },
  ];

  protected setup(step: number) {
    this.px = P_POOL_X + 60;
    this.py = P_SURF_Y + 24;
    if (step === 0) {
      this.locked = false;
      this.rings.forEach((r) => (r.hit = false));
    }
  }

  update(dt: number, s: InputState) {
    this.t += dt;
    this.fx.update(dt);
    if (this.step === 0) {
      if ((s.ay < -0.2 || s.jumpHeld) && (s.jumpHeld || s.interactHeld)) {
        this.locked = true;
        this.g.sfx('ok');
        this.fx.spark(this.px, this.py, 10);
        this.advance();
      }
    } else {
      const speed = s.ax > 0.1 ? 190 : 125;
      this.px = clamp(this.px + speed * dt, P_POOL_X + 50, P_POOL_R - 45);
      this.py = clamp(this.py + s.ay * 110 * dt, P_SURF_Y + 8, P_SURF_Y + 90);
      if (Math.random() < dt * 10) this.fx.bubble(this.px - 30, this.py + 4);

      for (const r of this.rings) {
        if (!r.hit && Math.hypot(this.px - r.x, this.py - r.y) < 36) {
          r.hit = true;
          this.g.sfx('ok');
          this.fx.spark(r.x, r.y, 10);
        }
      }
      if (this.rings.every((r) => r.hit) && this.px >= P_POOL_X + 630) {
        this.advance();
      } else if (this.px >= P_POOL_R - 50 && !this.rings.every((r) => r.hit)) {
        this.px = P_POOL_X + 60;
        this.g.toast('Hit all 3 streamline rings!');
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawPoolHall(ctx, this.t, { depthLabel: 'POOL · 1.5 m', showDistanceMarkers: true });
    drawPoolLadder(ctx, false, this.t);
    this.drawCoach(
      ctx,
      110,
      P_DECK_Y,
      1,
      this.step === 0 ? 'Lock hands overhead like an arrow!' : 'Stay straight & hit all 3 rings!',
    );

    for (const r of this.rings) drawTargetRing(ctx, r.x, r.y, 24, r.hit, this.t);
    drawFigure(ctx, poseFloat2D(this.t, 1, true), this.g.look, this.px, this.py);
    drawPoolWater(ctx, this.t);
    this.fx.draw(ctx);

    if (this.step === 0) prompt(ctx, 'HOLD ▲ UP + ★ ACTION: LOCK STREAMLINE', this.px + 60, this.py - 45, this.t);
  }
}

// ── DROP 26: Front Flutter Kick ──
class Drop26FrontKick extends PoolBaseScene {
  mission = 'DROP 26 · FRONT FLUTTER KICK';
  steps: StepDef[] = [
    { objective: 'Hold ▶ RIGHT and tap/hold ★ ACTION for relaxed-ankle front flutter kicks to 15 m', tip: 'Kick from your hips with loose ankles — keep splashes small.' },
  ];
  kickPower = 0;

  protected setup() {
    this.px = P_POOL_X + 55;
    this.py = P_SURF_Y + 14;
    this.kickPower = 0;
  }

  update(dt: number, s: InputState) {
    this.t += dt;
    this.fx.update(dt);
    const kicking = s.jumpHeld || s.jumpPressed || s.ax > 0.2;
    if (kicking) {
      this.kickPower = clamp(this.kickPower + dt * 1.4, 0, 1);
      this.px = clamp(this.px + (95 + this.kickPower * 90) * dt, P_POOL_X + 55, P_POOL_R - 45);
      if (Math.random() < dt * 14) this.fx.burst(this.px - 38, P_SURF_Y + 4, 2);
      if (Math.random() < dt * 4) this.g.sfx('step');
    } else {
      this.kickPower = clamp(this.kickPower - dt * 1.2, 0, 1);
    }

    if (this.px >= P_POOL_X + 660) {
      this.g.sfx('ok');
      this.advance();
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawPoolHall(ctx, this.t, { depthLabel: 'POOL · 1.5 m', showDistanceMarkers: true });
    drawPoolLadder(ctx, false, this.t);
    this.drawCoach(ctx, 110, P_DECK_Y, 1, 'Small fast kicks from your hips!');

    drawTargetRing(ctx, P_POOL_X + 660, P_SURF_Y + 14, 26, false, this.t);
    drawFigure(ctx, poseSwim(this.t * (1.2 + this.kickPower * 2.5), 1, 1), this.g.look, this.px, this.py);
    drawPoolWater(ctx, this.t);
    this.fx.draw(ctx);

    const pct = clamp((this.px - (P_POOL_X + 55)) / 605, 0, 1);
    drawPoolMeter(ctx, 720, 112, 195, 26, pct, `15m KICK ${Math.round(pct * 100)}%`, '#0ea5e9');
    prompt(ctx, 'HOLD ▶ RIGHT / ★ ACTION TO KICK', this.px + 20, P_SURF_Y - 40, this.t);
  }
}

// ── DROP 27: Back Flutter Kick ──
class Drop27BackKick extends PoolBaseScene {
  mission = 'DROP 27 · BACK FLUTTER KICK';
  steps: StepDef[] = [
    { objective: 'Float on your back and hold ▶ RIGHT / ★ ACTION to flutter kick 15 m', tip: 'Keep your tummy flat, chin neutral, and toes boiling the surface.' },
  ];
  kickPower = 0;

  protected setup() {
    this.px = P_POOL_X + 55;
    this.py = P_SURF_Y + 12;
    this.kickPower = 0;
  }

  update(dt: number, s: InputState) {
    this.t += dt;
    this.fx.update(dt);
    if (s.jumpHeld || s.ax > 0.2) {
      this.kickPower = clamp(this.kickPower + dt * 1.4, 0, 1);
      this.px = clamp(this.px + (90 + this.kickPower * 90) * dt, P_POOL_X + 55, P_POOL_R - 45);
      if (Math.random() < dt * 14) this.fx.burst(this.px - 36, P_SURF_Y + 2, 2);
      if (Math.random() < dt * 4) this.g.sfx('step');
    } else {
      this.kickPower = clamp(this.kickPower - dt, 0, 1);
    }

    if (this.px >= P_POOL_X + 660) {
      this.g.sfx('ok');
      this.advance();
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawPoolHall(ctx, this.t, { depthLabel: 'POOL · 1.5 m', showDistanceMarkers: true });
    drawPoolLadder(ctx, false, this.t);
    this.drawCoach(ctx, 110, P_DECK_Y, 1, 'Tummy up! Boil the surface with kicks!');

    drawTargetRing(ctx, P_POOL_X + 660, P_SURF_Y + 12, 26, false, this.t);
    drawFigure(ctx, poseFloat2D(this.t * (1 + this.kickPower * 2), -1, false), this.g.look, this.px, this.py);
    drawPoolWater(ctx, this.t);
    this.fx.draw(ctx);

    const pct = clamp((this.px - (P_POOL_X + 55)) / 605, 0, 1);
    drawPoolMeter(ctx, 720, 112, 195, 26, pct, `BACK KICK ${Math.round(pct * 100)}%`, '#6366f1');
  }
}

// ── DROP 28: Kick + Glide ──
class Drop28KickGlide extends PoolBaseScene {
  mission = 'DROP 28 · KICK + GLIDE';
  steps: StepDef[] = [
    { objective: 'Press USE to push off the wall and GLIDE silently to 5 m', tip: 'Hold streamline still for the first 5 meters — let the push carry you.' },
    { objective: 'Now hold ★ ACTION to add smooth flutter kicks from 5 m to 15 m', tip: 'Transition smoothly from glide into flutter kicks without stopping.' },
  ];
  vx = 0;

  protected setup(step: number) {
    this.vx = 0;
    if (step === 0) {
      this.px = P_POOL_X + 50;
      this.py = P_SURF_Y + 12;
    } else {
      this.px = P_POOL_X + 225;
      this.py = P_SURF_Y + 12;
    }
  }

  update(dt: number, s: InputState) {
    this.t += dt;
    this.fx.update(dt);
    if (this.step === 0) {
      if (this.vx === 0 && (s.interactPressed || s.jumpPressed || s.ax > 0.3)) {
        this.vx = 185;
        this.g.sfx('splash');
        this.fx.burst(this.px - 16, P_SURF_Y, 12);
      }
      if (this.vx > 0) {
        this.px += this.vx * dt;
        this.vx = Math.max(80, this.vx - 35 * dt);
        if (this.px >= P_POOL_X + 225) {
          this.g.sfx('ok');
          this.advance();
        }
      }
    } else {
      if (s.jumpHeld || s.ax > 0.2) {
        this.px += 165 * dt;
        if (Math.random() < dt * 12) this.fx.burst(this.px - 36, P_SURF_Y + 4, 2);
      }
      if (this.px >= P_POOL_X + 660) {
        this.g.sfx('ok');
        this.advance();
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawPoolHall(ctx, this.t, { depthLabel: 'POOL · 1.5 m', showDistanceMarkers: true });
    drawPoolLadder(ctx, false, this.t);
    this.drawCoach(
      ctx,
      110,
      P_DECK_Y,
      1,
      this.step === 0 ? 'Push & GLIDE silently to 5 m!' : 'Add flutter kicks to 15 m!',
    );

    drawTargetRing(ctx, this.step === 0 ? P_POOL_X + 225 : P_POOL_X + 660, P_SURF_Y + 12, 26, false, this.t);
    const pose = this.step === 0 ? poseFloat2D(this.t, 1, true) : poseSwim(this.t * 2.5, 1, 1);
    drawFigure(ctx, pose, this.g.look, this.px, this.py);
    drawPoolWater(ctx, this.t);
    this.fx.draw(ctx);

    if (this.step === 0 && this.vx === 0) prompt(ctx, 'E / USE: PUSH & GLIDE', this.px + 25, P_SURF_Y - 40, this.t);
    if (this.step === 1) prompt(ctx, 'HOLD ★ ACTION: FLUTTER KICK', this.px + 25, P_SURF_Y - 40, this.t);
  }
}

// ── DROP 29: Breathing While Moving ──
class Drop29BreathingMove extends PoolBaseScene {
  mission = 'DROP 29 · BREATHING WHILE MOVING';
  steps: StepDef[] = [
    { objective: 'Hold ▶ RIGHT to keep kicking; press ▲ UP / USE when prompted to breathe', tip: 'Keep your legs kicking continuously while turning to breathe!' },
  ];
  breathNeed = 0;
  breathsTaken = 0;

  protected setup() {
    this.px = P_POOL_X + 55;
    this.py = P_SURF_Y + 14;
    this.breathNeed = 0.25;
    this.breathsTaken = 0;
  }

  update(dt: number, s: InputState) {
    this.t += dt;
    this.fx.update(dt);
    const kicking = s.ax > 0.15 || s.jumpHeld;
    if (kicking) {
      this.px = clamp(this.px + 115 * dt, P_POOL_X + 55, P_POOL_R - 45);
      this.breathNeed = clamp(this.breathNeed + dt * 0.28, 0, 1);
      if (Math.random() < dt * 10) this.fx.bubble(this.px + 20, P_SURF_Y + 14);
    }
    if (this.breathNeed >= 0.55 && (s.ay < -0.2 || s.interactPressed)) {
      this.breathNeed = 0.1;
      this.breathsTaken++;
      this.g.sfx('ok');
      this.fx.spark(this.px + 15, P_SURF_Y - 16, 8);
    }
    if (this.px >= P_POOL_X + 660 && this.breathsTaken >= 2) {
      this.advance();
    } else if (this.px >= P_POOL_X + 660 && this.breathsTaken < 2) {
      this.px = P_POOL_X + 120;
      this.g.toast('Take at least 2 smooth breaths while kicking!');
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawPoolHall(ctx, this.t, { depthLabel: 'POOL · 1.5 m', showDistanceMarkers: true });
    drawPoolLadder(ctx, false, this.t);
    this.drawCoach(
      ctx,
      110,
      P_DECK_Y,
      1,
      this.breathNeed >= 0.55 ? 'Keep kicking — ROTATE & BREATHE!' : 'Keep kicking & exhale bubbles!',
    );

    drawTargetRing(ctx, P_POOL_X + 660, P_SURF_Y + 14, 26, false, this.t);
    drawFigure(ctx, poseSwim(this.t * 2.4, 1, 1), this.g.look, this.px, this.py);
    drawPoolWater(ctx, this.t);
    this.fx.draw(ctx);

    drawPoolMeter(
      ctx,
      20,
      160,
      195,
      26,
      1 - this.breathNeed,
      `AIR · BREATHS ${this.breathsTaken}/2`,
      this.breathNeed >= 0.55 ? '#f59e0b' : '#22c55e',
    );
    if (this.breathNeed >= 0.55) prompt(ctx, '▲ UP / USE: BREATHE NOW!', this.px + 15, P_SURF_Y - 45, this.t);
  }
}

// ── DROP 30: Body Coordination ──
class Drop30Coordination extends PoolBaseScene {
  mission = 'DROP 30 · BODY COORDINATION';
  steps: StepDef[] = [
    { objective: 'Push off (USE), hold flutter kick (▶ / ★ ACTION), and hit both breath checkpoints to 15 m', tip: 'Streamline + steady kick + calm breaths = smooth swimming!' },
  ];
  pushed = false;
  cp1 = false;
  cp2 = false;

  protected setup() {
    this.px = P_POOL_X + 55;
    this.py = P_SURF_Y + 14;
    this.pushed = false;
    this.cp1 = false;
    this.cp2 = false;
  }

  update(dt: number, s: InputState) {
    this.t += dt;
    this.fx.update(dt);
    if (!this.pushed) {
      if (s.interactPressed || s.jumpPressed || s.ax > 0.3) {
        this.pushed = true;
        this.g.sfx('splash');
        this.fx.burst(this.px - 12, P_SURF_Y, 10);
      }
      return;
    }
    if (s.ax > 0.15 || s.jumpHeld) {
      this.px = clamp(this.px + 150 * dt, P_POOL_X + 55, P_POOL_R - 45);
      if (Math.random() < dt * 10) this.fx.bubble(this.px - 24, P_SURF_Y + 12);
    }
    if (!this.cp1 && Math.abs(this.px - (P_POOL_X + 240)) < 36 && (s.ay < -0.2 || s.interactPressed || s.jumpPressed)) {
      this.cp1 = true;
      this.g.sfx('ok');
      this.fx.spark(this.px, P_SURF_Y - 12, 8);
    }
    if (!this.cp2 && Math.abs(this.px - (P_POOL_X + 450)) < 36 && (s.ay < -0.2 || s.interactPressed || s.jumpPressed)) {
      this.cp2 = true;
      this.g.sfx('ok');
      this.fx.spark(this.px, P_SURF_Y - 12, 8);
    }
    if (this.px >= P_POOL_X + 660) {
      if (this.cp1 && this.cp2) this.advance();
      else {
        this.px = P_POOL_X + 180;
        this.g.toast('Press ▲ UP / USE at both breath rings!');
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawPoolHall(ctx, this.t, { depthLabel: 'POOL · 1.5 m', showDistanceMarkers: true });
    drawPoolLadder(ctx, false, this.t);
    this.drawCoach(ctx, 110, P_DECK_Y, 1, 'Streamline, kick, and breathe at the rings!');

    drawTargetRing(ctx, P_POOL_X + 240, P_SURF_Y + 14, 24, this.cp1, this.t);
    drawTargetRing(ctx, P_POOL_X + 450, P_SURF_Y + 14, 24, this.cp2, this.t);
    drawTargetRing(ctx, P_POOL_X + 660, P_SURF_Y + 14, 26, false, this.t);

    drawFigure(ctx, poseSwim(this.t * 2.5, 1, 1), this.g.look, this.px, this.py);
    drawPoolWater(ctx, this.t);
    this.fx.draw(ctx);

    if (!this.pushed) prompt(ctx, 'E / USE: STREAMLINE PUSH-OFF', this.px + 25, P_SURF_Y - 40, this.t);
  }
}

// ── DROP 31: Freestyle Arm Action ──
class Drop31FreestyleArms extends PoolBaseScene {
  mission = 'DROP 31 · FREESTYLE ARM ACTION';
  steps: StepDef[] = [
    { objective: 'Tap ★ ACTION to practice 6 full Freestyle Arm Cycles (Entry → Extend → Pull → Recover)', tip: 'Reach long in front, pull underwater past your hip, and recover high.' },
  ];
  cycles = 0;
  phase = 0;

  protected setup() {
    this.px = P_POOL_X + 230;
    this.py = P_SURF_Y + 56;
    this.cycles = 0;
    this.phase = 0;
  }

  update(dt: number, s: InputState) {
    this.t += dt;
    this.fx.update(dt);
    if (s.jumpPressed || s.interactPressed) {
      this.phase++;
      this.g.sfx('step');
      this.fx.burst(this.px + 26, P_SURF_Y + 2, 5);
      if (this.phase >= 4) {
        this.phase = 0;
        this.cycles++;
        this.px = Math.min(P_POOL_X + 640, this.px + 55);
        this.g.sfx('ok');
        this.fx.spark(this.px, P_SURF_Y - 14, 8);
        if (this.cycles >= 6) this.advance();
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawPoolHall(ctx, this.t, { depthLabel: 'POOL · 1.2 m', showDistanceMarkers: true });
    drawPoolLadder(ctx, false, this.t);
    const phaseNames = ['1. HAND ENTRY', '2. FORWARD EXTEND', '3. UNDERWATER PULL', '4. HIGH RECOVERY'];
    this.drawCoach(ctx, 115, P_DECK_Y, 1, phaseNames[this.phase]);

    drawFigure(ctx, poseSwim(this.t * 1.8 + this.phase * 1.2, 1, 1), this.g.look, this.px, this.py);
    drawPoolWater(ctx, this.t);
    this.fx.draw(ctx);

    drawPoolMeter(ctx, 720, 112, 210, 26, this.cycles / 6, `ARM CYCLES ${this.cycles}/6`, '#0ea5e9');
    caption(ctx, `NEXT PHASE: ${phaseNames[this.phase]}`, H - 22);
    prompt(ctx, 'TAP ★ ACTION: NEXT ARM PHASE', this.px + 10, P_SURF_Y - 45, this.t);
  }
}

// ── DROP 32: Freestyle Kick + Arms ──
class Drop32FreestyleKickArms extends PoolBaseScene {
  mission = 'DROP 32 · FREESTYLE KICK + ARMS';
  steps: StepDef[] = [
    { objective: 'Hold ▶ RIGHT and tap/hold ★ ACTION to combine alternating arms + flutter kick to 15 m', tip: 'Keep your flutter kick steady while arms pull smoothly.' },
  ];

  protected setup() {
    this.px = P_POOL_X + 60;
    this.py = P_SURF_Y + 14;
  }

  update(dt: number, s: InputState) {
    this.t += dt;
    this.fx.update(dt);
    const strokeBoost = s.jumpHeld || s.jumpPressed ? 1.55 : 0.9;
    if (s.ax > 0.15 || s.jumpHeld) {
      this.px = clamp(this.px + 110 * strokeBoost * dt, P_POOL_X + 60, P_POOL_R - 45);
      if (Math.random() < dt * 14) this.fx.burst(this.px - 34, P_SURF_Y + 3, 2);
      if (s.jumpPressed) this.g.sfx('splash');
    }
    if (this.px >= P_POOL_X + 660) {
      this.g.sfx('ok');
      this.advance();
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawPoolHall(ctx, this.t, { depthLabel: 'POOL · 1.5 m', showDistanceMarkers: true });
    drawPoolLadder(ctx, false, this.t);
    this.drawCoach(ctx, 110, P_DECK_Y, 1, 'Alternate arms + steady flutter kick!');

    drawTargetRing(ctx, P_POOL_X + 660, P_SURF_Y + 14, 26, false, this.t);
    drawFigure(ctx, poseSwim(this.t * 3.2, 1, 1), this.g.look, this.px, this.py);
    drawPoolWater(ctx, this.t);
    this.fx.draw(ctx);

    const pct = clamp((this.px - (P_POOL_X + 60)) / 600, 0, 1);
    drawPoolMeter(ctx, 720, 112, 195, 26, pct, `FREESTYLE ${Math.round(pct * 100)}%`, '#0284c7');
    prompt(ctx, 'HOLD ▶ RIGHT + ★ ACTION', this.px + 20, P_SURF_Y - 40, this.t);
  }
}

// ── DROP 33: Freestyle Breathing ──
class Drop33FreestyleBreathe extends PoolBaseScene {
  mission = 'DROP 33 · FREESTYLE BREATHING';
  steps: StepDef[] = [
    { objective: 'Swim forward (▶ / ★ ACTION) and press ▲ UP / USE at each breath zone to rotate sideways & breathe', tip: 'Rotate your head to the side — do not lift your chin forward!' },
  ];
  zones = [P_POOL_X + 210, P_POOL_X + 380, P_POOL_X + 550];
  doneZones = [false, false, false];
  breatheAnim = 0;

  protected setup() {
    this.px = P_POOL_X + 60;
    this.py = P_SURF_Y + 14;
    this.doneZones = [false, false, false];
    this.breatheAnim = 0;
  }

  update(dt: number, s: InputState) {
    this.t += dt;
    this.fx.update(dt);
    this.breatheAnim = Math.max(0, this.breatheAnim - dt * 1.5);
    if (s.ax > 0.15 || s.jumpHeld) {
      this.px = clamp(this.px + 140 * dt, P_POOL_X + 60, P_POOL_R - 45);
      if (Math.random() < dt * 8) this.fx.bubble(this.px + 18, P_SURF_Y + 12);
    }
    this.zones.forEach((zx, i) => {
      if (!this.doneZones[i] && Math.abs(this.px - zx) < 38 && (s.ay < -0.2 || s.interactPressed)) {
        this.doneZones[i] = true;
        this.breatheAnim = 1;
        this.g.sfx('ok');
        this.fx.spark(this.px + 16, P_SURF_Y - 12, 8);
      }
    });
    if (this.px >= P_POOL_X + 660) {
      if (this.doneZones.every(Boolean)) this.advance();
      else {
        this.px = P_POOL_X + 80;
        this.g.toast('Breathe sideways at all 3 rings!');
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawPoolHall(ctx, this.t, { depthLabel: 'POOL · 1.5 m', showDistanceMarkers: true });
    drawPoolLadder(ctx, false, this.t);
    this.drawCoach(ctx, 110, P_DECK_Y, 1, 'Rotate head to the side at each ring!');

    this.zones.forEach((zx, i) => drawTargetRing(ctx, zx, P_SURF_Y + 14, 24, this.doneZones[i], this.t));
    drawTargetRing(ctx, P_POOL_X + 660, P_SURF_Y + 14, 26, false, this.t);

    drawFigure(ctx, poseSwim(this.t * 3, 1, 1), this.g.look, this.px, this.py - this.breatheAnim * 6);
    drawPoolWater(ctx, this.t);
    this.fx.draw(ctx);

    const cnt = this.doneZones.filter(Boolean).length;
    drawPoolMeter(ctx, 720, 112, 205, 26, cnt / 3, `SIDE BREATHS ${cnt}/3`, '#10b981');
  }
}

// ── DROP 34: Freestyle Coordination ──
class Drop34FreestyleCoord extends PoolBaseScene {
  mission = 'DROP 34 · FREESTYLE COORDINATION';
  steps: StepDef[] = [
    { objective: 'Swim a continuous 15 m Freestyle lap combining arms, kick, alignment & 2 side breaths', tip: 'Keep your hips near the surface and stay relaxed between breaths.' },
  ];
  breaths = 0;
  nextBreathAt = P_POOL_X + 250;

  protected setup() {
    this.px = P_POOL_X + 55;
    this.py = P_SURF_Y + 14;
    this.breaths = 0;
    this.nextBreathAt = P_POOL_X + 250;
  }

  update(dt: number, s: InputState) {
    this.t += dt;
    this.fx.update(dt);
    if (s.ax > 0.15 || s.jumpHeld) {
      this.px = clamp(this.px + 155 * dt, P_POOL_X + 55, P_POOL_R - 45);
      if (Math.random() < dt * 12) this.fx.burst(this.px - 34, P_SURF_Y + 4, 2);
    }
    if (this.px >= this.nextBreathAt - 35 && this.breaths < 2 && (s.ay < -0.2 || s.interactPressed)) {
      this.breaths++;
      this.nextBreathAt = P_POOL_X + 470;
      this.g.sfx('ok');
      this.fx.spark(this.px + 14, P_SURF_Y - 12, 8);
    }
    if (this.px >= P_POOL_X + 660) {
      if (this.breaths >= 2) this.advance();
      else {
        this.px = P_POOL_X + 180;
        this.g.toast('Take 2 smooth side breaths during your lap!');
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawPoolHall(ctx, this.t, { depthLabel: 'POOL · 1.5 m', showDistanceMarkers: true, showStartBlock: true });
    drawPoolLadder(ctx, false, this.t);
    this.drawCoach(ctx, 110, P_DECK_Y, 1, 'Full Freestyle! Arms, kick, line & breaths!');

    if (this.breaths < 2) drawTargetRing(ctx, this.nextBreathAt, P_SURF_Y + 14, 24, false, this.t);
    drawTargetRing(ctx, P_POOL_X + 660, P_SURF_Y + 14, 26, false, this.t);

    drawFigure(ctx, poseSwim(this.t * 3.3, 1, 1), this.g.look, this.px, this.py);
    drawPoolWater(ctx, this.t);
    this.fx.draw(ctx);

    const pct = clamp((this.px - (P_POOL_X + 55)) / 605, 0, 1);
    drawPoolMeter(ctx, 720, 112, 210, 26, pct, `15m FREESTYLE · ${this.breaths}/2 BREATHS`, '#0284c7');
  }
}

// ── DROP 35: Backstroke Arm Action ──
class Drop35BackstrokeArms extends PoolBaseScene {
  mission = 'DROP 35 · BACKSTROKE ARM ACTION';
  steps: StepDef[] = [
    { objective: 'Tap ★ ACTION to practice 6 alternating Backstroke Arm Cycles (Thumb Up → Pinky Entry → Pull)', tip: 'Keep your arm straight over the water and enter pinky-finger first.' },
  ];
  cycles = 0;

  protected setup() {
    this.px = P_POOL_X + 200;
    this.py = P_SURF_Y + 14;
    this.cycles = 0;
  }

  update(dt: number, s: InputState) {
    this.t += dt;
    this.fx.update(dt);
    if (s.jumpPressed || s.interactPressed) {
      this.cycles++;
      this.px = Math.min(P_POOL_X + 650, this.px + 65);
      this.g.sfx('splash');
      this.fx.burst(this.px - 20, P_SURF_Y + 2, 7);
      if (this.cycles >= 6) {
        this.g.sfx('ok');
        this.advance();
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawPoolHall(ctx, this.t, { depthLabel: 'POOL · 1.5 m', showDistanceMarkers: true });
    drawPoolLadder(ctx, false, this.t);
    this.drawCoach(ctx, 110, P_DECK_Y, 1, 'Straight arm up, pinky-first entry!');

    drawFigure(ctx, poseSwim(this.t * 2.2 + this.cycles, -1, 1), this.g.look, this.px, this.py);
    drawPoolWater(ctx, this.t);
    this.fx.draw(ctx);

    drawPoolMeter(ctx, 720, 112, 215, 26, this.cycles / 6, `BACKSTROKE ARMS ${this.cycles}/6`, '#6366f1');
    prompt(ctx, 'TAP ★ ACTION: ALTERNATE ARM STROKE', this.px + 10, P_SURF_Y - 45, this.t);
  }
}

// ── DROP 36: Backstroke Coordination ──
class Drop36BackstrokeCoord extends PoolBaseScene {
  mission = 'DROP 36 · BACKSTROKE COORDINATION';
  steps: StepDef[] = [
    { objective: 'Hold ▶ RIGHT and tap/hold ★ ACTION to swim a full 15 m Backstroke lap to graduate Pool World!', tip: 'Keep your head still, tummy up, arms alternating, and kick continuous!' },
  ];

  protected setup() {
    this.px = P_POOL_X + 55;
    this.py = P_SURF_Y + 12;
  }

  update(dt: number, s: InputState) {
    this.t += dt;
    this.fx.update(dt);
    const boost = s.jumpHeld || s.jumpPressed ? 1.5 : 0.95;
    if (s.ax > 0.15 || s.jumpHeld) {
      this.px = clamp(this.px + 115 * boost * dt, P_POOL_X + 55, P_POOL_R - 45);
      if (Math.random() < dt * 14) this.fx.burst(this.px - 32, P_SURF_Y + 2, 2);
      if (s.jumpPressed) this.g.sfx('splash');
    }
    if (this.px >= P_POOL_X + 660) {
      this.g.sfx('ok');
      this.fx.spark(this.px, P_SURF_Y - 20, 14);
      this.advance();
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawPoolHall(ctx, this.t, { depthLabel: 'POOL · 1.5 m', showDistanceMarkers: true, showStartBlock: true });
    drawPoolLadder(ctx, false, this.t);
    this.drawCoach(ctx, 110, P_DECK_Y, 1, 'Final Pool Drop! Swim smooth Backstroke to 15 m!');

    drawTargetRing(ctx, P_POOL_X + 660, P_SURF_Y + 12, 28, false, this.t);
    drawFigure(ctx, poseSwim(this.t * 3.1, -1, 1), this.g.look, this.px, this.py);
    drawPoolWater(ctx, this.t);
    this.fx.draw(ctx);

    const pct = clamp((this.px - (P_POOL_X + 55)) / 605, 0, 1);
    drawPoolMeter(ctx, 720, 112, 215, 26, pct, `15m BACKSTROKE ${Math.round(pct * 100)}%`, '#8b5cf6');
    prompt(ctx, 'HOLD ▶ RIGHT + ★ ACTION', this.px + 20, P_SURF_Y - 40, this.t);
  }
}

export function makePoolScene(dropId: number, g: Game): Scene {
  switch (dropId) {
    case 19:
      return new Drop19Entry(g);
    case 20:
      return new Drop20Bubbles(g);
    case 21:
      return new Drop21Submersion(g);
    case 22:
      return new Drop22FrontFloat(g);
    case 23:
      return new Drop23BackFloat(g);
    case 24:
      return new Drop24Glides(g);
    case 25:
      return new Drop25Streamline(g);
    case 26:
      return new Drop26FrontKick(g);
    case 27:
      return new Drop27BackKick(g);
    case 28:
      return new Drop28KickGlide(g);
    case 29:
      return new Drop29BreathingMove(g);
    case 30:
      return new Drop30Coordination(g);
    case 31:
      return new Drop31FreestyleArms(g);
    case 32:
      return new Drop32FreestyleKickArms(g);
    case 33:
      return new Drop33FreestyleBreathe(g);
    case 34:
      return new Drop34FreestyleCoord(g);
    case 35:
      return new Drop35BackstrokeArms(g);
    case 36:
    default:
      return new Drop36BackstrokeCoord(g);
  }
}
