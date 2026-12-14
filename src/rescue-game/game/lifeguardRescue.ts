import type { Game } from './game';
import type { Fx } from './fx';
import {
  drawFigure, poseWalk, posePoint, poseJump, poseSwim, poseTread, posePanic, poseHang,
  poseClimb, poseSit, poseCrouch, poseWave, poseIdle, basePose, type Pose,
} from './figure';
import { LOOK_GUARD, LOOK_SWIMMER } from './data';
import { drawTube, lerp, clamp, ease } from './art';
import { GROUND, PL, WS } from './world';

const PH = [
  { name: 'whistle', dur: 1.9, cap: 'The lifeguard sees the swimmer and blows the whistle. A trained rescuer takes charge.' },
  { name: 'run1', dur: 1.0, cap: 'Going straight to the rescue equipment...' },
  { name: 'equip', dur: 1.5, cap: 'The lifeguard grabs a RESCUE TUBE. Trained rescuers never go in without equipment.' },
  { name: 'run2', dur: 1.7, cap: 'Eyes on the swimmer the whole time.' },
  { name: 'jump', dur: 0.9, cap: 'Stride jump: head up and eyes on the swimmer.' },
  { name: 'swim', dur: 1.7, cap: 'A fast, controlled approach with the tube.' },
  { name: 'secure', dur: 1.8, cap: 'The tube gives the swimmer something to hold. The swimmer calms down.' },
  { name: 'tow', dur: 3.0, cap: 'Towing the swimmer calmly and safely to the wall.' },
  { name: 'exit', dur: 2.8, cap: 'Helping the swimmer out of the water, one careful step at a time.' },
  { name: 'care', dur: 2.6, cap: 'The lifeguard checks on the swimmer. Everyone is safe — thanks to trained help!' },
];
const TOTAL = PH.reduce((a, p) => a + p.dur, 0);

interface Fig {
  x: number;
  y: number;
  pose: Pose;
  anchor: 'feet' | 'hip';
}

export class LifeguardRescue {
  t = 0;
  phase = 0;
  done = false;
  caption = PH[0].cap;
  lg: Fig = { x: 0, y: GROUND, pose: basePose(1), anchor: 'feet' };
  sw: Fig = { x: 0, y: WS, pose: basePose(1), anchor: 'hip' };
  tube: { x: number; y: number; ang: number; show: boolean } = { x: 0, y: 0, ang: 0, show: false };
  private entered = -1;
  private splashed = false;

  constructor(
    private g: Game,
    private fx: Fx,
    private towerX: number,
    private rackX: number,
    private swimX: number,
  ) {
    this.compute(0, 0);
  }

  get focusX() {
    return clamp(this.phase < 4 ? this.lg.x : (this.lg.x + this.sw.x) / 2, 420, 1000);
  }

  update(dt: number) {
    if (this.done) return;
    this.t += dt;
    if (this.t >= TOTAL) {
      this.done = true;
      this.t = TOTAL - 0.001;
    }
    let acc = 0;
    let idx = 0;
    for (; idx < PH.length; idx++) {
      if (this.t < acc + PH[idx].dur) break;
      acc += PH[idx].dur;
    }
    idx = Math.min(idx, PH.length - 1);
    const u = clamp((this.t - acc) / PH[idx].dur, 0, 1);
    if (idx !== this.entered) {
      this.entered = idx;
      this.phase = idx;
      this.caption = PH[idx].cap;
      if (idx === 0) this.g.sfx('whistle');
      if (idx === 2) this.g.sfx('pickup');
      if (idx === 6) this.g.sfx('ding');
    }
    this.compute(idx, u);
    if (idx === 4 && u > 0.82 && !this.splashed) {
      this.splashed = true;
      this.fx.burst(PL + 30, WS, 22);
      this.g.sfx('splash');
    }
    if (idx < 4) this.splashed = false;
  }

  private compute(i: number, u: number) {
    const t = this.t;
    const lg = this.lg, sw = this.sw;
    const swimmerPanic = (): Fig => ({ x: this.swimX, y: WS + 30 + Math.sin(t * 3) * 2, pose: posePanic(t, -1), anchor: 'hip' });
    this.tube.show = false;
    const wallX = PL + 30;
    const upright = (x: number): Fig => ({ x, y: WS + 30, pose: poseTread(t, 1, 0.4), anchor: 'hip' });
    switch (i) {
      case 0: {
        Object.assign(lg, { x: this.towerX, y: GROUND, anchor: 'feet', pose: posePoint(1, t) });
        Object.assign(sw, swimmerPanic());
        break;
      }
      case 1: {
        Object.assign(lg, { x: lerp(this.towerX, this.rackX, ease(u)), y: GROUND, anchor: 'feet', pose: poseWalk(t, -1, 1.6) });
        Object.assign(sw, swimmerPanic());
        break;
      }
      case 2: {
        const p = poseWave(t, 1);
        p.armF = { a: lerp(0.2, 2.2, Math.sin(u * Math.PI)), b: 0.2 };
        Object.assign(lg, { x: this.rackX, y: GROUND, anchor: 'feet', pose: p });
        Object.assign(sw, swimmerPanic());
        this.tube = { x: lerp(this.rackX - 60, this.rackX, u), y: lerp(GROUND - 120, GROUND - 60, u), ang: lerp(0, -0.5, u), show: true };
        break;
      }
      case 3: {
        Object.assign(lg, { x: lerp(this.rackX, PL - 22, ease(u)), y: GROUND, anchor: 'feet', pose: poseWalk(t, 1, 1.7) });
        Object.assign(sw, swimmerPanic());
        break;
      }
      case 4: {
        Object.assign(lg, {
          x: lerp(PL - 22, PL + 30, u),
          y: GROUND - 8 - 64 * Math.sin(Math.PI * u) + 40 * u * u * u,
          anchor: 'feet',
          pose: poseJump(1, u < 0.5),
        });
        Object.assign(sw, swimmerPanic());
        break;
      }
      case 5: {
        Object.assign(lg, { x: lerp(PL + 30, this.swimX - 56, ease(u)), y: WS + 8, anchor: 'hip', pose: poseSwim(t, 1, 1.1) });
        Object.assign(sw, swimmerPanic());
        break;
      }
      case 6: {
        const f = upright(this.swimX - 56);
        const p = f.pose;
        p.armF = { a: 1.4, b: 0 };
        Object.assign(lg, f);
        const calm = u > 0.45;
        Object.assign(sw, {
          x: this.swimX,
          y: WS + 30,
          anchor: 'hip',
          pose: calm ? Object.assign(poseTread(t, -1, 0.15), { armF: { a: 1.35, b: 0.1 }, armB: { a: 1.2, b: 0.1 } }) : posePanic(t, -1),
        });
        this.tube = { x: this.swimX - 22, y: WS + 14, ang: 0, show: true };
        break;
      }
      case 7: {
        const x = lerp(this.swimX - 56, wallX, ease(u));
        Object.assign(lg, { x, y: WS + 8, anchor: 'hip', pose: poseSwim(t, -1, 0.7) });
        const p = Object.assign(poseTread(t, -1, 0.15), { armF: { a: 1.35, b: 0.1 }, armB: { a: 1.2, b: 0.1 } });
        Object.assign(sw, { x: x + 62, y: WS + 30, anchor: 'hip', pose: p });
        this.tube = { x: x + 32, y: WS + 8, ang: 0, show: true };
        break;
      }
      case 8: {
        const startX = wallX + 62;
        const sitX = PL - 26, sitY = GROUND - 9;
        // swimmer
        if (u < 0.22) {
          const p = Object.assign(poseTread(t, -1, 0.15), { armF: { a: 1.35, b: 0.1 }, armB: { a: 1.2, b: 0.1 } });
          Object.assign(sw, { x: lerp(startX, PL + 14, u / 0.22), y: WS + 30, anchor: 'hip', pose: p });
        } else if (u < 0.7) {
          const k = (u - 0.22) / 0.48;
          Object.assign(sw, { x: lerp(PL + 14, sitX, ease(k)), y: lerp(WS + 30, sitY, ease(k)) - Math.sin(Math.PI * k) * 14, anchor: 'hip', pose: poseClimb(-1, k * 2) });
        } else {
          Object.assign(sw, { x: sitX, y: sitY, anchor: 'hip', pose: poseSit(t, 1, false) });
        }
        // lifeguard
        if (u < 0.7) {
          Object.assign(lg, { x: lerp(wallX + 0, PL + 20, ease(Math.min(1, u / 0.3))), y: WS + 30, anchor: 'hip', pose: poseHang(-1, t) });
        } else {
          const k = (u - 0.7) / 0.3;
          Object.assign(lg, { x: lerp(PL + 20, PL - 70, ease(k)), y: lerp(WS + 30, GROUND - 40, ease(k)) - Math.sin(Math.PI * k) * 10, anchor: 'hip', pose: poseClimb(1, k * 2) });
          if (k > 0.99) Object.assign(lg, { y: GROUND, anchor: 'feet', pose: poseIdle(t, 1) });
        }
        break;
      }
      default: {
        Object.assign(sw, { x: PL - 26, y: GROUND - 9, anchor: 'hip', pose: poseSit(t, 1, false) });
        const p = u > 0.45 ? poseWave(t, 1) : poseCrouch(1, 0.2);
        Object.assign(lg, { x: PL - 68, y: GROUND, anchor: 'feet', pose: p });
        break;
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    const sw = this.sw, lg = this.lg;
    drawFigure(ctx, sw.pose, LOOK_SWIMMER, sw.x, sw.y, { anchor: sw.anchor });
    const j = drawFigure(ctx, lg.pose, LOOK_GUARD, lg.x, lg.y, { anchor: lg.anchor });
    if (this.tube.show) {
      let { x, y, ang } = this.tube;
      if (this.phase === 6) {
        // tube held between lifeguard and swimmer
        x = (j.handF.x + sw.x) / 2 - 6;
        y = j.handF.y + 2;
        ang = 0;
      }
      drawTube(ctx, x, y, ang, 1);
    } else if (this.phase >= 3 && this.phase < 7) {
      drawTube(ctx, j.hip.x - lg.pose.facing * 4, j.neck.y + 14, lg.pose.facing * -0.75, 0.8);
    } else if (this.phase >= 8) {
      drawTube(ctx, j.hip.x - lg.pose.facing * 6, j.hip.y - 10, lg.pose.facing * -0.75, 0.8);
    }
  }
}
