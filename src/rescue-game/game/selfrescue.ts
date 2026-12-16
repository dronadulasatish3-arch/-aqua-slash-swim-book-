import { Scene, type StepDef } from './scene';
import type { InputState } from './types';
import {
  drawFigure, drawFloat3D, poseTread, posePanic, poseSwim, poseHang, poseClimb, poseSit, poseFloat2D,
  poseWave, posePoint, poseIdle, poseWalk, NAVY, type Pose, type Joints,
} from './figure';
import { LOOK_GUARD, LOOK_COACH } from './data';
import {
  W, H, C, TAU, clamp, lerp, ease, rrect, txt, line, bubble, caption, prompt, tileGrid, waterFront,
  drawBunting, drawLifebuoy, rope, wrap,
} from './art';

export const SURF = 270;
export const DECK_Y = 250;
export const LW = 170;
export const RW = 880;
export const FLOOR = 505;
const RUNGS = [356, 318, 280, 242];
const LADDER_X = LW + 18;

function drawPoolSection(ctx: CanvasRenderingContext2D, t: number) {
  const g = ctx.createLinearGradient(0, 0, 0, DECK_Y);
  g.addColorStop(0, '#bfe9fb');
  g.addColorStop(1, '#f2fbff');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 5; i++) {
    rrect(ctx, 40 + i * 190, 70, 120, 110, 12, '#9fdcf7', 3);
    line(ctx, 100 + i * 190, 70, 100 + i * 190, 180, C.navy, 2.5, false);
    line(ctx, 40 + i * 190, 125, 160 + i * 190, 125, C.navy, 2.5, false);
  }
  rrect(ctx, W / 2 - 160, 18, 320, 52, 14, C.blue, 4);
  txt(ctx, 'AQUA SLASH', W / 2, 38, 28, C.yel, 'center');
  txt(ctx, 'SWIM CENTER', W / 2, 59, 11, '#fff', 'center', null);
  drawBunting(ctx, 0, W, 175, t);
  // pool interior (back wall and floor)
  tileGrid(ctx, LW, DECK_Y, RW - LW, FLOOR - DECK_Y, 36);
  rrect(ctx, LW, DECK_Y - 14, RW - LW, 20, 0, '#fff0bf', 3);
  tileGrid(ctx, LW, FLOOR, RW - LW, H - FLOOR, 36, '#7cc8f0', '#4aa3df');
  line(ctx, LW, FLOOR, RW, FLOOR, C.navy, 3, false);
  txt(ctx, 'DEEP END', LW + 400, 352, 14, '#4aa3df', 'center', null);
  // decks
  for (const [x0, x1] of [[0, LW], [RW, W]]) {
    tileGrid(ctx, x0, DECK_Y + 20, x1 - x0, H - DECK_Y - 20, 36, '#8fd0f3', '#69b8e6');
    rrect(ctx, x0 - 4, DECK_Y, x1 - x0 + 8, 22, 0, C.deck, 3.5);
  }
  line(ctx, LW, DECK_Y, LW, H, C.navy, 3.5, false);
  line(ctx, RW, DECK_Y, RW, H, C.navy, 3.5, false);
}

function drawLadder(ctx: CanvasRenderingContext2D, glow = false, t = 0) {
  const fx = LADDER_X, bx = LADDER_X + 12;
  const top = DECK_Y - 130, bot = SURF + 140;
  // back rail
  line(ctx, bx, top + 10, bx, bot - 10, '#78909c', 5);
  // rungs
  for (const y of RUNGS) {
    line(ctx, fx, y, bx, y - 8, '#eceff1', 5);
  }
  // front rail with handrail arc
  ctx.beginPath();
  ctx.moveTo(fx, bot);
  ctx.lineTo(fx, top + 12);
  ctx.quadraticCurveTo(fx, top, fx - 22, top);
  ctx.strokeStyle = C.navy;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.strokeStyle = '#eceff1';
  ctx.lineWidth = 5.5;
  ctx.stroke();
  if (glow) {
    ctx.beginPath();
    ctx.arc(fx + 6, 290, 70 + Math.sin(t * 4) * 4, 0, TAU);
    ctx.strokeStyle = 'rgba(255,210,63,.8)';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

abstract class WaterScene extends Scene {
  x = 480;
  oy = 0;
  face: 1 | -1 = 1;

  protected swimMove(dt: number, s: InputState, speed: number, minX = LW + 34, maxX = RW - 34) {
    const moving = Math.hypot(s.ax, s.ay * 0.6) > 0.15;
    this.x = clamp(this.x + s.ax * speed * dt, minX, maxX);
    this.oy = clamp(this.oy + s.ay * 50 * dt, -6, 46);
    if (Math.abs(s.ax) > 0.15) this.face = s.ax > 0 ? 1 : -1;
    return moving;
  }

  protected drawBG(ctx: CanvasRenderingContext2D, ladderGlow = false) {
    drawPoolSection(ctx, this.t);
    drawLadder(ctx, ladderGlow, this.t);
  }
  protected drawWater(ctx: CanvasRenderingContext2D) {
    waterFront(ctx, LW + 1, RW - 1, SURF, FLOOR, this.t);
    this.fx.draw(ctx);
  }
}

/* =====================================================================
   SELF 1 — STAY CALM
   ===================================================================== */
export class Self1 extends WaterScene {
  mission = 'STAY CALM';
  steps: StepDef[] = [
    { objective: 'Move with A/D/W/S and HOLD SPACE to thrash — watch your ENERGY drop', tip: 'This is a safe simulation. See how fast panicking wastes your energy.' },
    { objective: 'Now STOP. Let go of every key and stay still while you breathe', tip: 'Stopping all unnecessary movement saves energy. Breathe slowly and stay calm.' },
    { objective: 'Raise one arm and CALL FOR HELP — press E', tip: 'Stay calm, raise one arm and shout so a lifeguard sees you.' },
    { objective: 'Stay calm and hold the ring when it reaches you', tip: 'Let the lifeguard pull you in — kick gently if you can, otherwise just hold on.' },
  ];
  energy = 1;
  calm = 0;
  help: { t: number; x0: number } | null = null;
  private spl = 0;
  private moving = false;

  protected setup(step: number, restore: boolean) {
    this.help = step === 3 ? { t: 0, x0: this.x } : null;
    this.calm = 0;
    if (step === 0) this.energy = 1;
    if (restore) {
      this.x = 480;
      this.oy = 0;
      this.energy = step <= 1 ? 0.42 : 0.85;
    }
  }

  update(dt: number, s: InputState) {
    this.fx.update(dt);
    const thrash = s.jumpHeld && this.step <= 1;
    if (this.step <= 1) {
      const moving = this.swimMove(dt, s, thrash ? 150 : 90);
      this.moving = moving;
      const idle = !moving && !thrash && !s.interactHeld;
      if (this.step === 0) {
        const drain = (moving ? 0.07 : 0) + (thrash ? 0.22 : 0);
        this.energy = clamp(this.energy - drain * dt + (idle ? 0.01 * dt : 0), 0.2, 1);
        if (this.energy <= 0.43) {
          this.g.sfx('wrong');
          this.advance();
        }
      } else {
        if (idle) {
          this.calm += dt;
          this.energy = clamp(this.energy + 0.13 * dt, 0, 1);
        } else this.calm = Math.max(0, this.calm - 1.5 * dt);
        if (this.calm >= 3.5) this.advance();
      }
      this.spl -= dt;
      if (thrash || (moving && this.step === 0)) {
        if (this.spl <= 0) {
          this.spl = thrash ? 0.07 : 0.18;
          this.fx.burst(this.x + (Math.random() - 0.5) * 50, SURF, thrash ? 4 : 2);
        }
      } else if (Math.random() < dt * 1.6) this.fx.bubble(this.x + 10, SURF + 30);
    } else if (this.step === 2) {
      this.moving = this.swimMove(dt, s, 85);
      this.energy = clamp(this.energy + 0.05 * dt, 0, 1);
      if (s.interactPressed || s.jumpPressed) {
        this.help = { t: 0, x0: this.x };
        this.g.sfx('whistle');
        this.advance();
      }
    }
    if (this.step === 3 && !this.help) {
      this.help = { t: 0, x0: this.x };
    }
    if (this.help) {
      const h = this.help;
      h.t += dt;
      if (h.t > 0.8 && h.t < 0.9) this.g.sfx('throw');
      if (h.t > 1.7 && h.t < 1.8) {
        this.fx.burst(h.x0 + 40, SURF, 14);
        this.g.sfx('splash');
      }
      if (h.t > 2.2) this.x = lerp(h.x0, RW - 40, ease(clamp((h.t - 2.2) / 2.6, 0, 1)));
      if (h.t > 5.0) this.advance();
    }
    if (Math.random() < dt * 0.6) this.fx.bubble(this.x - 6, SURF + 50);
  }

  draw(ctx: CanvasRenderingContext2D) {
    this.drawBG(ctx);
    const t = this.t;
    // lifeguard on right deck
    const guardPose = this.help && this.help.t < 1.4 ? posePoint(-1, t) : poseIdle(t, -1);
    if (this.help && this.help.t < 1.4) guardPose.mouth = 'open';
    const gj = drawFigure(ctx, guardPose, LOOK_GUARD, 925, DECK_Y);
    // player
    const sink = (1 - this.energy) * 14 + (this.step === 0 ? 4 : 0) + Math.sin(t * (this.step === 0 ? 7 : 1.8)) * (this.step === 0 ? 3 : 2);
    const y = SURF + 30 + sink + this.oy;
    let pose: Pose;
    const h = this.help;
    if (h && h.t > 1.7) {
      pose = poseSwim(t * 0.85, 1, 0.7);
      pose.armF = { a: 1.4, b: 0.1 };
      pose.armB = { a: 1.2, b: 0.1 };
    } else if (this.step >= 2 && this.moving) {
      pose = poseSwim(t, this.face, 1.0);
    } else if (this.step >= 2) {
      pose = poseWave(t, this.face);
      pose.armB = { a: -0.6 + Math.sin(t * 2) * 0.2, b: 0.4 };
      pose.legF = { a: 0.5 + Math.sin(t * 2.2) * 0.2, b: -0.9 };
      pose.legB = { a: -0.1 + Math.sin(t * 2.2 + 2) * 0.2, b: -0.9 };
    } else if (this.step === 0 && s1thrash(this)) pose = posePanic(t, this.face);
    else if (this.moving) pose = poseSwim(t, this.face, 1.0);
    else if (this.step === 0) pose = poseTread(t, this.face, 0.7);
    else pose = poseTread(t * 0.6, this.face, 0.12);
    if (this.step === 1) pose.eyes = this.calm > 1 ? 'closed' : 'open';
    const j: Joints = drawFigure(ctx, pose, this.g.look, this.x, y, { anchor: 'hip' });
    // ring + rope
    if (h && h.t > 0.8) {
      const hand = { x: gj.handF.x, y: gj.handF.y };
      let rx: number, ry: number;
      const target = { x: h.x0 + 40, y: SURF };
      if (h.t < 1.7) {
        const u = (h.t - 0.8) / 0.9;
        rx = lerp(hand.x, target.x, u);
        ry = lerp(hand.y, target.y, u) - Math.sin(Math.PI * u) * 90;
      } else {
        rx = h.t < 2.2 ? target.x : this.x + 30;
        ry = SURF - 3;
      }
      rope(ctx, hand.x, hand.y, rx, ry, h.t < 1.7 ? 20 : 34);
      drawLifebuoy(ctx, rx, ry, 16, t);
    }
    this.drawWater(ctx);
    // speech
    if (this.step === 2) bubble(ctx, 'Stay calm… raise an arm…', this.x, y - 90, { size: 14 });
    if (h && h.t > 0.1 && h.t < 3) bubble(ctx, 'HELP!', j.head.x, j.head.y - 28, { size: 18, bg: '#fff3f3', fg: C.red, maxW: 90 });
    if (h && h.t > 0.3 && h.t < 3.2) bubble(ctx, 'I see you! Stay calm — help is coming!', 925, DECK_Y - 108, { size: 14, name: 'Lifeguard', maxW: 220 });
    // energy gauge
    this.drawEnergy(ctx);
    if (this.step === 1) this.drawCalmRing(ctx, j);
    if (this.step <= 1) caption(ctx, this.step === 0 ? 'A/D/W/S = move     SPACE (hold) = thrash' : 'Release ALL keys — stillness saves energy', H - 30);
    if (this.step === 2) caption(ctx, 'Press E (or Space) to raise your arm and call for help', H - 30);
  }

  private drawEnergy(ctx: CanvasRenderingContext2D) {
    const x = 36, y = 215, hgt = 170;
    rrect(ctx, x - 16, y - 34, 52, hgt + 62, 14, 'rgba(255,255,255,.9)', 3);
    txt(ctx, 'ENERGY', x + 10, y - 18, 11, C.navy, 'center', null);
    rrect(ctx, x - 2, y, 24, hgt, 8, '#eceff1', 2.5);
    const e = this.energy;
    const col = e > 0.65 ? '#43a047' : e > 0.4 ? C.yel : C.red;
    rrect(ctx, x, y + hgt * (1 - e), 20, hgt * e, 6, col, 0);
    txt(ctx, Math.round(e * 100) + '%', x + 10, y + hgt + 16, 14, C.navy, 'center', null);
  }

  private drawCalmRing(ctx: CanvasRenderingContext2D, j: Joints) {
    const r = 64 + Math.sin(this.t * 1.5) * 4;
    ctx.beginPath();
    ctx.arc(j.hip.x, j.hip.y - 18, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(this.calm / 3.5, 0, 1));
    ctx.strokeStyle = '#69f0ae';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.stroke();
    txt(ctx, this.calm > 0.4 ? 'RELAX… breathe…' : 'Stop moving!', j.hip.x, j.hip.y - 98, 15, '#fff', 'center');
  }
}
function s1thrash(sc: Self1) {
  return sc.g.input.s.jumpHeld;
}

/* =====================================================================
   SELF 2 — BACK FLOAT (3D camera)
   ===================================================================== */
const PARTS = [
  { name: 'HEAD', text: 'HEAD: tilt back so your ears rest in the water. Face stays up and out of the water.' },
  { name: 'ARMS', text: 'ARMS: spread out wide to the sides — like making a star — to balance.' },
  { name: 'BODY', text: 'BODY: tummy up, chest high and hips near the surface. Relax your back.' },
  { name: 'LEGS', text: 'LEGS: long and relaxed, toes pointing up. Tiny kicks only if you need them.' },
  { name: 'WATERLINE', text: 'WATERLINE: water at your ears and the sides of your body. Your face stays above it.' },
];

export class Self2 extends WaterScene {
  mission = 'BACK FLOAT';
  steps: StepDef[] = [
    { objective: 'Press SPACE to lean back into a back float (slow motion)', tip: 'Lean your head back, spread your arms and let your tummy rise. Stay relaxed.' },
    { objective: 'Rotate the camera: hold A / D to look around the float', tip: 'Looking from every angle shows how the whole body works together.' },
    { objective: 'Inspect all 5 parts with W / S: head, arms, body, legs, waterline', tip: 'Take your time — every part helps you float.' },
  ];
  p = 0;
  tgt = 0;
  yaw = 0.55;
  travelled = 0;
  slow = true;
  sel = -1;
  visited = new Set<number>();
  private pts: Record<string, { x: number; y: number }> = {};

  protected setup(step: number, restore: boolean) {
    if (step >= 1) {
      this.p = 1;
      this.tgt = 1;
    }
    if (restore) {
      this.travelled = step >= 2 ? 3 : 0;
      this.visited.clear();
      this.sel = -1;
    }
  }

  update(dt: number, s: InputState) {
    this.fx.update(dt);
    if (s.jumpPressed) {
      this.tgt = this.tgt ? 0 : 1;
      this.g.sfx('click');
    }
    if (s.interactPressed) this.slow = !this.slow;
    const rate = this.slow ? 0.16 : 0.45;
    this.p = clamp(this.p + Math.sign(this.tgt - this.p) * Math.min(Math.abs(this.tgt - this.p), dt * rate), 0, 1);
    const dy = s.ax * 1.5 * dt + (Math.abs(s.ax) < 0.1 && this.p > 0.95 ? 0.32 * dt : 0);
    this.yaw += dy;
    if (this.step >= 1) this.travelled += Math.abs(dy);
    if (this.p > 0.9 && this.step >= 2) {
      if (s.upPressed) this.pick((this.sel + 1) % 5);
      if (s.downPressed) this.pick((this.sel + 4) % 5);
    }
    if (this.step === 0 && this.p >= 0.985) this.advance();
    if (this.step === 1 && this.travelled > 2.6) this.advance();
    if (this.step === 2 && this.visited.size >= 5) this.advance();
    if (Math.random() < dt * 2.5) this.fx.bubble(110 + Math.random() * 740, SURF + 140 + Math.random() * 150);
  }

  private pick(i: number) {
    this.sel = i;
    this.visited.add(i);
    this.g.sfx('click');
  }

  draw(ctx: CanvasRenderingContext2D) {
    const cx = W / 2, cy = 310, S = 3.0, k = 0.24;
    const t = this.t;
    // backdrop
    const g = ctx.createLinearGradient(0, 0, 0, cy);
    g.addColorStop(0, '#bfe9fb');
    g.addColorStop(1, '#f2fbff');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, cy);
    for (let i = 0; i < 5; i++) {
      const wx = ((40 + i * 210 - this.yaw * 140) % 1050 + 1050) % 1050 - 90;
      rrect(ctx, wx, 90, 120, 100, 12, '#9fdcf7', 3);
    }
    const wg = ctx.createLinearGradient(0, cy, 0, H);
    wg.addColorStop(0, '#4fc3f7');
    wg.addColorStop(1, '#0d47a1');
    ctx.fillStyle = wg;
    ctx.fillRect(0, cy, W, H - cy);
    // rotating pool floor grid
    ctx.strokeStyle = 'rgba(255,255,255,.28)';
    ctx.lineWidth = 2;
    const pr = (X: number, Z: number) => {
      const x = X * Math.cos(this.yaw) + Z * Math.sin(this.yaw);
      const z = -X * Math.sin(this.yaw) + Z * Math.cos(this.yaw);
      return { x: cx + x * S, y: cy + 78 * S + z * S * k * 1.6 };
    };
    for (let a = -400; a <= 400; a += 80) {
      let p1 = pr(a, -400), p2 = pr(a, 400);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      p1 = pr(-400, a); p2 = pr(400, a);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    }
    // figure
    const F = drawFloat3D(ctx, { cx, cy, p: this.p, yaw: this.yaw, look: this.g.look, t, S, sel: this.sel });
    // water plane + tint
    const wt = ctx.createLinearGradient(0, cy, 0, H);
    wt.addColorStop(0, 'rgba(79,195,247,.42)');
    wt.addColorStop(1, 'rgba(13,71,161,.5)');
    ctx.fillStyle = wt;
    ctx.fillRect(0, cy, W, H - cy);
    ctx.beginPath();
    ctx.ellipse(cx, cy, 130 * S, 130 * S * k, 0, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.9)';
    ctx.lineWidth = 3;
    ctx.stroke();
    for (let i = 0; i < 2; i++) {
      const rr = ((t * 22 + i * 40) % 80) + 20;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rr * S * 0.9, rr * S * 0.9 * k, 0, 0, TAU);
      ctx.strokeStyle = `rgba(255,255,255,${0.5 - rr / 200})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    this.fx.draw(ctx);
    this.pts = { HEAD: F.head, ARMS: F.arms, BODY: F.body, LEGS: F.legs, WATERLINE: { x: cx - 130 * S * 0.82, y: cy + 3 } };
    if (this.p > 0.9) this.drawLabels(ctx, F);
    // slow-mo + camera badges
    rrect(ctx, W - 214, 120, 190, 34, 17, this.slow ? C.yel : '#cfd8dc', 3);
    txt(ctx, this.slow ? '🐢 SLOW MOTION  (E)' : '⏩ NORMAL SPEED  (E)', W - 119, 137, 14, C.navy, 'center', null);
    rrect(ctx, W - 214, 160, 190, 34, 17, '#fff', 3);
    txt(ctx, `📷 CAMERA  ${Math.round(((this.yaw % TAU) + TAU) % TAU * 180 / Math.PI)}°`, W - 119, 177, 14, C.navy, 'center', null);
    // phase text
    const ph = this.p < 0.02 ? 'UPRIGHT IN THE WATER' : this.p < 0.5 ? 'LEANING BACK…' : this.p < 0.985 ? 'TUMMY RISES…' : 'BACK FLOAT';
    txt(ctx, ph, W / 2, 128, 26, '#fff', 'center');
    if (this.step === 2 && this.sel >= 0) {
      caption(ctx, PARTS[this.sel].text, H - 60);
    } else {
      caption(ctx, 'SPACE lean back / stand up   •   A / D rotate camera   •   W / S inspect   •   E slow-motion', H - 28);
    }
    if (this.step === 2) txt(ctx, `Parts inspected: ${this.visited.size} / 5`, W / 2, 158, 16, C.yel, 'center');
  }

  private drawLabels(ctx: CanvasRenderingContext2D, F: ReturnType<typeof drawFloat3D>) {
    void F;
    const off: Record<string, [number, number]> = {
      HEAD: [-60, -80], ARMS: [60, -80], BODY: [0, 96], LEGS: [20, -76], WATERLINE: [-10, 36],
    };
    PARTS.forEach((pt, i) => {
      const P = this.pts[pt.name];
      const [dx, dy] = off[pt.name];
      const lx = clamp(P.x + dx, 70, W - 70), ly = clamp(P.y + dy, 200, H - 100);
      const on = this.sel === i;
      line(ctx, P.x, P.y, lx, ly, on ? C.yel : '#fff', on ? 4 : 2.5);
      circ(ctx, P.x, P.y, on ? 9 : 5, on ? C.yel : '#fff');
      ctx.font = '800 14px "Trebuchet MS", system-ui, sans-serif';
      const w = ctx.measureText(pt.name).width + 24;
      rrect(ctx, lx - w / 2, ly - 14, w, 28, 14, on ? C.yel : '#ffffff', 3);
      txt(ctx, pt.name, lx, ly, 14, C.navy, 'center', null);
    });
  }
}
function circ(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = NAVY;
  ctx.stroke();
}

/* =====================================================================
   SELF 3 — BREATHE & REST
   ===================================================================== */
const IN_T = 4, OUT_T = 6, CYCLE = IN_T + OUT_T;

export class Self3 extends WaterScene {
  mission = 'BREATHE & REST';
  steps: StepDef[] = [
    { objective: 'Press SPACE to start the guided breathing demonstration', tip: 'Float on your back and relax. There is no rush and no breath-holding.' },
    { objective: 'Follow the guide for 3 slow, calm breaths', tip: 'Breathe IN through your mouth, then OUT through your nose. Press E to pause any time.' },
  ];
  running = false;
  bt = 0;
  breaths = 0;
  rest = 0;
  private acc = 0;
  private lastPhase = '';

  protected setup(step: number, restore: boolean) {
    this.x = 500;
    if (restore) {
      this.running = false;
      this.bt = 0;
      this.breaths = 0;
    }
    if (step === 1 && !this.running) this.running = true;
  }

  update(dt: number, s: InputState) {
    this.fx.update(dt);
    this.x = clamp(this.x + s.ax * 35 * dt, 330, 640);
    if (this.step === 0 && (s.jumpPressed || s.interactPressed)) {
      this.running = true;
      this.advance();
    } else if (this.step === 1 && s.interactPressed) this.running = !this.running;
    if (this.running) {
      const prevCycle = Math.floor(this.bt / CYCLE);
      this.bt += dt;
      const c = Math.floor(this.bt / CYCLE);
      if (c > prevCycle) {
        this.breaths = c;
        this.rest = clamp(c / 3, 0, 1);
        this.g.sfx('ding');
        if (c >= 3 && this.step === 1) this.advance();
      }
    }
    const ct = this.bt % CYCLE;
    const inhale = ct < IN_T;
    const ph = this.running ? (inhale ? 'in' : 'out') : '';
    if (ph !== this.lastPhase) {
      this.lastPhase = ph;
      if (ph === 'in') this.g.sfx('inhale');
      if (ph === 'out') this.g.sfx('exhale');
    }
    this.acc += dt;
    if (this.running && this.acc > 0.22) {
      this.acc = 0;
      this.spawnAir(inhale);
    }
  }

  private mouth = { x: 400, y: 280 };
  private nose = { x: 400, y: 270 };

  private spawnAir(inhale: boolean) {
    const m = this.mouth, n = this.nose;
    if (inhale) {
      const sx = m.x + (Math.random() - 0.5) * 90, sy = m.y - 120 - Math.random() * 30;
      const life = 1.1;
      this.fx.air(sx, sy, (m.x - sx) / life, (m.y - 6 - sy) / life, life, '#fff59d');
    } else {
      const life = 1.5;
      this.fx.air(n.x + (Math.random() - 0.5) * 6, n.y - 6, (Math.random() - 0.5) * 30, -75, life, '#9be7ff');
      if (Math.random() < 0.7) this.fx.bubble(n.x, n.y - 10);
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    this.drawBG(ctx);
    const t = this.t;
    const ct = this.bt % CYCLE;
    const inhale = ct < IN_T;
    const level = !this.running ? 0.3 : inhale ? ct / IN_T : 1 - (ct - IN_T) / OUT_T;
    const sc = 2.5;
    const pose = poseFloat2D(t, 1, true);
    pose.mouth = this.running && !inhale ? 'flat' : this.running ? 'o' : 'smile';
    const hipY = SURF - 12 + Math.sin(t * 1.1) * 2 - level * 3;
    const hipX = this.x + 110;
    const j = drawFigure(ctx, pose, this.g.look, hipX, hipY, { anchor: 'hip', scale: sc });
    this.mouth = { x: j.mouth.x, y: j.mouth.y };
    this.nose = { x: j.nose.x, y: j.nose.y };
    // chest bulge
    const cxm = lerp(j.hip.x, j.neck.x, 0.55), cym = lerp(j.hip.y, j.neck.y, 0.55);
    ctx.beginPath();
    ctx.ellipse(cxm, cym - 8 - level * 4, 34 + level * 12, 12 + level * 10, 0, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.fill();
    this.drawWater(ctx);
    // labels
    if (this.running) {
      const m = this.mouth, n = this.nose;
      if (inhale) {
        line(ctx, m.x + 6, m.y - 8, m.x + 80, m.y - 90, C.yel, 4);
        pill(ctx, 'IN THROUGH MOUTH', m.x + 80, m.y - 104, C.yel);
      } else {
        line(ctx, n.x - 2, n.y - 8, n.x - 70, n.y - 100, '#4fc3f7', 4);
        pill(ctx, 'OUT THROUGH NOSE', n.x - 70, n.y - 114, '#4fc3f7');
      }
    } else if (this.step === 1) {
      pill(ctx, 'PAUSED — press E to continue', W / 2, 200, '#cfd8dc');
    }
    // lungs panel
    rrect(ctx, 742, 118, 184, 208, 18, 'rgba(255,255,255,.92)', 3);
    txt(ctx, 'BREATHING GUIDE', 834, 136, 13, C.navy, 'center', null);
    for (const d of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(834 + d * 26, 196, 20 + level * 9, 34 + level * 12, d * 0.12, 0, TAU);
      ctx.fillStyle = '#ff8a80';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = NAVY;
      ctx.stroke();
    }
    rrect(ctx, 830, 156, 8, 36, 3, '#ffd180', 2);
    const act = (on: boolean, c: string) => (on ? c : '#eceff1');
    rrect(ctx, 754, 252, 160, 26, 13, act(this.running && inhale, C.yel), 2.5);
    txt(ctx, 'IN THROUGH MOUTH', 834, 265, 12, C.navy, 'center', null);
    rrect(ctx, 754, 284, 160, 26, 13, act(this.running && !inhale, '#4fc3f7'), 2.5);
    txt(ctx, 'OUT THROUGH NOSE', 834, 297, 12, C.navy, 'center', null);
    // rest meter
    rrect(ctx, 40, 215, 220, 56, 14, 'rgba(255,255,255,.92)', 3);
    txt(ctx, `BREATHS  ${Math.min(this.breaths, 3)} / 3`, 150, 233, 14, C.navy, 'center', null);
    rrect(ctx, 56, 247, 188, 12, 6, '#eceff1', 2);
    rrect(ctx, 56, 247, 188 * (this.rest), 12, 6, '#69f0ae', 0);
    caption(ctx, this.step === 0 ? 'Press SPACE to begin. Relax — nothing is timed.' : 'Slow and easy. A / D drift gently • E pause / resume', H - 30);
  }
}

function pill(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, col: string) {
  ctx.font = '800 20px "Trebuchet MS", system-ui, sans-serif';
  const w = ctx.measureText(text).width + 36;
  rrect(ctx, x - w / 2, y - 18, w, 36, 18, col, 3.5);
  txt(ctx, text, x, y, 20, C.navy, 'center', null);
}

/* =====================================================================
   SELF 4 — MOVE TO SAFETY
   ===================================================================== */
export class Self4 extends WaterScene {
  mission = 'MOVE TO SAFETY';
  steps: StepDef[] = [
    { objective: 'LOOK AROUND: press E to scan the pool', tip: 'Stay calm and look around. Turn your head to see where the walls are.' },
    { objective: 'IDENTIFY the nearest wall: face it and press E', tip: 'Compare the distances. The nearest wall is the quickest way to safety.' },
    { objective: 'MOVE to the wall with A / D (and W / S)', tip: 'Swim or paddle slowly and steadily. Keep your head up and keep going.' },
    { objective: 'HOLD the wall: press E at the wall', tip: 'Hold the edge with both hands. Rest, breathe, then call for help or use the ladder.' },
  ];
  scan = -1;
  marked: 'L' | 'R' | null = null;
  holdT = -1;
  holdSide: 1 | -1 = -1;
  moving = false;
  private nearHint = 0;

  protected setup(step: number, restore: boolean) {
    if (step === 0) this.x = 400;
    this.scan = step >= 1 ? 9 : -1;
    if (step < 2) this.marked = null;
    if (step >= 2 && !this.marked) this.marked = 'L';
    this.holdT = -1;
    if (restore) {
      this.x = 400;
      this.oy = 0;
    }
  }

  private dists() {
    return { L: (this.x - LW) / 40, R: (RW - this.x) / 40 };
  }

  update(dt: number, s: InputState) {
    this.fx.update(dt);
    this.nearHint -= dt;
    if (this.scan >= 0 && this.scan < 3) {
      this.scan += dt;
      if (this.scan >= 3 && this.step === 0) {
        this.scan = 9;
        this.advance();
      }
    }
    if (this.holdT >= 0) {
      this.holdT += dt;
      if (this.holdT > 2.2 && this.step === 3) this.advance();
      return;
    }
    this.moving = this.step === 0 && this.scan >= 0 ? false : this.swimMove(dt, s, 85);
    const d = this.dists();
    const nearest: 'L' | 'R' = d.L <= d.R ? 'L' : 'R';
    if (this.step === 0 && this.scan < 0 && (s.interactPressed || s.jumpPressed)) {
      this.scan = 0;
      this.g.sfx('click');
    }
    if (this.step === 1 && (s.interactPressed || s.jumpPressed)) {
      const facing: 'L' | 'R' = this.face < 0 ? 'L' : 'R';
      if (facing === nearest) {
        this.marked = nearest;
        this.g.sfx('ding');
        this.advance();
      } else {
        this.g.sfx('wrong');
        this.say(`Not that way! The ${nearest === 'L' ? 'LEFT' : 'RIGHT'} wall is closer (${d[nearest].toFixed(1)} m vs ${d[facing].toFixed(1)} m). Face it and press E.`);
      }
    }
    if (this.step === 2 && this.marked) {
      const wallX = this.marked === 'L' ? LW : RW;
      if (Math.abs(this.x - wallX) <= 42) {
        this.x = this.marked === 'L' ? LW + 14 : RW - 14;
        this.face = this.marked === 'L' ? -1 : 1;
        this.advance();
      } else if (this.nearHint <= 0 && ((this.marked === 'L') !== (this.x - wallX > 0 ? true : false) ? false : false)) {
        this.nearHint = 6;
      }
    }
    if (this.step === 3 && (s.interactPressed || s.jumpPressed)) {
      this.holdT = 0;
      this.holdSide = this.marked === 'R' ? 1 : -1;
      this.g.sfx('ding');
      this.fx.spark(this.holdSide < 0 ? LW + 4 : RW - 4, DECK_Y, 8);
    }
    if (Math.random() < dt * 0.8) this.fx.bubble(this.x - 6, SURF + 50);
  }

  draw(ctx: CanvasRenderingContext2D) {
    const t = this.t;
    this.drawBG(ctx, this.step === 3 && this.marked === 'L');
    const d = this.dists();
    const nearest: 'L' | 'R' = d.L <= d.R ? 'L' : 'R';
    let pose: Pose;
    let y = SURF + 30 + this.oy + Math.sin(t * 1.8) * 2;
    let x = this.x;
    if (this.holdT >= 0) {
      pose = poseHang(this.holdSide, t);
      x = this.holdSide < 0 ? LW + 12 : RW - 12;
      y = SURF + 46;
    } else if (this.step === 3 && this.marked && Math.abs(this.x - (this.marked === 'L' ? LW + 14 : RW - 14)) < 5) {
      pose = poseHang(this.face, t);
      y = SURF + 46;
    } else if (this.scan >= 0 && this.scan < 3 && this.step === 0) {
      pose = poseTread(t, this.face, 0.2);
      const ph = this.scan / 3;
      const dir = ph < 0.5 ? -1 : 1;
      pose.facing = dir as 1 | -1;
      pose.head = Math.sin(ph * TAU * 2) * 0.35;
    } else if (this.moving) {
      pose = poseSwim(t, this.face, 0.8);
      y = SURF + 10 + this.oy * 0.5;
    } else pose = poseTread(t, this.face, 0.18);
    const j = drawFigure(ctx, pose, this.g.look, x, y, { anchor: 'hip' });
    // vision cone
    if (this.step === 0 && this.scan >= 0 && this.scan < 3) {
      const dir = pose.facing;
      ctx.beginPath();
      ctx.moveTo(j.head.x, j.head.y);
      ctx.lineTo(j.head.x + dir * 300, j.head.y - 90);
      ctx.lineTo(j.head.x + dir * 300, j.head.y + 90);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,235,59,.28)';
      ctx.fill();
    }
    this.drawWater(ctx);
    // wall markers (after scanning)
    if (this.step >= 1) {
      for (const side of ['L', 'R'] as const) {
        const wx = side === 'L' ? LW : RW;
        const near = side === nearest;
        const col = near ? '#69f0ae' : '#ffcdd2';
        const midX = (this.x + wx) / 2;
        const yy = SURF + 100;
        line(ctx, this.x, yy, wx + (side === 'L' ? 6 : -6), yy, col, 4);
        ctx.beginPath();
        ctx.moveTo(wx + (side === 'L' ? 6 : -6), yy);
        ctx.lineTo(wx + (side === 'L' ? 22 : -22), yy - 9);
        ctx.lineTo(wx + (side === 'L' ? 22 : -22), yy + 9);
        ctx.closePath();
        ctx.fillStyle = col;
        ctx.fill();
        rrect(ctx, midX - 70, yy - 40, 140, 30, 15, near ? '#c8f7d4' : '#fff', 3);
        txt(ctx, `${side === 'L' ? 'LEFT' : 'RIGHT'} WALL  ${d[side].toFixed(1)} m${near ? ' ★' : ''}`, midX, yy - 25, 13, C.navy, 'center', null);
      }
      txt(ctx, 'LADDER', LADDER_X + 40, DECK_Y - 90, 14, '#fff', 'center');
    }
    if (this.step === 0 && this.scan < 0) caption(ctx, 'Press E to LOOK AROUND', H - 30);
    else if (this.step === 0) caption(ctx, 'Looking left… looking right… spotting the walls', H - 30);
    if (this.step === 1) caption(ctx, 'Face the closest wall (A / D) and press E to mark it', H - 30);
    if (this.step === 2) caption(ctx, 'Swim toward the marked wall — slow and steady', H - 30);
    if (this.step === 3 && this.holdT < 0) {
      const wx = this.marked === 'R' ? RW - 14 : LW + 14;
      prompt(ctx, 'Hold the wall', wx + (this.marked === 'R' ? -30 : 50), SURF - 70, t);
    }
    if (this.holdT >= 0) caption(ctx, 'Holding the wall with both hands. Safe! Rest, breathe, and signal for help.', H - 30);
  }
}

/* =====================================================================
   SELF 5 — GET OUT SAFELY
   ===================================================================== */
export class Self5 extends WaterScene {
  mission = 'GET OUT SAFELY';
  steps: StepDef[] = [
    { objective: 'Swim to the LADDER on the left wall (A / D)', tip: 'Move slowly and steadily to the ladder. Only use ladders you can reach safely.' },
    { objective: 'Hold BOTH ladder rails: press E', tip: 'Use both hands on the rails before you move your feet.' },
    { objective: 'Climb ONE step at a time: press W / ↑ three times', tip: 'Keep three points of contact. Move one hand or foot at a time.' },
    { objective: 'Sit on the pool deck: press E', tip: 'Sit down on the deck first — do not stand up quickly or run.' },
    { objective: 'Tell a COACH or LIFEGUARD: press E', tip: 'Always tell an adult you struggled in the water, even if you feel fine now.' },
  ];
  rung = 0;
  mode: 'swim' | 'ladder' | 'climb' | 'sit' | 'sitdone' = 'swim';
  anim = 0;
  fromRung = 0;
  coach: { t: number } | null = null;
  moving = false;

  protected setup(step: number, restore: boolean) {
    this.coach = null;
    if (step === 0) {
      if (!restore) this.x = 420;
      this.mode = 'swim';
      this.rung = 0;
    }
    if (restore) {
      if (step === 0) {
        this.x = 420;
        this.oy = 0;
      }
      if (step === 1) {
        this.mode = 'swim';
        this.x = LW + 60;
      }
      if (step === 2) {
        this.mode = 'ladder';
        this.rung = 0;
      }
      if (step === 3) {
        this.mode = 'ladder';
        this.rung = 3;
      }
      if (step === 4) this.mode = 'sitdone';
    }
  }

  private ladderPos(r: number) {
    return { x: LW + 34, y: RUNGS[r] - 40 };
  }

  update(dt: number, s: InputState) {
    this.fx.update(dt);
    const act = s.interactPressed || s.jumpPressed;
    this.moving = false;
    if (this.mode === 'swim') {
      this.moving = this.swimMove(dt, s, 90, LW + 40, RW - 40);
      if (this.step === 0 && this.x < LW + 85) {
        this.advance();
      }
      if (this.step === 1 && act) {
        if (this.x < LW + 110) {
          this.mode = 'climb';
          this.fromRung = -1;
          this.anim = 0;
          this.g.sfx('click');
        } else this.say('Swim closer to the ladder first.');
      }
    } else if (this.mode === 'climb') {
      this.anim += dt / 0.85;
      if (this.anim >= 1) {
        this.anim = 1;
        this.mode = 'ladder';
        if (this.fromRung === -1) {
          this.rung = 0;
          this.x = this.ladderPos(0).x;
          this.advance();
        } else {
          this.rung = this.fromRung + 1;
          if (this.rung >= 3 && this.step === 2) this.advance();
        }
      }
    } else if (this.mode === 'ladder') {
      if (this.step === 2 && (s.upPressed || s.jumpPressed) && this.rung < 3) {
        this.mode = 'climb';
        this.fromRung = this.rung;
        this.anim = 0;
        this.g.sfx('click');
      } else if (this.step === 2 && s.downPressed) this.say('Keep climbing UP — one step at a time (W / ↑).');
      if (this.step === 3 && act) {
        this.mode = 'sit';
        this.anim = 0;
      }
    } else if (this.mode === 'sit') {
      this.anim += dt / 1.5;
      if (this.anim >= 1) {
        this.mode = 'sitdone';
        this.advance();
      }
    } else if (this.mode === 'sitdone') {
      if (this.step === 4 && !this.coach && act) {
        this.coach = { t: 0 };
        this.g.sfx('ding');
      }
      if (this.coach) {
        this.coach.t += dt;
        if (this.coach.t > 5.2) this.advance();
      }
    }
    if (Math.random() < dt * 0.8) this.fx.bubble(this.x - 6, SURF + 50);
  }

  draw(ctx: CanvasRenderingContext2D) {
    const t = this.t;
    this.drawBG(ctx, this.step === 0 || (this.step === 1 && this.mode === 'swim'));
    // coach on deck
    const c = this.coach;
    const coachX = c ? lerp(52, 112, ease(clamp((c.t - 1.5) / 1.5, 0, 1))) : 52;
    const coachMoving = !!c && c.t > 1.5 && c.t < 3;
    const cpose = coachMoving ? poseWalk(t, 1, 1) : c && c.t > 3 ? poseWave(t, 1) : poseIdle(t, 1);
    if (c && c.t > 3) cpose.armF = { a: 1.4, b: 0 };
    drawFigure(ctx, cpose, LOOK_COACH, coachX, DECK_Y);
    if (c && c.t > 3.2) {
      // towel
      rrect(ctx, coachX + 18, DECK_Y - 50, 30, 20, 4, '#ffeb3b', 2.5);
    }
    // player
    let pose: Pose;
    let px = this.x, py = SURF + 30 + this.oy + Math.sin(t * 1.8) * 2;
    let anchor: 'hip' | 'feet' = 'hip';
    if (this.mode === 'swim') {
      if (this.moving) {
        pose = poseSwim(t, this.face, 0.8);
        py = SURF + 10;
      } else pose = poseTread(t, this.face, 0.18);
      if (this.step === 1 && Math.abs(this.x - LADDER_X) < 110) pose.facing = -1;
    } else if (this.mode === 'ladder' || this.mode === 'climb') {
      const from = this.mode === 'climb' ? this.fromRung : this.rung;
      const to = this.mode === 'climb' ? this.fromRung + 1 : this.rung;
      let k = this.mode === 'climb' ? ease(clamp(this.anim, 0, 1)) : 0;
      if (this.mode === 'climb' && this.fromRung === -1) {
        const start = { x: this.x, y: SURF + 30 };
        const end = this.ladderPos(0);
        px = lerp(start.x, end.x, k);
        py = lerp(start.y, end.y, k) + 6 * Math.sin(Math.PI * k);
        pose = poseClimb(-1, k);
      } else {
        const a = this.ladderPos(from), b = this.ladderPos(to);
        px = lerp(a.x, b.x, k);
        py = lerp(a.y, b.y, k);
        pose = poseClimb(-1, this.mode === 'climb' ? this.anim * 0.5 + (this.fromRung % 2) * 0.5 : this.rung % 2 ? 0.25 : 0.75);
        if (this.mode === 'ladder') pose.legF = { a: 0.1, b: 0 }, pose.legB = { a: 0.1, b: 0 };
      }
      void k;
      k = 0;
    } else if (this.mode === 'sit') {
      const a = this.ladderPos(3);
      const k = ease(clamp(this.anim, 0, 1));
      const sitX = LW - 28, sitY = DECK_Y - 9;
      px = lerp(a.x, sitX, k);
      py = lerp(a.y, sitY, k) - Math.sin(Math.PI * k) * 26;
      pose = k < 0.55 ? poseClimb(-1, k * 2) : poseSit(t, 1, false);
      if (k >= 0.55) pose.facing = 1;
    } else {
      px = LW - 28;
      py = DECK_Y - 9;
      pose = poseSit(t, 1, true);
      if (this.coach && this.coach.t > 3) pose.armF = { a: 0.6, b: 0.1 };
    }
    drawFigure(ctx, pose, this.g.look, px, py, { anchor });
    this.drawWater(ctx);
    // prompts
    if (this.mode === 'swim' && this.step === 1 && this.x < LW + 110) prompt(ctx, 'Hold both rails', LADDER_X + 60, SURF - 70, t);
    if (this.mode === 'ladder' && this.step === 3) prompt(ctx, 'Sit on the deck', LADDER_X + 70, 140, t);
    if (this.mode === 'ladder' && this.step === 2) {
      txt(ctx, `RUNG ${this.rung} / 3`, LADDER_X + 80, 180, 16, C.yel, 'center');
      txt(ctx, 'both hands on the rails', LADDER_X + 80, 202, 13, '#fff', 'center');
    }
    if (this.mode === 'sitdone' && this.step === 4 && !this.coach) prompt(ctx, 'Tell the coach', 100, 100, t);
    if (c) {
      if (c.t < 3.2) bubble(ctx, "Coach! I got into trouble in the water. I'm out now.", LW - 28, DECK_Y - 108, { size: 14, name: 'You', maxW: 230 });
      if (c.t > 1.2 && c.t < 5) bubble(ctx, "Thank you for telling me. Let's get you a towel and check how you feel.", 52, DECK_Y - 112, { size: 14, name: 'Coach', maxW: 220 });
    }
    const cap = [
      'Swim slowly to the ladder on the left wall',
      'Reach out and hold BOTH rails — press E',
      'One step at a time: press W / ↑ for each rung',
      'At the top, sit on the deck edge — press E',
      'Tell the coach or lifeguard — press E',
    ][this.step];
    caption(ctx, cap, H - 30);
  }
}

// keep helper imports referenced
void [wrap, drawLifebuoy];
