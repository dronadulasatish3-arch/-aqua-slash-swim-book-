import { NAVY } from './figure';

export const TAU = Math.PI * 2;
export const W = 960;
export const H = 540;
export const C = {
  navy: NAVY,
  blue: '#1e88e5',
  deep: '#0d47a1',
  sky: '#4fc3f7',
  yel: '#ffd23f',
  org: '#ff7a1a',
  red: '#e53935',
  white: '#ffffff',
  deck: '#ffe9a8',
  deckDark: '#f2c75c',
  tile: '#d9f3ff',
  tileLine: '#a9dcf3',
  green: '#43a047',
};

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string | null, lw = 3) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (lw) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = NAVY;
    ctx.stroke();
  }
}
export function circ(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string | null, lw = 3) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (lw) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = NAVY;
    ctx.stroke();
  }
}
export function line(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, col: string, w: number, outline = true) {
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  if (outline) {
    ctx.strokeStyle = NAVY;
    ctx.lineWidth = w + 3;
    ctx.stroke();
  }
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.stroke();
}
export function txt(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size = 16, color = '#fff', align: CanvasTextAlign = 'center', stroke: string | null = NAVY) {
  ctx.font = `800 ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  if (stroke) {
    ctx.lineWidth = Math.max(3, size / 4);
    ctx.strokeStyle = stroke;
    ctx.strokeText(s, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}
export function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}
export function bubble(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, o: { maxW?: number; size?: number; bg?: string; fg?: string; name?: string } = {}) {
  const size = o.size ?? 14;
  ctx.font = `700 ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  const lines = wrap(ctx, text, o.maxW ?? 240);
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 22;
  const nameH = o.name ? size + 2 : 0;
  const h = lines.length * (size + 4) + 14 + nameH;
  const bx = x - w / 2;
  const by = y - h - 12;
  ctx.beginPath();
  ctx.roundRect(bx, by, w, h, 12);
  ctx.moveTo(x - 7, by + h - 1);
  ctx.lineTo(x, y);
  ctx.lineTo(x + 7, by + h - 1);
  ctx.fillStyle = o.bg ?? '#fff';
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = NAVY;
  ctx.stroke();
  ctx.fillStyle = o.bg ?? '#fff';
  ctx.fillRect(x - 6, by + h - 3, 12, 5);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let ty = by + 7 + (size + 4) / 2;
  if (o.name) {
    ctx.fillStyle = C.blue;
    ctx.font = `800 ${size - 2}px "Trebuchet MS", system-ui, sans-serif`;
    ctx.fillText(o.name.toUpperCase(), x, ty);
    ty += size + 2;
    ctx.font = `700 ${size}px "Trebuchet MS", system-ui, sans-serif`;
  }
  ctx.fillStyle = o.fg ?? NAVY;
  for (const l of lines) {
    ctx.fillText(l, x, ty);
    ty += size + 4;
  }
}
export function prompt(ctx: CanvasRenderingContext2D, label: string, x: number, y: number, t: number) {
  ctx.font = '800 14px "Trebuchet MS", system-ui, sans-serif';
  const w = ctx.measureText(label).width + 56;
  const yy = y + Math.sin(t * 5) * 3;
  rrect(ctx, x - w / 2, yy - 16, w, 32, 16, C.yel, 3);
  rrect(ctx, x - w / 2 + 6, yy - 10, 28, 20, 6, '#fff', 2);
  txt(ctx, 'E', x - w / 2 + 20, yy, 13, NAVY, 'center', null);
  txt(ctx, label, x - w / 2 + 40, yy, 14, NAVY, 'left', null);
  ctx.beginPath();
  ctx.moveTo(x - 7, yy + 15);
  ctx.lineTo(x, yy + 24);
  ctx.lineTo(x + 7, yy + 15);
  ctx.fillStyle = C.yel;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = NAVY;
  ctx.stroke();
  ctx.fillStyle = C.yel;
  ctx.fillRect(x - 6, yy + 12, 12, 4);
}
export function caption(ctx: CanvasRenderingContext2D, text: string, y = H - 56) {
  ctx.font = '700 17px "Trebuchet MS", system-ui, sans-serif';
  const lines = wrap(ctx, text, 640);
  const h = lines.length * 22 + 16;
  const w = Math.min(680, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 36);
  ctx.globalAlpha = 0.88;
  rrect(ctx, W / 2 - w / 2, y - h / 2, w, h, 14, '#0b2545', 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((l, i) => ctx.fillText(l, W / 2, y - h / 2 + 8 + 11 + i * 22));
}

/* ---------- backgrounds ---------- */
export function drawSky(ctx: CanvasRenderingContext2D, cam: number, t: number, groundY: number) {
  const g = ctx.createLinearGradient(0, 0, 0, groundY);
  g.addColorStop(0, '#29b6f6');
  g.addColorStop(1, '#e1f5fe');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // sun
  ctx.save();
  ctx.translate(820, 92);
  ctx.rotate(t * 0.05);
  for (let i = 0; i < 12; i++) {
    ctx.rotate(TAU / 12);
    ctx.beginPath();
    ctx.moveTo(48, -6);
    ctx.lineTo(78, 0);
    ctx.lineTo(48, 6);
    ctx.fillStyle = '#ffe58a';
    ctx.fill();
  }
  ctx.restore();
  circ(ctx, 820, 92, 42, C.yel, 3);
  // clouds
  const cl = (bx: number, by: number, s: number) => {
    const x = ((bx - cam * 0.12 + t * 4) % 1300 + 1300) % 1300 - 150;
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#9ad7f5';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, by, 22 * s, 0, TAU);
    ctx.arc(x + 26 * s, by - 10 * s, 28 * s, 0, TAU);
    ctx.arc(x + 56 * s, by, 22 * s, 0, TAU);
    ctx.rect(x, by, 56 * s, 22 * s);
    ctx.fill();
  };
  cl(120, 130, 1);
  cl(520, 80, 0.8);
  cl(900, 170, 1.1);
  // building
  const per = 250;
  const off = -((cam * 0.55) % per);
  for (let i = -1; i < 6; i++) {
    const x = off + i * per;
    rrect(ctx, x, 190, per, groundY - 190, 0, '#fff4d1', 3);
    rrect(ctx, x, 190, per, 26, 0, C.blue, 3);
    for (const wx of [x + 28, x + 142]) {
      rrect(ctx, wx, 238, 80, 92, 10, '#bfe9fb', 3);
      ctx.beginPath();
      ctx.moveTo(wx + 12, 322);
      ctx.lineTo(wx + 46, 246);
      ctx.lineTo(wx + 58, 246);
      ctx.lineTo(wx + 24, 322);
      ctx.fillStyle = 'rgba(255,255,255,.65)';
      ctx.fill();
    }
    rrect(ctx, x, groundY - 28, per, 28, 0, C.yel, 3);
  }
  // sign
  const sx = 330 - cam * 0.55;
  rrect(ctx, sx, 118, 330, 62, 16, C.blue, 4);
  rrect(ctx, sx + 6, 124, 318, 50, 12, null, 2);
  txt(ctx, 'AQUA SLASH', sx + 165, 142, 30, C.yel, 'center', NAVY);
  txt(ctx, 'SWIM CENTER', sx + 165, 165, 13, '#fff', 'center', null);
  // wave logo
  ctx.beginPath();
  ctx.moveTo(sx + 14, 168);
  ctx.quadraticCurveTo(sx + 40, 140, sx + 60, 160);
  ctx.lineWidth = 0;
}

export function waterSurface(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, t: number, amp = 2.5) {
  ctx.beginPath();
  ctx.moveTo(x0, y);
  for (let x = x0; x <= x1; x += 10) ctx.lineTo(x, y + Math.sin(x * 0.045 + t * 2.2) * amp);
}

export function waterFront(ctx: CanvasRenderingContext2D, x0: number, x1: number, top: number, bottom: number, t: number, a = 1) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, top - 6, x1 - x0, bottom - top + 6);
  ctx.clip();
  const g = ctx.createLinearGradient(0, top, 0, bottom);
  g.addColorStop(0, `rgba(41,182,246,${0.55 * a})`);
  g.addColorStop(1, `rgba(13,71,161,${0.8 * a})`);
  waterSurface(ctx, x0, x1, top, t);
  ctx.lineTo(x1, bottom);
  ctx.lineTo(x0, bottom);
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  // caustic stripes
  ctx.strokeStyle = `rgba(255,255,255,${0.16 * a})`;
  ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    const yy = top + 22 + i * 24 + Math.sin(t + i) * 3;
    ctx.beginPath();
    for (let x = x0; x <= x1; x += 14) {
      const y = yy + Math.sin(x * 0.03 + t * 1.5 + i) * 4;
      if (x === x0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
  waterSurface(ctx, x0, x1, top, t);
  ctx.strokeStyle = 'rgba(255,255,255,.95)';
  ctx.lineWidth = 3;
  ctx.stroke();
}

export function tileGrid(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, size = 30, base = C.tile, lines = C.tileLine) {
  ctx.fillStyle = base;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = lines;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let gx = x; gx <= x + w; gx += size) {
    ctx.moveTo(gx, y);
    ctx.lineTo(gx, y + h);
  }
  for (let gy = y; gy <= y + h; gy += size) {
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
  }
  ctx.stroke();
}

/* ---------- items ---------- */
export function drawPole(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  ctx.lineCap = 'butt';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = NAVY;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.lineCap = 'butt';
  const n = Math.ceil(len / 16);
  for (let i = 0; i < n; i++) {
    const a = i * 16, b = Math.min(len, a + 16);
    ctx.beginPath();
    ctx.moveTo(x1 + ux * a, y1 + uy * a);
    ctx.lineTo(x1 + ux * b, y1 + uy * b);
    ctx.strokeStyle = i % 2 ? C.blue : C.yel;
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  // crook ring at the tip
  circ(ctx, x2 + ux * 6, y2 + uy * 6, 8, null, 0);
  ctx.beginPath();
  ctx.arc(x2 + ux * 7, y2 + uy * 7, 8, 0, TAU);
  ctx.strokeStyle = NAVY;
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.strokeStyle = C.org;
  ctx.lineWidth = 3.5;
  ctx.stroke();
}
export function drawLifebuoy(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot = 0) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.arc(x, y, r * 0.55, 0, TAU, true);
  ctx.fillStyle = C.org;
  ctx.fill('evenodd');
  ctx.lineWidth = 3;
  ctx.strokeStyle = NAVY;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.55, 0, TAU);
  ctx.stroke();
  ctx.lineCap = 'butt';
  for (let i = 0; i < 4; i++) {
    const a = rot + (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.775, a - 0.32, a + 0.32);
    ctx.lineWidth = r * 0.45;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
  }
}
export function drawPullBuoy(ctx: CanvasRenderingContext2D, x: number, y: number, s = 1) {
  for (const dx of [-11, 11]) {
    ctx.beginPath();
    ctx.ellipse(x + dx * s, y, 14 * s, 9 * s, 0, 0, TAU);
    ctx.fillStyle = C.yel;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = NAVY;
    ctx.stroke();
  }
  rrect(ctx, x - 6 * s, y - 4 * s, 12 * s, 8 * s, 3, C.blue, 2);
}
export function drawKickboard(ctx: CanvasRenderingContext2D, x: number, y: number, s = 1) {
  rrect(ctx, x - 20 * s, y - 8 * s, 40 * s, 16 * s, 6, '#4fc3f7', 3);
  line(ctx, x - 10 * s, y, x + 10 * s, y, '#fff', 2.5, false);
}
export function drawTube(ctx: CanvasRenderingContext2D, x: number, y: number, ang: number, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.scale(s, s);
  rrect(ctx, -32, -8, 64, 16, 8, C.red, 3);
  for (const dx of [-14, 14]) rrect(ctx, dx - 4, -8, 8, 16, 0, C.yel, 2);
  ctx.beginPath();
  ctx.arc(-30, 2, 8, 0, TAU);
  ctx.strokeStyle = NAVY;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}
export function rope(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, sag: number) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + sag, x2, y2);
  ctx.strokeStyle = NAVY;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

/* ---------- deck props ---------- */
export function drawBench(ctx: CanvasRenderingContext2D, x: number, w: number, g: number) {
  rrect(ctx, x, g - 30, w, 9, 3, '#ff9d3c', 3);
  rrect(ctx, x + 8, g - 21, 10, 21, 2, C.deep, 3);
  rrect(ctx, x + w - 18, g - 21, 10, 21, 2, C.deep, 3);
  rrect(ctx, x, g - 56, w, 7, 3, '#ff9d3c', 3);
  line(ctx, x + 6, g - 49, x + 6, g - 30, NAVY, 3, false);
  line(ctx, x + w - 6, g - 49, x + w - 6, g - 30, NAVY, 3, false);
}
export function drawAlarmStation(ctx: CanvasRenderingContext2D, x: number, g: number, on: boolean, t: number) {
  rrect(ctx, x - 5, g - 120, 10, 120, 2, '#78909c', 3);
  rrect(ctx, x - 28, g - 150, 56, 70, 10, C.red, 4);
  rrect(ctx, x - 20, g - 142, 40, 18, 4, '#fff', 2);
  txt(ctx, 'ALARM', x, g - 133, 11, C.red, 'center', null);
  circ(ctx, x, g - 100, 15, on ? '#b71c1c' : '#ffeb3b', 3);
  if (!on) circ(ctx, x - 4, g - 104, 4, 'rgba(255,255,255,.8)', 0);
  // beacon
  const flash = on && Math.sin(t * 14) > 0;
  rrect(ctx, x - 12, g - 170, 24, 20, 8, flash ? '#ffeb3b' : '#b71c1c', 3);
  if (on) {
    for (let i = 0; i < 3; i++) {
      const r = ((t * 70 + i * 30) % 90) + 10;
      ctx.beginPath();
      ctx.arc(x, g - 160, r, 0, TAU);
      ctx.strokeStyle = `rgba(255,82,82,${1 - r / 100})`;
      ctx.lineWidth = 4;
      ctx.stroke();
    }
  }
}
export function drawPhone(ctx: CanvasRenderingContext2D, x: number, g: number, active: boolean, t: number) {
  rrect(ctx, x - 24, g - 140, 48, 140, 8, C.yel, 4);
  rrect(ctx, x - 17, g - 128, 34, 40, 5, '#263238', 2.5);
  txt(ctx, '112', x, g - 108, 18, active ? '#69f0ae' : '#fff', 'center', null);
  for (let i = 0; i < 6; i++) rrect(ctx, x - 14 + (i % 3) * 10, g - 78 + Math.floor(i / 3) * 10, 8, 8, 2, '#fff', 1.5);
  rrect(ctx, x - 22, g - 150, 44, 14, 5, C.red, 3);
  txt(ctx, 'EMERGENCY', x, g - 143, 8, '#fff', 'center', null);
  if (active) {
    ctx.beginPath();
    ctx.arc(x, g - 160, 8 + Math.sin(t * 10) * 2, 0, TAU);
    ctx.strokeStyle = '#69f0ae';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}
export function drawTower(ctx: CanvasRenderingContext2D, x: number, g: number) {
  rrect(ctx, x - 30, g - 62, 8, 62, 2, '#eceff1', 3);
  rrect(ctx, x + 22, g - 62, 8, 62, 2, '#eceff1', 3);
  line(ctx, x - 26, g - 4, x + 26, g - 50, '#eceff1', 4);
  rrect(ctx, x - 44, g - 78, 88, 16, 4, C.red, 3);
  rrect(ctx, x - 40, g - 70 - 0, 80, 0, 0, null, 0);
  rrect(ctx, x - 32, g - 158, 8, 80, 2, '#eceff1', 3);
  rrect(ctx, x - 50, g - 168, 100, 14, 6, C.red, 3);
  txt(ctx, 'LIFEGUARD', x, g - 161, 9, '#fff', 'center', null);
}
export function drawSafeSpot(ctx: CanvasRenderingContext2D, x: number, g: number, t: number, active: boolean) {
  const w = 76;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x - w / 2, g - 2, w, 10, 3);
  ctx.clip();
  for (let i = -2; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + i * 14, g + 8);
    ctx.lineTo(x - w / 2 + i * 14 + 8, g - 2);
    ctx.lineTo(x - w / 2 + i * 14 + 16, g - 2);
    ctx.lineTo(x - w / 2 + i * 14 + 8, g + 8);
    ctx.fillStyle = i % 2 ? NAVY : C.yel;
    ctx.fill();
  }
  ctx.restore();
  rrect(ctx, x - w / 2, g - 2, w, 10, 3, null, 3);
  if (active) {
    ctx.globalAlpha = 0.25 + 0.15 * Math.sin(t * 5);
    ctx.fillStyle = C.yel;
    ctx.fillRect(x - w / 2, g - 130, w, 128);
    ctx.globalAlpha = 1;
  }
  // arrow marker
  const by = g - 118 + Math.sin(t * 4) * 5;
  ctx.beginPath();
  ctx.moveTo(x - 12, by);
  ctx.lineTo(x + 12, by);
  ctx.lineTo(x, by + 16);
  ctx.closePath();
  ctx.fillStyle = C.yel;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = NAVY;
  ctx.stroke();
  txt(ctx, 'SAFE POSITION', x, by - 12, 12, '#fff', 'center', NAVY);
}
export function drawBarrier(ctx: CanvasRenderingContext2D, x: number, g: number) {
  // two traffic cones + rope
  for (const cx of [x - 4, x + 18]) {
    ctx.beginPath();
    ctx.moveTo(cx - 9, g);
    ctx.lineTo(cx - 4, g - 38);
    ctx.lineTo(cx + 4, g - 38);
    ctx.lineTo(cx + 9, g);
    ctx.closePath();
    ctx.fillStyle = C.org;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = NAVY;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.fillRect(cx - 6, g - 22, 12, 6);
  }
  rrect(ctx, x - 16, g - 4, 50, 6, 2, C.org, 3);
  line(ctx, x - 4, g - 34, x + 18, g - 34, C.yel, 4);
}
export function drawRackBoard(ctx: CanvasRenderingContext2D, x: number, g: number) {
  rrect(ctx, x - 100, g - 168, 200, 150, 8, '#eaf6fd', 4);
  rrect(ctx, x - 100, g - 168, 200, 26, 8, C.org, 4);
  txt(ctx, 'RESCUE EQUIPMENT', x, g - 155, 13, '#fff', 'center', NAVY);
  line(ctx, x - 90, g - 128, x + 90, g - 128, '#90a4ae', 3, false);
  rrect(ctx, x - 100, g - 56, 200, 8, 2, '#90a4ae', 3);
}
export function drawAmbulance(ctx: CanvasRenderingContext2D, x: number, g: number, t: number, siren: boolean, s = 1) {
  ctx.save();
  ctx.translate(x, g);
  ctx.scale(s, s);
  rrect(ctx, -90, -90, 180, 78, 12, '#fff', 4);
  rrect(ctx, 40, -90, 50, 78, 12, '#fff', 4);
  rrect(ctx, 48, -80, 34, 28, 5, '#9be7ff', 3);
  rrect(ctx, -90, -46, 180, 10, 0, C.red, 2);
  // cross
  rrect(ctx, -52, -78, 12, 34, 2, C.red, 2);
  rrect(ctx, -63, -67, 34, 12, 2, C.red, 2);
  txt(ctx, 'AMBULANCE', -6, -26, 10, NAVY, 'center', null);
  const f = siren && Math.sin(t * 12) > 0;
  rrect(ctx, -10, -102, 20, 12, 4, f ? '#ff5252' : '#2979ff', 3);
  rrect(ctx, 20, -102, 20, 12, 4, f ? '#2979ff' : '#ff5252', 3);
  for (const wx of [-52, 56]) {
    circ(ctx, wx, -10, 16, '#37474f', 4);
    circ(ctx, wx, -10, 6, '#cfd8dc', 2);
  }
  ctx.restore();
}
export function drawBunting(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, t: number) {
  ctx.strokeStyle = NAVY;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = x0; x <= x1; x += 10) {
    const yy = y + Math.sin(((x - x0) / (x1 - x0)) * Math.PI) * 22;
    if (x === x0) ctx.moveTo(x, yy);
    else ctx.lineTo(x, yy);
  }
  ctx.stroke();
  let i = 0;
  for (let x = x0 + 14; x < x1 - 8; x += 28, i++) {
    const yy = y + Math.sin(((x - x0) / (x1 - x0)) * Math.PI) * 22 + Math.sin(t * 3 + i) * 1.5;
    ctx.beginPath();
    ctx.moveTo(x - 9, yy);
    ctx.lineTo(x + 9, yy);
    ctx.lineTo(x, yy + 20);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? C.blue : C.yel;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}
