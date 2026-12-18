import { Input } from './input';
import { sfx } from './audio';
import type { GameHandlers, HudInfo, Mode } from './types';
import type { Scene } from './scene';
import type { Look } from './figure';
import { W, H, rrect, txt, clamp, C } from './art';
import { makeScene } from './levels';

interface Toast {
  text: string;
  t: number;
  dur: number;
}

export class Game {
  ctx: CanvasRenderingContext2D;
  input = new Input();
  scene: Scene;
  paused = false;
  demo = false;
  xp = 0;
  flags: Record<string, boolean> = {};
  toasts: Toast[] = [];
  private raf = 0;
  private last = 0;
  private finishT = -1;
  private completed = false;
  private ended = false;
  private destroyed = false;
  scale = 1;
  banner = 0;

  constructor(
    public canvas: HTMLCanvasElement,
    public mode: Mode,
    public level: number,
    public look: Look,
    public h: GameHandlers,
    sceneFactory?: (g: Game) => Scene,
  ) {
    this.ctx = canvas.getContext('2d')!;
    this.scene = sceneFactory ? sceneFactory(this) : makeScene(mode, level, this);
    this.resize(canvas.clientWidth || W);
    this.scene.init();
    this.raf = requestAnimationFrame(this.tick);
    document.addEventListener('visibilitychange', this.vis);
  }

  private vis = () => {
    if (document.hidden) this.setPaused(true);
  };

  resize(cssW: number) {
    const dpr = window.devicePixelRatio || 1;
    this.scale = clamp((cssW / W) * dpr, 1, 2);
    this.canvas.width = Math.round(W * this.scale);
    this.canvas.height = Math.round(H * this.scale);
  }

  setPaused(p: boolean) {
    this.paused = p;
    if (p) sfx.stopAlarm();
    else if (this.alarmWanted) sfx.startAlarm();
  }
  alarmWanted = false;

  sfx(name: string) {
    sfx.play(name);
  }
  setAlarm(on: boolean) {
    this.alarmWanted = on;
    if (on) sfx.startAlarm();
    else sfx.stopAlarm();
  }

  toast(text: string, dur = 2.2) {
    this.toasts = [{ text, t: 0, dur }];
  }

  addXp(n: number) {
    this.xp += n;
    this.pushHud(this.scene);
  }

  pushHud(sc: Scene | undefined) {
    if (!sc) return;
    const st = sc.steps[sc.step];
    const info: HudInfo = {
      mission: sc.mission,
      objective: st.objective,
      tip: sc.tipOverride ?? st.tip,
      step: sc.step + 1,
      steps: sc.steps.length,
      progress: (sc.step + (sc.done ? 1 : 0)) / sc.steps.length,
      xp: this.xp,
      canCheckpoint: sc.checkpoint > 0,
    };
    this.h.onHud(info);
  }

  restoreCheckpoint() {
    if (this.completed) return;
    this.scene.restoreCheckpoint();
  }

  handleCanvasTap(x: number, y: number) {
    if (this.paused || this.ended) return;
    this.scene.onTap?.(x, y);
  }

  handleKeyChar(key: string) {
    if (this.paused || this.ended) return;
    this.scene.onKey?.(key);
  }

  complete() {
    if (this.completed) return;
    this.completed = true;
    this.xp += 50;
    this.finishT = 2.6;
    this.banner = 1;
    sfx.stopAlarm();
    sfx.play('win');
  }

  private tick = (now: number) => {
    if (this.destroyed) return;
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000);
    this.last = now;
    const raw = this.input.poll();
    const s = this.demo
      ? {
          ax: Math.sin(this.scene.t * 1.4) > 0.2 ? 0.85 : 0,
          ay: 0.75,
          jumpHeld: true,
          interactHeld: true,
          jumpPressed: Math.floor(this.scene.t * 2) !== Math.floor((this.scene.t - dt) * 2),
          interactPressed: Math.floor(this.scene.t * 1.5) !== Math.floor((this.scene.t - dt) * 1.5),
          upPressed: false,
          downPressed: false,
          leftPressed: false,
          rightPressed: false,
        }
      : raw;
    if (!this.paused && !this.ended) {
      this.scene.t += dt;
      this.scene.update(dt, s);
      for (const t of this.toasts) t.t += dt;
      this.toasts = this.toasts.filter((t) => t.t < t.dur);
      if (this.finishT >= 0) {
        this.finishT -= dt;
        if (this.finishT < 0) {
          this.ended = true;
          this.h.onComplete({ mode: this.mode, level: this.level, xp: this.xp, flags: this.flags });
        }
      }
    }
    this.draw();
    this.raf = requestAnimationFrame(this.tick);
  };

  private draw() {
    const ctx = this.ctx;
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    ctx.clearRect(0, 0, W, H);
    this.scene.draw(ctx);
    for (const t of this.toasts) {
      const a = Math.min(1, t.t * 6, (t.dur - t.t) * 3);
      ctx.globalAlpha = Math.max(0, a);
      ctx.font = '800 20px "Trebuchet MS", system-ui, sans-serif';
      const w = ctx.measureText(t.text).width + 48;
      rrect(ctx, W / 2 - w / 2, 196 - 4 * (1 - a), w, 40, 20, C.yel, 3.5);
      txt(ctx, t.text, W / 2, 216 - 4 * (1 - a), 20, C.navy, 'center', null);
      ctx.globalAlpha = 1;
    }
    if (this.completed) {
      const p = clamp(1 - this.finishT / 2.6, 0, 1);
      ctx.fillStyle = `rgba(11,37,69,${0.35 * Math.min(1, p * 3)})`;
      ctx.fillRect(0, 0, W, H);
      const sc = 0.6 + 0.4 * Math.min(1, p * 4);
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale(sc, sc);
      rrect(ctx, -250, -50, 500, 100, 26, C.yel, 5);
      txt(ctx, 'MISSION COMPLETE!', 0, -6, 40, '#fff', 'center', C.navy);
      txt(ctx, '+50 bonus XP', 0, 32, 18, C.navy, 'center', null);
      ctx.restore();
    }
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    this.input.destroy();
    sfx.stopAlarm();
    document.removeEventListener('visibilitychange', this.vis);
  }
}
