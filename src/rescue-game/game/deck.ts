import { Scene } from './scene';
import type { Game } from './game';
import type { InputState } from './types';
import {
  drawFigure, poseIdle, poseWalk, poseJump, poseCrouch, poseCarry, posePanic, poseTread, poseHang,
  type Pose, type Joints,
} from './figure';
import { LOOK_GUARD, LOOK_SWIMMER } from './data';
import {
  W, H, C, TAU, clamp, rrect, txt, prompt, caption, tileGrid, waterFront, drawSky, drawBench, drawAlarmStation,
  drawPhone, drawTower, drawSafeSpot, drawBarrier, drawRackBoard, drawPole, drawLifebuoy, drawPullBuoy,
  drawKickboard, drawBunting, bubble, line,
} from './art';
import { LifeguardRescue } from './lifeguardRescue';
import { WORLD_W, GROUND, PL, PR, WS, ALARM_X, RACK_X, PHONE_X, GUARD_X, SAFE_X } from './world';

export type ItemType = 'pole' | 'buoy' | 'pullbuoy' | 'kickboard';
export interface Item {
  type: ItemType;
  x: number;
  label: string;
  real: boolean;
  pickable: boolean;
  taken: boolean;
  shake: number;
}
export interface Interact {
  x: number;
  range: number;
  label: string;
  enabled: () => boolean;
  use: () => void;
}
export interface Solid { x: number; y: number; w: number; h: number }
export type SwimmerState = 'panic' | 'hold' | 'wall' | 'hidden';

export abstract class DeckScene extends Scene {
  p = { x: 90, y: GROUND, vx: 0, vy: 0, face: 1 as 1 | -1, ground: true, crouch: false, moving: false, t: 0 };
  carry: ItemType | null = null;
  items: Item[] = [];
  solids: Solid[] = [{ x: 150, y: GROUND - 30, w: 92, h: 30 }];
  inter: Interact[] = [];
  barrier = true;
  canCrouch = false;
  lockPlayer = false;
  cam = 0;
  alarmOn = false;
  guardMode: 'idle' | 'alert' = 'idle';
  swimmer: { x: number; state: SwimmerState } = { x: 1000, state: 'panic' };
  rescue: LifeguardRescue | null = null;
  showSafe = false;
  target: { x: number; label: string } | null = null;
  swimX = 1000;
  speech: { x: number; text: string; name: string; until: number } | null = null;
  near: Interact | null = null;
  hand = { x: 0, y: 0 };

  constructor(g: Game) {
    super(g);
    // decorative rescue equipment (levels with pickups replace this list)
    this.items = [this.mkItem('pole', 395, 'Rescue pole', true, false), this.mkItem('buoy', 450, 'Lifebuoy', true, false)];
  }

  /* ---- helpers for subclasses ---- */
  protected mkItem(type: ItemType, x: number, label: string, real: boolean, pickable = true): Item {
    return { type, x, label, real, pickable, taken: false, shake: 0 };
  }
  protected setAlarm(on: boolean) {
    this.alarmOn = on;
    this.g.setAlarm(on);
  }
  protected startRescue() {
    this.rescue = new LifeguardRescue(this.g, this.fx, GUARD_X, RACK_X, this.swimX);
  }
  protected sayAt(x: number, name: string, text: string, secs = 4) {
    this.speech = { x, text, name, until: this.t + secs };
  }
  protected tick(_dt: number, _s: InputState): void {}
  protected drawBack(_ctx: CanvasRenderingContext2D): void {}
  protected drawFront(_ctx: CanvasRenderingContext2D): void {}
  protected drawScreen(_ctx: CanvasRenderingContext2D): void {}
  protected overridePose(): Pose | null { return null; }
  protected onEnterWater(): void {}
  protected camFocus(): number {
    if (this.rescue && this.rescue.phase > 0 && !this.rescue.done) return this.rescue.focusX;
    return this.p.x + this.p.face * 70;
  }
  protected onPickWrong(it: Item) {
    it.shake = 0.5;
    this.g.sfx('wrong');
    this.say(`That's ${it.label.toLowerCase()} — swim training gear, NOT rescue equipment. Look for the right tool!`);
    this.g.toast('✖ NOT RESCUE EQUIPMENT');
  }
  protected onPicked(_it: Item) {}

  /* ---- update ---- */
  update(dt: number, s: InputState) {
    this.fx.update(dt);
    this.updatePlayer(dt, s);
    this.rescue?.update(dt);
    if (this.rescue && this.rescue.phase >= 8 && this.p.x > PL - 125 && !this.hidePlayer) this.p.x = Math.max(PL - 125, this.p.x - 90 * dt);
    this.tick(dt, s);
    if (this.swimmer.state === 'panic' && !this.rescue && Math.random() < dt * 5) {
      this.fx.burst(this.swimmer.x + (Math.random() - 0.5) * 30, WS, 3);
      if (Math.random() < 0.3) this.fx.bubble(this.swimmer.x, WS + 20);
    }
    const target = clamp(this.camFocus() - 440, 0, WORLD_W - W);
    this.cam += (target - this.cam) * Math.min(1, dt * 4);
  }

  private currentInteracts(): Interact[] {
    const list = this.inter.slice();
    for (const it of this.items) {
      if (it.taken || !it.pickable) continue;
      list.push({
        x: it.x,
        range: 24,
        label: `Pick up: ${it.label}`,
        enabled: () => !this.carry,
        use: () => {
          if (it.real) {
            it.taken = true;
            this.carry = it.type;
            this.g.sfx('pickup');
            this.fx.spark(it.x, GROUND - 100, 10);
            this.onPicked(it);
          } else this.onPickWrong(it);
        },
      });
    }
    return list;
  }

  private updatePlayer(dt: number, s: InputState) {
    const p = this.p;
    p.t += dt;
    const canAct = !this.lockPlayer;
    p.crouch = canAct && this.canCrouch && p.ground && s.ay > 0.5;
    let tx = 0;
    if (canAct && !p.crouch) {
      tx = s.ax * (this.carry ? 170 : 210);
      if (Math.abs(s.ax) > 0.15) p.face = s.ax > 0 ? 1 : -1;
    }
    p.vx = tx;
    p.moving = Math.abs(tx) > 5 && p.ground;

    // nearest interactable
    this.near = null;
    if (canAct && p.ground) {
      let best = 1e9;
      for (const e of this.currentInteracts()) {
        const d = Math.abs(e.x - p.x);
        if (d <= e.range && e.enabled() && d < best) {
          best = d;
          this.near = e;
        }
      }
    }
    if (canAct) {
      if (s.interactPressed && this.near) this.near.use();
      else if (s.jumpPressed) {
        if (this.near) this.near.use();
        else if (p.ground && !p.crouch) {
          p.vy = -540;
          p.ground = false;
          this.g.sfx('jump');
        }
      }
    }

    // horizontal move + solid collision
    let nx = p.x + p.vx * dt;
    for (const r of this.solids) {
      if (p.y > r.y + 6 && p.y - 90 < r.y + r.h) {
        if (nx + 11 > r.x && nx - 11 < r.x + r.w) nx = p.vx > 0 ? r.x - 11 : r.x + r.w + 11;
      }
    }
    nx = clamp(nx, 24, this.barrier ? PL - 52 : WORLD_W - 30);
    // vertical
    p.vy += 1500 * dt;
    let ny = p.y + p.vy * dt;
    p.ground = false;
    let floor = this.barrier || nx < PL ? GROUND : Infinity;
    for (const r of this.solids) {
      if (nx + 10 > r.x && nx - 10 < r.x + r.w && p.y <= r.y + 1 && ny >= r.y) floor = Math.min(floor, r.y);
    }
    if (ny >= floor) {
      ny = floor;
      p.vy = 0;
      p.ground = true;
    }
    p.x = nx;
    p.y = ny;
    if (!this.barrier && p.y > WS + 4) this.onEnterWater();
    for (const it of this.items) it.shake = Math.max(0, it.shake - dt);
  }

  /* ---- drawing ---- */
  protected playerPose(): Pose {
    const p = this.p;
    const o = this.overridePose();
    if (o) return o;
    if (!p.ground) return poseJump(p.face, p.vy < 0);
    if (p.crouch) return poseCrouch(p.face, 0.3);
    if (this.carry === 'pole' || this.carry === 'buoy') return poseCarry(p.t, p.face, p.moving);
    if (p.moving) return poseWalk(p.t, p.face);
    return poseIdle(p.t, p.face);
  }

  poleHand() {
    const p = this.p;
    return { x: p.x + p.face * (p.crouch ? 41 : 31), y: p.y - (p.crouch ? 44 : 60) };
  }

  protected poleExt = 0;

  draw(ctx: CanvasRenderingContext2D) {
    const t = this.t;
    drawSky(ctx, this.cam, t, GROUND);
    ctx.save();
    ctx.translate(-Math.round(this.cam), 0);
    drawBunting(ctx, PL + 10, PR - 10, GROUND - 200, t);
    this.drawDeckPool(ctx);
    this.drawBack(ctx);
    // props
    drawBench(ctx, 150, 92, GROUND);
    txt(ctx, 'SPACE = JUMP', 196, GROUND - 74, 12, '#fff', 'center');
    drawAlarmStation(ctx, ALARM_X, GROUND, this.alarmOn, t);
    drawRackBoard(ctx, RACK_X, GROUND);
    for (const it of this.items) this.drawItem(ctx, it);
    drawPhone(ctx, PHONE_X, GROUND, this.near?.label.includes('112') ?? false, t);
    drawTower(ctx, GUARD_X, GROUND);
    if (this.showSafe) drawSafeSpot(ctx, SAFE_X, GROUND, t, this.p.x > SAFE_X - 38 && this.p.x < SAFE_X + 38);
    // swimmer + lifeguard
    if (this.rescue && this.rescue.phase >= 0 && this.rescue.t > 0) this.rescue.draw(ctx);
    else {
      this.drawSwimmer(ctx);
      this.drawGuardNPC(ctx);
    }
    if (this.barrier && !(this.rescue && this.rescue.phase >= 8)) drawBarrier(ctx, PL - 28, GROUND);
    this.drawPlayer(ctx);
    waterFront(ctx, PL, PR, WS, H, t);
    this.fx.draw(ctx);
    this.drawFront(ctx);
    if (this.near) prompt(ctx, this.near.label, this.p.x, this.p.y - 126, t);
    if (this.speech && this.speech.until > t) bubble(ctx, this.speech.text, this.speech.x, GROUND - 130, { name: this.speech.name, maxW: 260 });
    if (this.target && !this.near) this.drawTargetArrow(ctx);
    ctx.restore();
    this.drawScreen(ctx);
    if (this.rescue && !this.rescue.done && this.rescue.t > 0) caption(ctx, this.rescue.caption);
    else if (this.rescue && this.rescue.done) caption(ctx, this.rescue.caption);
    this.drawOffscreenArrow(ctx);
  }

  private drawTargetArrow(ctx: CanvasRenderingContext2D) {
    const tg = this.target!;
    const y = GROUND - 205 + Math.sin(this.t * 4) * 6;
    ctx.beginPath();
    ctx.moveTo(tg.x - 14, y);
    ctx.lineTo(tg.x + 14, y);
    ctx.lineTo(tg.x, y + 20);
    ctx.closePath();
    ctx.fillStyle = C.yel;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = C.navy;
    ctx.stroke();
    txt(ctx, tg.label, tg.x, y - 14, 14, '#fff', 'center');
  }

  private drawOffscreenArrow(ctx: CanvasRenderingContext2D) {
    if (!this.target) return;
    const sx = this.target.x - this.cam;
    if (sx > 40 && sx < W - 40) return;
    const right = sx >= W - 40;
    const x = right ? W - 34 : 34;
    const y = 300;
    ctx.beginPath();
    ctx.moveTo(x + (right ? 18 : -18), y);
    ctx.lineTo(x + (right ? -12 : 12), y - 20);
    ctx.lineTo(x + (right ? -12 : 12), y + 20);
    ctx.closePath();
    ctx.fillStyle = C.yel;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = C.navy;
    ctx.stroke();
    txt(ctx, this.target.label, right ? W - 60 : 60, y + 36, 12, '#fff', right ? 'right' : 'left');
  }

  protected drawDeckPool(ctx: CanvasRenderingContext2D) {
    const t = this.t;
    // pool basin
    tileGrid(ctx, PL, GROUND + 8, PR - PL, H - GROUND - 8, 36);
    rrect(ctx, PL, GROUND - 10, PR - PL, 18, 0, '#fff0bf', 3);
    txt(ctx, 'SHALLOW  1.2 m', PL + 90, GROUND + 40, 13, '#4aa3df', 'center', null);
    txt(ctx, 'DEEP  2.0 m', PR - 110, GROUND + 40, 13, '#4aa3df', 'center', null);
    // decks
    for (const [x0, x1] of [[-80, PL], [PR, WORLD_W + 80]]) {
      tileGrid(ctx, x0, GROUND + 18, x1 - x0, H - GROUND - 18, 36, '#8fd0f3', '#69b8e6');
      rrect(ctx, x0, GROUND, x1 - x0, 20, 0, C.deck, 3.5);
      ctx.strokeStyle = C.deckDark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = Math.ceil(x0 / 60) * 60; x < x1; x += 60) {
        ctx.moveTo(x, GROUND + 2);
        ctx.lineTo(x, GROUND + 18);
      }
      ctx.stroke();
    }
    // pool lip highlights
    line(ctx, PL, GROUND, PL, H, C.navy, 3, false);
    void t;
  }

  protected drawItem(ctx: CanvasRenderingContext2D, it: Item) {
    if (it.taken) return;
    const sh = it.shake > 0 ? Math.sin(it.shake * 60) * 3 : 0;
    const x = it.x + sh;
    if (it.pickable) {
      const a = 0.35 + 0.25 * Math.sin(this.t * 4 + it.x);
      ctx.beginPath();
      ctx.arc(x, GROUND - 90, 40, 0, TAU);
      ctx.fillStyle = `rgba(255,210,63,${a * 0.5})`;
      ctx.fill();
    }
    switch (it.type) {
      case 'pole': drawPole(ctx, x, GROUND - 4, x + 12, GROUND - 160); break;
      case 'buoy': drawLifebuoy(ctx, x, GROUND - 100, 26); break;
      case 'pullbuoy': drawPullBuoy(ctx, x, GROUND - 66, 1); break;
      case 'kickboard': drawKickboard(ctx, x, GROUND - 66, 1); break;
    }
  }

  protected drawSwimmer(ctx: CanvasRenderingContext2D) {
    const sw = this.swimmer;
    if (sw.state === 'hidden') return;
    const t = this.t;
    if (sw.state === 'panic') {
      drawFigure(ctx, posePanic(t, -1), LOOK_SWIMMER, sw.x, WS + 30 + Math.sin(t * 3) * 3, { anchor: 'hip' });
      // HELP bubble
      if (Math.sin(t * 2) > -0.3) bubble(ctx, 'HELP!', sw.x, WS - 100, { size: 16, bg: '#fff3f3', fg: C.red, maxW: 120 });
    } else if (sw.state === 'hold') {
      const p = poseTread(t, -1, 0.15);
      p.armF = { a: 1.5, b: 0.1 };
      p.armB = { a: 1.3, b: 0.1 };
      drawFigure(ctx, p, LOOK_SWIMMER, sw.x, WS + 30, { anchor: 'hip' });
    } else if (sw.state === 'wall') {
      drawFigure(ctx, poseHang(-1, t), LOOK_SWIMMER, sw.x, WS + 30, { anchor: 'hip' });
    }
  }

  protected drawGuardNPC(ctx: CanvasRenderingContext2D) {
    const t = this.t;
    const pose = this.guardMode === 'alert' ? poseIdle(t * 3, 1) : poseIdle(t, 1);
    if (this.guardMode === 'alert') {
      pose.armF = { a: 1.55, b: 0 };
      pose.mouth = 'open';
    }
    drawFigure(ctx, pose, LOOK_GUARD, GUARD_X, GROUND, { anchor: 'feet' });
  }

  hidePlayer = false;

  protected drawPlayer(ctx: CanvasRenderingContext2D) {
    if (this.hidePlayer) return;
    const p = this.p;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2, 20, 5, 0, 0, TAU);
    ctx.fillStyle = 'rgba(11,37,69,.22)';
    ctx.fill();
    const pose = this.playerPose();
    const j: Joints = drawFigure(ctx, pose, this.g.look, p.x, p.y);
    this.hand = { x: j.handF.x, y: j.handF.y };
    if (this.carry === 'pole') {
      const h = this.poleHand();
      const f = p.face;
      drawPole(ctx, h.x - f * 60, h.y - 6, h.x + f * (40 + this.poleExt * 190), h.y + this.poleExt * 100);
    } else if (this.carry === 'buoy') {
      drawLifebuoy(ctx, j.handF.x + p.face * 4, j.handF.y + 12, 17, 0.4);
    }
  }

  /* convenient scene-state helpers */
  protected get inSafe() {
    return Math.abs(this.p.x - SAFE_X) < 36;
  }
  protected resetPlayer(x: number) {
    Object.assign(this.p, { x, y: GROUND, vx: 0, vy: 0, ground: true, crouch: false, face: 1 });
  }
}

export { PHONE_X, ALARM_X, GUARD_X, SAFE_X, RACK_X, GROUND, PL, WS };
