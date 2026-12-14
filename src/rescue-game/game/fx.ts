import { TAU } from './art';

interface Particle {
  x: number; y: number; vx: number; vy: number;
  life: number; max: number; r: number;
  kind: 'drop' | 'bub' | 'ring' | 'spark' | 'air';
  c: string;
}

export class Fx {
  ps: Particle[] = [];

  burst(x: number, y: number, n = 14, c = '#e1f5fe') {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const sp = 80 + Math.random() * 220;
      this.ps.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.9, max: 0.9, r: 2 + Math.random() * 3, kind: 'drop', c });
    }
    this.ps.push({ x, y, vx: 0, vy: 0, life: 0.9, max: 0.9, r: 8, kind: 'ring', c: '#fff' });
  }
  bubble(x: number, y: number) {
    this.ps.push({ x, y, vx: (Math.random() - 0.5) * 16, vy: -30 - Math.random() * 30, life: 1.8, max: 1.8, r: 2 + Math.random() * 4, kind: 'bub', c: '#fff' });
  }
  spark(x: number, y: number, n = 8) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      const sp = 60 + Math.random() * 120;
      this.ps.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.7, max: 0.7, r: 3 + Math.random() * 3, kind: 'spark', c: '#ffd23f' });
    }
  }
  air(x: number, y: number, vx: number, vy: number, life: number, c = '#fff8c4') {
    this.ps.push({ x, y, vx, vy, life, max: life, r: 5, kind: 'air', c });
  }
  update(dt: number) {
    for (const p of this.ps) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'drop') p.vy += 700 * dt;
      if (p.kind === 'bub') p.vx += Math.sin(p.life * 6 + p.x) * 20 * dt;
      if (p.kind === 'ring') p.r += 70 * dt;
      if (p.kind === 'spark') p.vy += 200 * dt;
    }
    this.ps = this.ps.filter((p) => p.life > 0);
  }
  draw(ctx: CanvasRenderingContext2D) {
    for (const p of this.ps) {
      const a = Math.max(0, p.life / p.max);
      ctx.globalAlpha = a;
      if (p.kind === 'drop') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, TAU);
        ctx.fillStyle = p.c;
        ctx.fill();
      } else if (p.kind === 'bub') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, TAU);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.25)';
        ctx.fill();
      } else if (p.kind === 'ring') {
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.r * 1.8, p.r * 0.4, 0, 0, TAU);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      } else if (p.kind === 'spark') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 8);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.r, -p.r / 3, p.r * 2, p.r / 1.5);
        ctx.fillRect(-p.r / 3, -p.r, p.r / 1.5, p.r * 2);
        ctx.restore();
      } else if (p.kind === 'air') {
        const ang = Math.atan2(p.vy, p.vx);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(-10, -7);
        ctx.lineTo(4, 0);
        ctx.lineTo(-10, 7);
        ctx.lineTo(-5, 0);
        ctx.closePath();
        ctx.fillStyle = p.c;
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = '#0b2545';
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }
}
