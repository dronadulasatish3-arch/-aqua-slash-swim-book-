// ───────────────────────────────────────────────────────────
// Aqua Slash — POOL WORLD Shared 2D Cartoon Art Helpers
// Olympic Swim Center aesthetic: lane ropes, distance markers,
// starting block, depth signs, underwater T-line, & realistic water.
// ───────────────────────────────────────────────────────────

import {
  W,
  H,
  C,
  TAU,
  rrect,
  txt,
  line,
  tileGrid,
  waterFront,
  drawBunting,
  drawLifebuoy,
} from '../rescue-game/game/art';

export const P_DECK_Y = 252;
export const P_POOL_X = 210;
export const P_POOL_R = 910;
export const P_SURF_Y = 274;
export const P_FLOOR_Y = 480;
export const P_LADDER_X = P_POOL_X + 20;

export function drawPoolHall(
  ctx: CanvasRenderingContext2D,
  t: number,
  opts?: { depthLabel?: string; showDistanceMarkers?: boolean; showStartBlock?: boolean },
) {
  // Bright aquatic hall sky/wall
  const g = ctx.createLinearGradient(0, 0, 0, P_DECK_Y);
  g.addColorStop(0, '#7dd3fc');
  g.addColorStop(1, '#e0f2fe');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Back wall skylight windows
  for (let i = 0; i < 4; i++) {
    const wx = 44 + i * 218;
    rrect(ctx, wx, 64, 136, 108, 12, '#bae6fd', 3);
    line(ctx, wx + 68, 64, wx + 68, 172, C.navy, 2.5, false);
    line(ctx, wx, 118, wx + 136, 118, C.navy, 2.5, false);
  }

  // AQUA SLASH POOL WORLD sign
  rrect(ctx, W / 2 - 175, 16, 350, 52, 14, '#0284c7', 4);
  txt(ctx, 'AQUA SLASH', W / 2, 37, 27, C.yel, 'center');
  txt(ctx, 'POOL WORLD · OLYMPIC CENTER', W / 2, 58, 10.5, '#ffffff', 'center', null);

  // Backstroke flags / bunting overhead
  drawBunting(ctx, 0, W, 182, t);

  // Pool interior tiled back wall & floor
  tileGrid(ctx, P_POOL_X, P_DECK_Y, P_POOL_R - P_POOL_X, P_FLOOR_Y - P_DECK_Y, 34, '#38bdf8', '#0ea5e9');
  rrect(ctx, P_POOL_X, P_DECK_Y - 12, P_POOL_R - P_POOL_X, 18, 0, '#fef3c7', 3);
  tileGrid(ctx, P_POOL_X, P_FLOOR_Y, P_POOL_R - P_POOL_X, H - P_FLOOR_Y, 34, '#7dd3fc', '#0284c7');
  line(ctx, P_POOL_X, P_FLOOR_Y, P_POOL_R, P_FLOOR_Y, C.navy, 3, false);

  // Underwater black/navy lane T-line on pool floor
  rrect(ctx, P_POOL_X + 36, P_FLOOR_Y - 6, P_POOL_R - P_POOL_X - 72, 6, 2, C.navy, 0);
  rrect(ctx, P_POOL_X + 36, P_FLOOR_Y - 16, 8, 16, 2, C.navy, 0);
  rrect(ctx, P_POOL_R - 44, P_FLOOR_Y - 16, 8, 16, 2, C.navy, 0);

  // Left Deck & Right Deck
  tileGrid(ctx, 0, P_DECK_Y + 20, P_POOL_X, H - P_DECK_Y - 20, 34, '#93c5fd', '#60a5fa');
  rrect(ctx, -4, P_DECK_Y, P_POOL_X + 6, 22, 0, C.deck, 3.5);
  rrect(ctx, P_POOL_X - 36, P_DECK_Y + 2, 30, 16, 3, C.yel, 2);

  tileGrid(ctx, P_POOL_R, P_DECK_Y + 20, W - P_POOL_R, H - P_DECK_Y - 20, 34, '#93c5fd', '#60a5fa');
  rrect(ctx, P_POOL_R - 2, P_DECK_Y, W - P_POOL_R + 6, 22, 0, C.deck, 3.5);

  line(ctx, P_POOL_X, P_DECK_Y, P_POOL_X, H, C.navy, 3.5, false);
  line(ctx, P_POOL_R, P_DECK_Y, P_POOL_R, H, C.navy, 3.5, false);

  // Starting block on left edge (optional)
  if (opts?.showStartBlock) {
    rrect(ctx, P_POOL_X - 42, P_DECK_Y - 22, 38, 22, 6, '#e2e8f0', 3);
    rrect(ctx, P_POOL_X - 44, P_DECK_Y - 26, 42, 8, 4, '#0284c7', 2.5);
  }

  // Lifebuoy on left wall
  drawLifebuoy(ctx, 64, 210, 20, t * 0.4);

  // Depth sign
  rrect(ctx, P_POOL_X + 16, 306, 114, 26, 9, 'rgba(255,255,255,0.9)', 2.5);
  txt(ctx, opts?.depthLabel || 'POOL · 1.2 m', P_POOL_X + 73, 319, 11.5, C.navy, 'center', null);

  // Distance markers (5m, 10m, 15m)
  if (opts?.showDistanceMarkers) {
    const marks = [
      { x: P_POOL_X + 210, label: '5 m' },
      { x: P_POOL_X + 430, label: '10 m' },
      { x: P_POOL_X + 650, label: '15 m' },
    ];
    for (const m of marks) {
      rrect(ctx, m.x - 22, P_DECK_Y - 26, 44, 20, 6, '#ffffff', 2.5);
      txt(ctx, m.label, m.x, P_DECK_Y - 16, 10.5, C.navy, 'center', null);
    }
  }
}

export function drawLaneRope(ctx: CanvasRenderingContext2D, t: number) {
  const y = P_SURF_Y + 3;
  line(ctx, P_POOL_X + 4, y, P_POOL_R - 4, y, C.navy, 2.5, false);
  const count = 24;
  const span = (P_POOL_R - P_POOL_X - 24) / count;
  for (let i = 0; i <= count; i++) {
    const bx = P_POOL_X + 12 + i * span;
    const by = y + Math.sin(t * 2.4 + i * 0.45) * 1.8;
    const color = i % 4 === 0 ? '#ef4444' : i % 2 === 0 ? '#ffffff' : '#0284c7';
    rrect(ctx, bx - 6, by - 5, 12, 10, 4, color, 2);
  }
}

export function drawPoolLadder(ctx: CanvasRenderingContext2D, glow = false, t = 0) {
  const fx = P_LADDER_X;
  const bx = P_LADDER_X + 16;
  const top = P_DECK_Y - 94;
  const bot = P_SURF_Y + 132;
  const rungs = [270, 308, 346, 384];

  line(ctx, bx, top + 10, bx, bot - 8, '#78909c', 5);
  for (const ry of rungs) {
    line(ctx, fx, ry, bx, ry - 6, '#eceff1', 5);
  }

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
    ctx.arc(fx + 6, 285, 44 + Math.sin(t * 4) * 4, 0, TAU);
    ctx.strokeStyle = 'rgba(255,210,63,0.9)';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

export function drawPoolWater(ctx: CanvasRenderingContext2D, t: number) {
  waterFront(ctx, P_POOL_X, P_SURF_Y, P_POOL_R - P_POOL_X, H - P_SURF_Y, t);
  drawLaneRope(ctx, t);
}

export function drawPoolMeter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  pct: number,
  label: string,
  color = '#22c55e',
) {
  rrect(ctx, x, y, w, h, 10, 'rgba(255,255,255,0.94)', 3);
  const clamped = Math.max(0, Math.min(1, pct));
  if (clamped > 0.01) {
    rrect(ctx, x + 3, y + 3, Math.max(8, (w - 6) * clamped), h - 6, 7, color, 0);
  }
  txt(ctx, label, x + w / 2, y + h / 2, 11, C.navy, 'center', null);
}

export function drawTargetRing(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, done: boolean, t: number) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r + (done ? 0 : Math.sin(t * 4) * 3), 0, TAU);
  ctx.strokeStyle = done ? '#22c55e' : '#ffd23f';
  ctx.lineWidth = 5;
  if (!done) ctx.setLineDash([10, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
  if (done) {
    txt(ctx, '✓', x, y + 1, 18, '#22c55e', 'center');
  }
  ctx.restore();
}
