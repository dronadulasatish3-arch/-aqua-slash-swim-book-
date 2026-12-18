import { DeckScene } from './deck';
import type { StepDef } from './scene';
import type { InputState } from './types';
import {
  drawFigure, poseCrouch, poseThrowRelease, poseThrowWind, posePoint, poseWalk, poseIdle, poseTread, posePanic,
  poseCarry, type Pose,
} from './figure';
import { LOOK_MEDIC, LOOK_SWIMMER } from './data';
import {
  W, H, C, TAU, clamp, lerp, ease, rrect, txt, wrap, rope, drawLifebuoy, drawAmbulance, bubble, line,
} from './art';
import { ALARM_X, GUARD_X, PHONE_X, SAFE_X, GROUND, PL, WS, RACK_X } from './world';

/* =====================================================================
   RESCUE 1 — CALL FOR HELP
   ===================================================================== */
const CALL_LINES: { who: string; text: string; chip?: number }[] = [
  { who: '112 Operator', text: '112, what is your emergency?' },
  { who: 'You', text: 'A swimmer is in trouble in the water at the Aqua Slash pool!', chip: 0 },
  { who: '112 Operator', text: 'Where exactly are you? How many people need help?' },
  { who: 'You', text: 'Aqua Slash Swim Center, main pool. One swimmer. A lifeguard is here.', chip: 1 },
  { who: '112 Operator', text: 'Help is on the way. Stay on the deck and keep away from the water.', chip: 2 },
];
const CHIPS = ['WHAT happened', 'WHERE you are', 'WHO needs help', 'STAY on deck, keep line open'];

export class Rescue1 extends DeckScene {
  mission = 'CALL FOR HELP';
  steps: StepDef[] = [
    { objective: 'Run to the emergency ALARM and sound it', tip: 'Raise the alarm first — it brings trained help fast. Do not jump in the pool.' },
    { objective: 'Alert the LIFEGUARD at the tower', tip: 'Shout and point to the swimmer so the lifeguard knows exactly where to look.' },
    { objective: 'Use the emergency PHONE to call 112', tip: 'Stay calm. Say what happened, where you are, and who needs help.' },
    { objective: 'Stand at the SAFE POSITION, hold E to point out the swimmer', tip: 'Stay on dry ground. Point so the responders can find the swimmer quickly.' },
  ];
  phone: { stage: 'dial' | 'talk'; digits: string; line: number; openedAt: number; errT: number } | null = null;
  alarmSound = 0;
  ambT = -1;
  point = 0;
  pointing = false;
  private speakT = 0;

  constructor(g: ConstructorParameters<typeof DeckScene>[0]) {
    super(g);
    this.inter = [
      {
        x: ALARM_X, range: 55, label: 'Sound the alarm', enabled: () => this.step === 0,
        use: () => {
          this.setAlarm(true);
          this.alarmSound = 5;
          this.fx.spark(ALARM_X, GROUND - 100, 12);
          this.advance();
        },
      },
      {
        x: GUARD_X, range: 60, label: 'Alert the lifeguard', enabled: () => this.step === 1,
        use: () => {
          this.guardMode = 'alert';
          this.g.sfx('whistle');
          this.sayAt(GUARD_X, 'Lifeguard', "I see the swimmer! I'll keep watching. Please call 112!", 4.5);
          this.advance();
        },
      },
      {
        x: PHONE_X, range: 45, label: 'Call 112', enabled: () => this.step === 2 && !this.phone,
        use: () => {
          this.phone = { stage: 'dial', digits: '', line: 0, openedAt: this.t, errT: 0 };
          this.lockPlayer = true;
        },
      },
      { x: SAFE_X, range: 38, label: 'Hold E: point to swimmer', enabled: () => this.step === 3, use: () => {} },
    ];
  }

  protected setup(step: number, restore: boolean) {
    this.swimmer = { x: this.swimX, state: 'panic' };
    this.guardMode = step >= 2 ? 'alert' : 'idle';
    this.alarmOn = step >= 1;
    this.showSafe = step === 3;
    this.phone = null;
    this.lockPlayer = false;
    this.point = 0;
    if (restore) {
      this.rescue = null;
      this.ambT = -1;
      this.g.setAlarm(false);
      if (step >= 3) this.beginResponse();
      this.resetPlayer([ALARM_X, GUARD_X, PHONE_X - 60, SAFE_X][step] - (step === 0 ? 60 : 0));
    }
    this.target = [
      { x: ALARM_X, label: 'ALARM' },
      { x: GUARD_X, label: 'LIFEGUARD' },
      { x: PHONE_X, label: '112 PHONE' },
      { x: SAFE_X, label: 'SAFE SPOT' },
    ][step];
  }

  private beginResponse() {
    this.startRescue();
    this.ambT = 0;
  }

  protected overridePose(): Pose | null {
    if (this.pointing) return posePoint(1, this.t);
    return null;
  }

  protected tick(dt: number, s: InputState) {
    if (this.alarmSound > 0) {
      this.alarmSound -= dt;
      if (this.alarmSound <= 0) this.g.setAlarm(false);
    }
    // phone interaction
    const ph = this.phone;
    if (ph) {
      if (ph.errT > 0) ph.errT = Math.max(0, ph.errT - dt);
      if (this.t - ph.openedAt > 0.25 && (s.interactPressed || s.jumpPressed)) {
        if (ph.stage === 'dial') {
          this.dialDigit('112'[ph.digits.length]);
        } else {
          this.advanceCallLine();
        }
      }
    }
    // step 3 pointing
    this.pointing = false;
    if (this.step === 3 && this.inSafe && (s.interactHeld || s.jumpHeld)) {
      this.pointing = true;
      this.p.face = 1;
      this.point += dt;
      this.speakT -= dt;
      if (this.speakT <= 0) {
        this.speakT = 3.5;
        this.sayAt(this.p.x, 'You', 'Over there! The swimmer is over there!', 2.8);
      }
    }
    if (this.step === 3 && this.rescue?.done) {
      if (this.point >= 2) this.advance();
      else if (!this.tipOverride) this.say('The rescue is finished — but remember: go to the SAFE POSITION and point out the swimmer (hold E).');
    }
    if (this.ambT >= 0) this.ambT += dt;
  }

  protected drawBack(ctx: CanvasRenderingContext2D) {
    if (this.ambT < 0) return;
    const at = this.ambT;
    const ax = lerp(-300, 200, ease(clamp(at / 3.5, 0, 1)));
    drawAmbulance(ctx, ax, GROUND - 40, this.t, true, 0.8);
    if (at > 4) {
      const mx = Math.min(560, 240 + (at - 4) * 130);
      const moving = mx < 560;
      for (const [i, off] of [0, -34].entries()) {
        const pose = moving ? poseWalk(this.t + i, 1, 1.1) : poseIdle(this.t + i, 1);
        drawFigure(ctx, pose, LOOK_MEDIC, mx + off, GROUND - 6);
      }
    }
  }

  protected drawScreen(ctx: CanvasRenderingContext2D) {
    const ph = this.phone;
    if (!ph) return;
    ctx.fillStyle = 'rgba(11,37,69,.78)';
    ctx.fillRect(0, 0, W, H);
    const px = 120, py = 110;
    rrect(ctx, px, py, 300, 340, 30, '#263238', 5);
    rrect(ctx, px + 18, py + 20, 264, 100, 14, '#b2ebf2', 3);
    const shown = (ph.digits + '___').slice(0, 3).split('').join(' ');
    if (ph.stage === 'dial') {
      txt(ctx, shown, px + 150, py + 70, 44, C.navy, 'center', null);
    } else {
      txt(ctx, '112 — CONNECTED', px + 150, py + 55, 22, '#00695c', 'center', null);
      txt(ctx, '● ● ●', px + 150, py + 92, 22, '#00897b', 'center', null);
    }
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
    keys.forEach((k, i) => {
      const kx = px + 40 + (i % 3) * 80, ky = py + 145 + Math.floor(i / 3) * 46;
      const hot = ph.stage === 'dial' && k === '112'[ph.digits.length];
      rrect(ctx, kx, ky, 62, 36, 10, hot ? C.yel : '#eceff1', 3);
      txt(ctx, k, kx + 31, ky + 18, 20, C.navy, 'center', null);
    });
    // dialogue
    const dx = 460, dy = 110;
    rrect(ctx, dx, dy, 380, 340, 22, '#fff', 5);
    rrect(ctx, dx, dy, 380, 44, 22, C.red, 5);
    txt(ctx, 'EMERGENCY CALL SIMULATION', dx + 190, dy + 22, 17, '#fff', 'center');
    if (ph.stage === 'dial') {
      const msg = ph.errT > 0
        ? 'Not 112! Try dialing 1 → 1 → 2 on the keypad or keyboard.'
        : 'Type 1-1-2 on your keyboard or tap the keypad numbers!';
      ctx.font = '700 17px "Trebuchet MS", system-ui, sans-serif';
      wrap(ctx, msg, 330).forEach((l, i) =>
        txt(ctx, l, dx + 190, dy + 90 + i * 24, 17, ph.errT > 0 ? C.red : C.navy, 'center', null),
      );
      txt(ctx, '1 → 1 → 2', dx + 190, dy + 220, 36, C.red, 'center', null);
    } else {
      const done = CALL_LINES.slice(0, ph.line + 1).reduce((m, l) => (l.chip !== undefined ? Math.max(m, l.chip + 1) : m), 0);
      CHIPS.forEach((c, i) => {
        const on = i < done || (i === 3 && ph.line >= 4);
        rrect(ctx, dx + 18, dy + 60 + i * 32, 344, 26, 13, on ? '#c8f7d4' : '#eceff1', 2.5);
        txt(ctx, (on ? '✔ ' : '○ ') + c, dx + 32, dy + 73 + i * 32, 14, C.navy, 'left', null);
      });
      const ln = CALL_LINES[Math.min(ph.line, CALL_LINES.length - 1)];
      ctx.font = '700 16px "Trebuchet MS", system-ui, sans-serif';
      txt(ctx, ln.who.toUpperCase(), dx + 20, dy + 212, 14, ln.who === 'You' ? C.blue : C.red, 'left', null);
      wrap(ctx, ln.text, 340).forEach((l, i) => txt(ctx, l, dx + 20, dy + 240 + i * 22, 16, C.navy, 'left', null));
      txt(ctx, 'Tap here or press USE / E ▶', dx + 190, dy + 318, 14, '#78909c', 'center', null);
    }
  }

  private dialDigit(d: string) {
    const ph = this.phone;
    if (!ph || ph.stage !== 'dial') return;
    if (d === 'Backspace') {
      ph.digits = ph.digits.slice(0, -1);
      this.g.sfx('click');
      return;
    }
    if (!/^[0-9*#]$/.test(d) || ph.digits.length >= 3) return;
    ph.digits += d;
    this.g.sfx('beep');
    if (ph.digits.length === 3) {
      if (ph.digits === '112') {
        ph.stage = 'talk';
        ph.openedAt = this.t;
        this.g.sfx('ding');
      } else {
        ph.errT = 1.6;
        ph.digits = '';
        this.g.sfx('wrong');
      }
    }
  }

  private advanceCallLine() {
    const ph = this.phone;
    if (!ph || ph.stage !== 'talk') return;
    ph.line++;
    this.g.sfx('click');
    if (ph.line >= CALL_LINES.length) {
      this.phone = null;
      this.lockPlayer = false;
      this.beginResponse();
      this.advance();
    }
  }

  onKey(key: string) {
    const ph = this.phone;
    if (!ph) return;
    if (ph.stage === 'dial') {
      this.dialDigit(key);
    } else if (key === 'Enter') {
      this.advanceCallLine();
    }
  }

  onTap(x: number, y: number) {
    const ph = this.phone;
    if (!ph) return;
    if (ph.stage === 'dial') {
      const px = 120, py = 110;
      const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
      for (let i = 0; i < keys.length; i++) {
        const kx = px + 40 + (i % 3) * 80;
        const ky = py + 145 + Math.floor(i / 3) * 46;
        if (x >= kx && x <= kx + 62 && y >= ky && y <= ky + 36) {
          this.dialDigit(keys[i]);
          return;
        }
      }
    } else {
      this.advanceCallLine();
    }
  }
}

/* =====================================================================
   RESCUE 2 — REACH
   ===================================================================== */
export class Rescue2 extends DeckScene {
  mission = 'REACH';
  steps: StepDef[] = [
    { objective: 'Find the RESCUE POLE on the equipment rack and pick it up', tip: 'Stay on dry ground. Choose a suitable reaching aid — check each label.' },
    { objective: 'Carry the pole to the SAFE POSITION (yellow marker)', tip: 'Keep your distance from the edge. Never go in the water.' },
    { objective: 'Crouch (S / ↓) and HOLD E to extend the pole to the swimmer', tip: 'Get low, lean back and keep your balance before you reach.' },
    { objective: 'Stay low and HOLD E to pull the swimmer to the wall', tip: 'Pull slowly and steadily. Keep your body low and your feet planted.' },
  ];
  ext = 0;
  pull = 0;
  finalT = 0;
  holding = false;
  wobble = false;
  crouchLock = false;

  protected setup(step: number, restore: boolean) {
    this.swimX = 880;
    this.canCrouch = step >= 1;
    this.showSafe = step >= 1;
    this.crouchLock = false;
    this.items = [
      this.mkItem('pole', 395, 'Rescue pole', true),
      this.mkItem('pullbuoy', 440, 'Pull buoy (swim training)', false),
      this.mkItem('kickboard', 490, 'Kickboard (swim training)', false),
    ];
    if (step >= 1) {
      this.items[0].taken = true;
      this.carry = 'pole';
    } else this.carry = null;
    this.ext = 0;
    this.pull = 0;
    this.finalT = 0;
    this.poleExt = 0;
    this.swimmer = { x: 880, state: 'panic' };
    this.target = step === 0 ? { x: 395, label: 'RESCUE POLE' } : step === 1 ? { x: SAFE_X, label: 'SAFE SPOT' } : null;
    if (restore) this.resetPlayer(step === 0 ? 300 : SAFE_X);
    if (step === 1 || step === 2) this.lockPlayer = false;
  }

  protected onPicked() {
    this.advance();
  }

  protected overridePose(): Pose | null {
    const p = this.p;
    const low = p.crouch || this.crouchLock;
    if (this.step === 3 && this.holding && low) return poseCrouch(1, -0.18);
    if (this.step >= 2 && low) return poseCrouch(1, 0.3);
    if (this.step >= 2 && this.wobble) {
      const q = poseCarry(this.t, 1, false);
      q.bend = Math.sin(this.t * 14) * 0.18;
      return q;
    }
    return null;
  }

  protected tick(dt: number, s: InputState) {
    const p = this.p;
    this.holding = s.interactHeld || s.jumpHeld;
    this.wobble = false;
    if (!this.inSafe || s.upPressed || s.ay < -0.4) this.crouchLock = false;
    else if (this.step >= 2 && (s.downPressed || s.ay > 0.5)) this.crouchLock = true;
    const low = p.crouch || this.crouchLock;

    if (this.step === 1 && this.inSafe) this.advance();
    if (this.step >= 2 && this.step < 4 && this.inSafe) p.face = 1;
    if (this.step === 2) {
      if (!this.inSafe) {
        if (!this.tipOverride) this.say('Go back to the SAFE POSITION before reaching.');
      } else if (this.holding && low) {
        this.ext = clamp(this.ext + dt * 0.45, 0, 1);
      } else if (this.holding && !low) {
        this.wobble = true;
        this.ext = clamp(this.ext - dt * 0.4, 0, 1);
        if (this.tipOverride !== 'Wobbly! Tap ▼ DOWN first to get low, then hold USE / ACTION.') {
          this.say('Wobbly! Tap ▼ DOWN first to get low, then hold USE / ACTION.');
        }
      } else this.ext = clamp(this.ext - dt * 0.35, 0, 1);
      this.poleExt = this.ext;
      const h = this.poleHand();
      const tipX = h.x + (40 + this.ext * 215);
      if (this.ext > 0.05 && tipX >= this.swimmer.x - 14) {
        this.swimmer.state = 'hold';
        this.g.sfx('ding');
        this.fx.spark(this.swimmer.x, WS - 10, 10);
        this.advance();
      }
    } else if (this.step === 3) {
      const h = this.poleHand();
      if (this.pull < 1) {
        if (this.holding && low) this.pull = clamp(this.pull + dt / 3.2, 0, 1);
        else if (this.holding && !low) this.say('Tap ▼ DOWN to stay low while you pull — it keeps you stable.');
        this.swimmer.x = lerp(880, PL + 24, ease(this.pull));
        this.poleExt = clamp((this.swimmer.x - 4 - h.x - 40) / 215, 0, 1);
        if (this.pull >= 1) {
          this.swimmer.state = 'wall';
          this.g.sfx('ding');
        }
      } else {
        this.finalT += dt;
        this.poleExt = clamp((this.swimmer.x - 4 - h.x - 40) / 215, 0, 1);
        if (this.finalT > 0.8 && this.finalT < 0.9) this.sayAt(GUARD_X, 'Lifeguard', 'Well done! The swimmer is safe at the wall. I will help them out.', 4);
        if (this.finalT > 3.4) this.advance();
      }
    }
  }

  protected drawFront(ctx: CanvasRenderingContext2D) {
    if (this.step === 2 || (this.step === 3 && this.pull < 1)) {
      const p = this.p;
      const val = this.step === 2 ? this.ext : this.pull;
      rrect(ctx, p.x - 40, p.y - 140, 80, 12, 6, '#fff', 2.5);
      rrect(ctx, p.x - 38, p.y - 138, 76 * val, 8, 4, this.step === 2 ? C.yel : C.green, 0);
      txt(ctx, this.step === 2 ? 'REACH' : 'PULL', p.x, p.y - 154, 12, '#fff', 'center');
    }
  }
}

/* =====================================================================
   RESCUE 3 — THROW
   ===================================================================== */
interface Flight { x: number; y: number; vx: number; vy: number; landed: boolean; t: number; back: boolean; hit: boolean; fromX: number }

export class Rescue3 extends DeckScene {
  mission = 'THROW';
  steps: StepDef[] = [
    { objective: 'Find the orange LIFEBUOY with rope and pick it up', tip: 'A pull buoy is swim-training gear. A lifebuoy with a rope is rescue equipment.' },
    { objective: 'Carry the lifebuoy to the SAFE POSITION', tip: 'Stay behind the edge. The swimmer is too far to reach with a pole.' },
    { objective: 'AIM with W / S, HOLD E to charge, RELEASE to throw', tip: 'Aim for the target ring. Keep hold of the rope end and throw beyond or next to the swimmer.' },
    { objective: 'HOLD E to pull the swimmer to the wall', tip: 'Pull the rope steadily and stay low on dry ground.' },
  ];
  angle = 42;
  charge = 0;
  charging = false;
  lastPower = 0.6;
  flight: Flight | null = null;
  attempts = 0;
  pull = 0;
  finalT = 0;
  throwAnim = 0;
  retrieveT = 0;

  protected setup(step: number, restore: boolean) {
    this.swimX = 1050;
    this.showSafe = step === 1;
    this.items = [
      this.mkItem('buoy', 395, 'Lifebuoy with rope', true),
      this.mkItem('pullbuoy', 440, 'Pull buoy (swim training)', false),
      this.mkItem('kickboard', 490, 'Kickboard (swim training)', false),
    ];
    if (step >= 1) this.items[0].taken = true;
    this.carry = step === 0 || step === 3 ? null : step === 1 || step === 2 ? 'buoy' : null;
    this.charge = 0;
    this.charging = false;
    this.pull = 0;
    this.finalT = 0;
    this.buoyX = 0;
    this.holdingNow = false;
    if (step === 3 && !restore && this.flight) {
      // keep the buoy and rope from the successful throw
      this.buoyX = this.flight.x;
    } else if (step === 3) {
      this.flight = { x: 1050, y: WS, vx: 0, vy: 0, landed: true, t: 0, back: false, hit: true, fromX: 0 };
      this.buoyX = 1050;
      this.swimmer = { x: 1050, state: 'hold' };
    } else {
      this.flight = null;
      this.swimmer = { x: 1050, state: 'panic' };
    }
    this.lockPlayer = step >= 2;
    this.target = step === 0 ? { x: 395, label: 'LIFEBUOY' } : step === 1 ? { x: SAFE_X, label: 'SAFE SPOT' } : null;
    if (restore) {
      this.resetPlayer(step === 0 ? 300 : SAFE_X);
      this.p.face = 1;
    }
    if (step >= 2) {
      this.p.x = SAFE_X;
      this.p.face = 1;
    }
  }
  private holdingNow = false;

  protected onPicked() {
    this.advance();
  }

  private launchPos() {
    return { x: this.p.x + 24, y: this.p.y - 84 };
  }

  private simulate(power: number, ang: number) {
    const s0 = this.launchPos();
    const v = 240 + power * 440;
    const a = (ang * Math.PI) / 180;
    let x = s0.x, y = s0.y, vx = v * Math.cos(a), vy = -v * Math.sin(a);
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i < 160; i++) {
      pts.push({ x, y });
      x += vx * 0.02;
      y += vy * 0.02;
      vy += 900 * 0.02;
      if (y >= WS) break;
    }
    return { pts, landX: x };
  }

  protected overridePose(): Pose | null {
    if (this.step === 2 && !this.flight) {
      if (this.throwAnim > 0) return poseThrowRelease(1, 1 - this.throwAnim / 0.35);
      return poseThrowWind(1, this.charging ? this.charge : 0);
    }
    if (this.step === 2 && this.flight) {
      return this.throwAnim > 0 ? poseThrowRelease(1, 1 - this.throwAnim / 0.35) : poseIdle(this.t, 1);
    }
    if (this.step === 3 && this.pull < 1 && this.holdingNow) return poseCrouch(1, -0.12);
    if (this.step === 3) return poseIdle(this.t, 1);
    return null;
  }

  protected tick(dt: number, s: InputState) {
    const held = s.interactHeld || s.jumpHeld;
    this.holdingNow = held;
    this.throwAnim = Math.max(0, this.throwAnim - dt);
    if (this.step === 1 && this.inSafe) {
      this.p.x = SAFE_X;
      this.p.face = 1;
      this.advance();
    }
    if (this.step === 2) {
      this.p.face = 1;
      if (!this.flight) {
        this.angle = clamp(this.angle - s.ay * 38 * dt, 15, 70);
        if (held) {
          this.charging = true;
          this.charge = clamp(this.charge + dt * 0.75, 0, 1);
        } else if (this.charging) {
          this.charging = false;
          if (this.charge > 0.06) this.throwBuoy();
          else this.charge = 0;
        }
      } else this.updateFlight(dt);
    } else if (this.step === 3) {
      this.pull3(dt, held);
    }
  }

  private throwBuoy() {
    const o = this.launchPos();
    const v = 240 + this.charge * 440;
    const a = (this.angle * Math.PI) / 180;
    this.flight = { x: o.x, y: o.y, vx: v * Math.cos(a), vy: -v * Math.sin(a), landed: false, t: 0, back: false, hit: false, fromX: 0 };
    this.lastPower = this.charge;
    this.charge = 0;
    this.carry = null;
    this.attempts++;
    this.throwAnim = 0.35;
    this.g.sfx('throw');
  }

  private updateFlight(dt: number) {
    const f = this.flight!;
    f.t += dt;
    if (!f.landed) {
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy += 900 * dt;
      if (f.y >= WS) {
        f.y = WS;
        f.landed = true;
        f.t = 0;
        this.fx.burst(f.x, WS, 16);
        this.g.sfx('splash');
        const off = f.x - this.swimmer.x;
        if (Math.abs(off) <= 62) {
          f.hit = true;
          this.swimmer.state = 'hold';
          this.g.sfx('ding');
          if (this.attempts === 1) this.g.flags.perfectThrow = true;
          this.say('Direct hit! The swimmer grabbed the buoy. Now pull the rope in.');
        } else {
          this.say(off < 0
            ? 'Too SHORT — the buoy landed before the swimmer. Use more power or a flatter angle, then try again.'
            : 'Too FAR — the buoy landed beyond the swimmer. Use less power, then try again.');
          this.g.sfx('wrong');
        }
      }
    } else if (f.hit) {
      // swimmer drifts to the buoy, then advance
      this.swimmer.x = lerp(this.swimmer.x, f.x, Math.min(1, dt * 3));
      if (f.t > 1.4) {
        f.fromX = f.x;
        this.advance();
      }
    } else if (f.t > 1.2) {
      // pull the rope back for another try
      f.back = true;
      const k = clamp((f.t - 1.2) / 0.9, 0, 1);
      const h = this.hand;
      f.x = lerp(f.x, h.x + 10, k * 0.15 + 0.02);
      f.y = lerp(f.y, h.y + 10, k * 0.15 + 0.02);
      if (k >= 1) {
        this.flight = null;
        this.carry = 'buoy';
      }
    }
  }

  private buoyX = 0;
  private pull3(dt: number, held: boolean) {
    const f = this.flight;
    if (f && this.pull === 0 && this.buoyX === 0) this.buoyX = f.x;
    if (this.pull < 1) {
      if (held) this.pull = clamp(this.pull + dt / 3.4, 0, 1);
      const x = lerp(this.buoyX || 1050, PL + 26, ease(this.pull));
      this.swimmer.x = x;
      if (f) f.x = x - 6;
      if (this.pull >= 1) {
        this.swimmer.state = 'wall';
        this.g.sfx('ding');
      }
    } else {
      this.finalT += dt;
      if (this.finalT > 0.8 && this.finalT < 0.9) this.sayAt(GUARD_X, 'Lifeguard', 'Great throw! The swimmer is safe at the wall.', 4);
      if (this.finalT > 3.4) this.advance();
    }
  }

  protected drawFront(ctx: CanvasRenderingContext2D) {
    const p = this.p;
    if (this.step === 2) {
      // target ring on the water
      const sx = this.swimmer.x;
      const a = 0.5 + 0.3 * Math.sin(this.t * 5);
      ctx.beginPath();
      ctx.ellipse(sx, WS + 4, 62, 12, 0, 0, TAU);
      ctx.strokeStyle = `rgba(255,210,63,${a + 0.3})`;
      ctx.lineWidth = 4;
      ctx.stroke();
      txt(ctx, 'TARGET', sx, WS + 26, 13, C.yel, 'center');
      if (!this.flight) {
        const pw = this.charging ? this.charge : this.lastPower;
        const sim = this.simulate(Math.max(pw, 0.05), this.angle);
        sim.pts.forEach((q, i) => {
          if (i % 3 === 0) {
            ctx.beginPath();
            ctx.arc(q.x, q.y, 3.4, 0, TAU);
            ctx.fillStyle = 'rgba(255,255,255,.95)';
            ctx.fill();
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = C.navy;
            ctx.stroke();
          }
        });
        const good = Math.abs(sim.landX - sx) <= 62;
        ctx.beginPath();
        ctx.ellipse(sim.landX, WS + 2, 14, 4, 0, 0, TAU);
        ctx.fillStyle = good ? 'rgba(105,240,174,.9)' : 'rgba(255,210,63,.9)';
        ctx.fill();
        // gauges
        rrect(ctx, p.x - 44, p.y - 196, 88, 14, 7, '#fff', 3);
        const g = ctx.createLinearGradient(p.x - 42, 0, p.x + 42, 0);
        g.addColorStop(0, '#69f0ae');
        g.addColorStop(0.6, C.yel);
        g.addColorStop(1, C.red);
        rrect(ctx, p.x - 42, p.y - 194, Math.max(0, 84 * (this.charging ? this.charge : 0)), 10, 5, null, 0);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.roundRect(p.x - 42, p.y - 194, 84 * (this.charging ? this.charge : 0), 10, 5);
        ctx.fill();
        txt(ctx, `ANGLE ${Math.round(this.angle)}°   POWER`, p.x, p.y - 212, 12, '#fff', 'center');
      }
    }
    // buoy flight + rope
    const f = this.flight;
    if (f) {
      const h = this.hand;
      const sag = f.landed ? 14 : 40;
      rope(ctx, h.x, h.y, f.x, f.y, sag);
      drawLifebuoy(ctx, f.x, f.y - (f.landed ? 4 : 0), 17, f.t * 4);
    }
  }
}

/* =====================================================================
   RESCUE 4 — LIFEGUARD RESPONSE
   ===================================================================== */
export class Rescue4 extends DeckScene {
  mission = 'LIFEGUARD RESPONSE';
  steps: StepDef[] = [
    { objective: 'Locate the LIFEGUARD (follow the arrow)', tip: 'Lifeguards are trained, equipped and certified to perform water rescues.' },
    { objective: 'Press E at the lifeguard to START the emergency scenario', tip: 'You only signal for help — the lifeguard does the rescue.' },
    { objective: 'Watch the lifeguard equip the RESCUE TUBE', tip: 'A rescue tube keeps both the rescuer and the swimmer afloat.' },
    { objective: 'Observe the professional in-water rescue', tip: 'Do not copy this! Only trained lifeguards perform in-water rescues.' },
  ];

  constructor(g: ConstructorParameters<typeof DeckScene>[0]) {
    super(g);
    this.inter = [
      {
        x: GUARD_X, range: 70, label: 'Start the emergency scenario', enabled: () => this.step === 1,
        use: () => {
          this.setAlarm(true);
          this.alarmSoundT = 4;
          this.swimmer.state = 'panic';
          this.startRescue();
          this.advance();
        },
      },
    ];
  }
  alarmSoundT = 0;

  protected setup(step: number, restore: boolean) {
    this.swimX = 1000;
    this.swimmer = { x: 1000, state: step === 0 || step === 1 ? 'hold' : 'panic' };
    this.target = step === 0 ? { x: GUARD_X, label: 'LIFEGUARD' } : step === 1 ? { x: GUARD_X, label: 'PRESS E' } : null;
    if (step === 1) this.swimmer.state = 'hold';
    if (restore) {
      this.rescue = null;
      this.g.setAlarm(false);
      if (step >= 2) this.startRescue();
      this.resetPlayer(GUARD_X - 90);
    }
  }

  protected tick(dt: number) {
    if (this.alarmSoundT > 0) {
      this.alarmSoundT -= dt;
      if (this.alarmSoundT <= 0) this.g.setAlarm(false);
    }
    if (this.step === 0 && Math.abs(this.p.x - GUARD_X) < 85) this.advance();
    if (this.step === 2 && this.rescue && this.rescue.phase >= 3) this.advance();
    if (this.step === 3 && this.rescue?.done) {
      this.g.flags.watcher = true;
      this.advance();
    }
  }

  protected drawSwimmer(ctx: CanvasRenderingContext2D) {
    if (this.swimmer.state === 'hold' && !this.rescue) {
      // relaxed swimmer before the scenario
      drawFigure(ctx, poseTread(this.t, -1, 0.3), LOOK_SWIMMER, this.swimmer.x, WS + 30, { anchor: 'hip' });
      return;
    }
    super.drawSwimmer(ctx);
  }
}

/* =====================================================================
   RESCUE 5 — DON'T BE A HERO
   ===================================================================== */
export class Rescue5 extends DeckScene {
  mission = "DON'T BE A HERO";
  steps: StepDef[] = [
    { objective: 'Someone needs help! STAY ON THE DECK and sound the ALARM', tip: "Don't be a hero — entering the water can put YOU in danger too." },
    { objective: 'Get the LIFEGUARD to help', tip: 'Trained rescuers have the equipment and skills. Get them fast.' },
    { objective: 'Stand at the SAFE POSITION and hold E to point at the swimmer', tip: 'Keep your eyes on the swimmer and keep pointing so help can find them.' },
    { objective: 'Watch the lifeguard bring the swimmer to safety', tip: 'You helped by getting help quickly — that is the safest rescue.' },
  ];
  cons: { t: number; x: number } | null = null;
  unsafe = 0;
  point = 0;
  pointing = false;
  alarmSound = 0;
  private speakT = 0;

  constructor(g: ConstructorParameters<typeof DeckScene>[0]) {
    super(g);
    this.barrier = false;
    this.inter = [
      {
        x: ALARM_X, range: 55, label: 'Sound the alarm', enabled: () => this.step === 0 && !this.cons,
        use: () => {
          this.setAlarm(true);
          this.alarmSound = 5;
          this.advance();
        },
      },
      {
        x: GUARD_X, range: 60, label: 'Alert the lifeguard', enabled: () => this.step === 1 && !this.cons,
        use: () => {
          this.guardMode = 'alert';
          this.startRescue();
          this.sayAt(GUARD_X, 'Lifeguard', "Thanks for the alert — I'm going in with my rescue tube!", 4);
          this.advance();
        },
      },
      { x: SAFE_X, range: 38, label: 'Hold E: point to swimmer', enabled: () => this.step === 2 && !this.cons, use: () => {} },
    ];
  }

  protected setup(step: number, restore: boolean) {
    this.swimX = 1000;
    this.swimmer = { x: 1000, state: 'panic' };
    this.alarmOn = step >= 1;
    this.guardMode = step >= 2 ? 'alert' : 'idle';
    this.showSafe = step === 2;
    this.point = 0;
    this.cons = null;
    this.lockPlayer = false;
    this.hidePlayer = false;
    this.target = step === 0 ? { x: ALARM_X, label: 'ALARM' } : step === 1 ? { x: GUARD_X, label: 'LIFEGUARD' } : step === 2 ? { x: SAFE_X, label: 'SAFE SPOT' } : null;
    if (restore) {
      this.rescue = null;
      this.g.setAlarm(false);
      if (step >= 2) this.startRescue();
      this.resetPlayer(step === 0 ? 560 : step === 1 ? GUARD_X - 90 : SAFE_X - 20);
    }
  }

  protected overridePose(): Pose | null {
    return this.pointing ? posePoint(1, this.t) : null;
  }

  protected onEnterWater() {
    if (this.cons) return;
    this.cons = { t: 0, x: Math.max(this.p.x, PL + 24) };
    this.unsafe++;
    this.g.flags.noUnsafe = false;
    this.lockPlayer = true;
    this.hidePlayer = true;
    this.swimmer.x = this.cons.x + 70;
    this.swimmer.state = 'panic';
    this.rescue = null;
    this.fx.burst(this.cons.x, WS, 24);
    this.g.sfx('splash');
    this.g.sfx('wrong');
  }

  protected tick(dt: number, s: InputState) {
    if (this.alarmSound > 0) {
      this.alarmSound -= dt;
      if (this.alarmSound <= 0) this.g.setAlarm(false);
    }
    if (this.cons) {
      const c = this.cons;
      c.t += dt;
      this.p.y = WS + 30;
      this.p.vy = 0;
      this.swimmer.x = lerp(this.swimmer.x, c.x + 40, Math.min(1, dt * 1.5));
      if (Math.random() < dt * 8) this.fx.burst(c.x + Math.random() * 60, WS, 3);
      if (c.t > 6.2) {
        this.cons = null;
        this.hidePlayer = false;
        this.restoreCheckpoint();
      }
      return;
    }
    this.pointing = false;
    if (this.step === 2 && this.inSafe && (s.interactHeld || s.jumpHeld)) {
      this.pointing = true;
      this.p.face = 1;
      this.point += dt;
      this.speakT -= dt;
      if (this.speakT <= 0) {
        this.speakT = 3.5;
        this.sayAt(this.p.x, 'You', 'Help is coming! Stay calm — hold on!', 2.8);
      }
      if (this.point >= 2.5) this.advance();
    }
    if (this.step === 3 && this.rescue?.done) {
      if (this.unsafe === 0) this.g.flags.noUnsafe = true;
      this.advance();
    }
  }

  protected drawBack(ctx: CanvasRenderingContext2D) {
    // danger edge + sign
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(PL - 56 + i * 9.5, GROUND);
      ctx.lineTo(PL - 56 + i * 9.5 + 9.5, GROUND);
      ctx.lineTo(PL - 56 + i * 9.5 + 9.5, GROUND + 4);
      ctx.lineTo(PL - 56 + i * 9.5, GROUND + 4);
      ctx.fillStyle = i % 2 ? C.navy : C.yel;
      ctx.fill();
    }
    line(ctx, PL - 100, GROUND, PL - 100, GROUND - 50, '#78909c', 4);
    rrect(ctx, PL - 150, GROUND - 120, 100, 72, 8, C.yel, 3.5);
    txt(ctx, '⚠ TRAINED', PL - 100, GROUND - 100, 12, C.navy, 'center', null);
    txt(ctx, 'RESCUERS', PL - 100, GROUND - 84, 12, C.navy, 'center', null);
    txt(ctx, 'ONLY', PL - 100, GROUND - 68, 12, C.navy, 'center', null);
    const c = this.cons;
    if (c) {
      const t = c.t;
      drawFigure(ctx, poseTread(t * 1.5, 1, 0.9), this.g.look, c.x, WS + 30, { anchor: 'hip' });
      drawFigure(ctx, posePanic(t, -1), LOOK_SWIMMER, this.swimmer.x, WS + 30, { anchor: 'hip' });
      if (t > 0.6) bubble(ctx, '!', c.x, WS - 70, { size: 22, bg: '#fff3f3', fg: C.red, maxW: 40 });
      if (t > 1.2) bubble(ctx, 'Grabbing!', this.swimmer.x, WS - 100, { size: 14, bg: '#fff3f3', fg: C.red, maxW: 120 });
    }
  }

  protected drawScreen(ctx: CanvasRenderingContext2D) {
    const c = this.cons;
    if (!c) return;
    const a = clamp((c.t - 1.2) * 2, 0, 1);
    ctx.fillStyle = `rgba(183,28,28,${0.25 * a})`;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = a;
    rrect(ctx, W / 2 - 330, 170, 660, 200, 22, '#fff', 5);
    rrect(ctx, W / 2 - 330, 170, 660, 46, 22, C.red, 5);
    txt(ctx, 'UNSAFE CHOICE', W / 2, 193, 24, '#fff', 'center');
    ctx.font = '700 19px "Trebuchet MS", system-ui, sans-serif';
    const msg = c.t < 3.6
      ? 'A panicking swimmer can grab a would-be rescuer. Now TWO people need help — and neither has rescue equipment.'
      : 'Lifeguards train for years to rescue safely. The best way to help is to stay on the deck, shout for help and alert a lifeguard.';
    wrap(ctx, msg, 600).forEach((l, i) => txt(ctx, l, W / 2, 250 + i * 28, 19, C.navy, 'center', null));
    txt(ctx, '↺ Rewinding to your last checkpoint…', W / 2, 340, 17, C.red, 'center', null);
    ctx.globalAlpha = 1;
  }
}
// silence unused-import checks for helpers shared across scenes
void [RACK_X, ALARM_X];
