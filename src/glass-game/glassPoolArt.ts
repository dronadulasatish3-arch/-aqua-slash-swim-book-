// ───────────────────────────────────────────────────────────
// Aqua Slash — GLASS WORLD Shared 2D Cartoon Art Helpers
// Matches the exact Rescue Game visual style (#0b2545 outlines,
// AQUA SLASH SWIM CENTER sign, windows, bunting, sun, ladder, tiles).
// ───────────────────────────────────────────────────────────

import {
  W, H, C, TAU, rrect, txt, line, tileGrid, waterFront, drawBunting, drawLifebuoy,
} from '../rescue-game/game/art';

export const DECK_X0 = 0;
export const POOL_X = 310;
export const POOL_R = 900;
export const DECK_Y = 252;
export const SURF_Y = 272;
export const FLOOR_Y = 475;
export const LADDER_X = POOL_X + 22;

export function drawGlassHall(ctx: CanvasRenderingContext2D, t: number, opts?: { shallowLabel?: string; showToys?: boolean }) {
  // Sky / hall wall
  const g = ctx.createLinearGradient(0, 0, 0, DECK_Y);
  g.addColorStop(0, '#bae6fd');
  g.addColorStop(1, '#f0faff');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Sun in top right
  ctx.fillStyle = '#ffd23f';
  ctx.strokeStyle = C.navy;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(845, 78, 36, 0, TAU);
  ctx.fill();
  ctx.stroke();

  // Hall windows
  for (let i = 0; i < 4; i++) {
    const wx = 48 + i * 210;
    rrect(ctx, wx, 66, 128, 108, 12, '#9fdcf7', 3);
    line(ctx, wx + 64, 66, wx + 64, 174, C.navy, 2.5, false);
    line(ctx, wx, 120, wx + 128, 120, C.navy, 2.5, false);
  }

  // AQUA SLASH SWIM CENTER sign
  rrect(ctx, W / 2 - 165, 16, 330, 52, 14, C.blue, 4);
  txt(ctx, 'AQUA SLASH', W / 2, 37, 27, C.yel, 'center');
  txt(ctx, 'GLASS WORLD · SWIM CENTER', W / 2, 58, 10.5, '#ffffff', 'center', null);

  // Bunting flags
  drawBunting(ctx, 0, W, 182, t);

  // Pool interior tiled back wall & floor
  tileGrid(ctx, POOL_X, DECK_Y, POOL_R - POOL_X, FLOOR_Y - DECK_Y, 34);
  rrect(ctx, POOL_X, DECK_Y - 12, POOL_R - POOL_X, 18, 0, '#fff0bf', 3);
  tileGrid(ctx, POOL_X, FLOOR_Y, POOL_R - POOL_X, H - FLOOR_Y, 34, '#7cc8f0', '#4aa3df');
  line(ctx, POOL_X, FLOOR_Y, POOL_R, FLOOR_Y, C.navy, 3, false);

  // Left Deck & Right Edge
  tileGrid(ctx, 0, DECK_Y + 20, POOL_X, H - DECK_Y - 20, 34, '#8fd0f3', '#69b8e6');
  rrect(ctx, -4, DECK_Y, POOL_X + 6, 22, 0, C.deck, 3.5);
  // Yellow edge caution line on deck
  rrect(ctx, POOL_X - 38, DECK_Y + 2, 32, 16, 3, C.yel, 2);

  tileGrid(ctx, POOL_R, DECK_Y + 20, W - POOL_R, H - DECK_Y - 20, 34, '#8fd0f3', '#69b8e6');
  rrect(ctx, POOL_R - 2, DECK_Y, W - POOL_R + 6, 22, 0, C.deck, 3.5);

  line(ctx, POOL_X, DECK_Y, POOL_X, H, C.navy, 3.5, false);
  line(ctx, POOL_R, DECK_Y, POOL_R, H, C.navy, 3.5, false);

  // Lifebuoy on left wall for Aqua Slash branding
  drawLifebuoy(ctx, 74, 210, 20, t * 0.5);

  // Shallow depth sign
  rrect(ctx, POOL_X + 18, 304, 128, 28, 10, 'rgba(255,255,255,0.88)', 2.5);
  txt(ctx, opts?.shallowLabel || 'SHALLOW · 0.9 m', POOL_X + 82, 318, 12, C.navy, 'center', null);

  if (opts?.showToys) {
    // Floating beach ball
    ctx.save();
    ctx.translate(740, SURF_Y - 6 + Math.sin(t * 2.5) * 4);
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, TAU);
    ctx.fillStyle = '#ff6b6b';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = C.navy;
    ctx.stroke();
    ctx.restore();
  }
}

export function drawGlassLadder(ctx: CanvasRenderingContext2D, glow = false, t = 0) {
  const fx = LADDER_X;
  const bx = LADDER_X + 16;
  const top = DECK_Y - 96;
  const bot = SURF_Y + 130;
  const rungs = [268, 306, 344, 382];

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
    ctx.arc(fx + 6, 285, 48 + Math.sin(t * 4) * 4, 0, TAU);
    ctx.strokeStyle = 'rgba(255,210,63,0.9)';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

export function drawGlassWater(ctx: CanvasRenderingContext2D, t: number) {
  waterFront(ctx, POOL_X + 1, POOL_R - 1, SURF_Y, FLOOR_Y, t);
}

export function drawMeterBar(
  ctx: CanvasRenderingContext2D,
  label: string,
  value: number, // 0..1
  color = '#22c55e',
  x = 38,
  y = 205,
) {
  const hgt = 165;
  rrect(ctx, x - 18, y - 34, 54, hgt + 62, 14, 'rgba(255,255,255,0.92)', 3);
  txt(ctx, label, x + 9, y - 16, 11, C.navy, 'center', null);
  rrect(ctx, x - 2, y, 22, hgt, 10, '#e2e8f0', 2.5);
  const fh = Math.max(0, Math.min(1, value)) * (hgt - 6);
  if (fh > 2) {
    rrect(ctx, x + 1, y + hgt - 3 - fh, 16, fh, 7, color, 0);
  }
  txt(ctx, `${Math.round(value * 100)}%`, x + 9, y + hgt + 16, 12, C.navy, 'center', null);
}

export function drawProgressRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  pct: number,
  label: string,
  color = '#4ade80',
) {
  ctx.beginPath();
  ctx.arc(cx, cy, 46, -Math.PI / 2, -Math.PI / 2 + Math.max(0, Math.min(1, pct)) * TAU);
  ctx.strokeStyle = color;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.stroke();
  txt(ctx, label, cx, cy - 60, 16, '#ffffff', 'center', C.navy);
}
