import { useCallback, useEffect, useRef, useState } from 'react';
import { setSnowWindLevel, sfx, stopSnowWind, useSoundOn } from '../lib/sound';

/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  ANTARCTIC FREEZE OVERLAY — Configurable Timers & Snow Curves
 *  Self-contained, zero-dependency React + HTML5 Canvas component.
 * ═══════════════════════════════════════════════════════════════════════════
 */
export const ANTARCTIC_FREEZE_CONFIG = {
  /** Total taps needed to reach 100% opaque snow whiteout */
  maxTaps: 10,
  /** Exact wait (ms) at 100% snow whiteout before morphing into glacial ice */
  holdBeforeFreezeMs: 2000,
  /** Duration (ms) of the smooth snow -> Antarctic ice river morph */
  freezeMorphMs: 1450,
  /** Duration (ms) of the melt/shatter fade back to 0% clear screen */
  meltOutMs: 650,
  /** Percent of cracked ice required to auto-shatter back to clear */
  autoBreakPct: 52,
  /** Max live falling snowflake particles (keeps mobile locked at 60fps) */
  maxFlakes: 135,
  /** Pointer travel limit (px) to distinguish taps from scrolls/swipes */
  tapMoveThresholdPx: 14,
  /**
   * Snow accumulation curve: maps linear tap fraction (0..1) to drift intensity.
   * Try `t => t` (linear), `t => t * t` (slow start), or `t => Math.pow(t, 0.9)`.
   */
  snowCurve: (t: number) => Math.pow(Math.max(0, Math.min(1, t)), 1.0),
};

type FreezePhase = 'clear' | 'whiteout' | 'morphing' | 'frozen';

interface SurfaceBox {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
  kind: 'card' | 'button' | 'pill' | 'banner' | 'text' | 'nav';
}

interface Flake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  sway: number;
  kind: 'dot' | 'star' | 'bokeh';
}

interface IceShard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  life: number;
  max: number;
  kind: 'shard' | 'bubble';
}

interface IceFissure {
  pts: Array<{ x: number; y: number }>;
  branches: Array<Array<{ x: number; y: number }>>;
  width: number;
  alpha: number;
}

interface TrappedBubble {
  x: number;
  y: number;
  r: number;
  alpha: number;
  depth: number;
}

/** Deterministic pseudo-random helper so snow bumps stay stable across scrolls */
function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/** Scan live visible UI cards, buttons, pills, nav links & headlines */
function scanTargets(vw: number, vh: number): SurfaceBox[] {
  const seen = new Set<Element>();
  const raw: Array<{ el: Element; rect: DOMRect; kind: SurfaceBox['kind'] }> = [];

  const classify = (el: Element): SurfaceBox['kind'] => {
    const tag = el.getAttribute('data-snow-surface');
    if (tag === 'card' || tag === 'button' || tag === 'pill' || tag === 'banner' || tag === 'text' || tag === 'nav') {
      return tag;
    }
    if (el.closest('header')) return 'nav';
    if (el.tagName === 'BUTTON' || el.getAttribute('role') === 'button') return 'button';
    if (el.tagName === 'SECTION') return 'card';
    return 'pill';
  };

  const candidates = document.querySelectorAll(
    '[data-snow-surface], header button, header a, main section, button, [role="button"]'
  );

  candidates.forEach((el) => {
    if (seen.has(el)) return;
    if (el.closest('[data-snow-ignore="true"]')) return;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return;

    const rect = el.getBoundingClientRect();
    if (rect.width < 28 || rect.height < 18) return;
    if (rect.bottom < -24 || rect.top > vh + 24 || rect.right < -24 || rect.left > vw + 24) return;
    if (rect.width > vw * 0.99 && rect.height > vh * 0.9) return;

    seen.add(el);
    raw.push({ el, rect, kind: classify(el) });
  });

  // Sort large sections first, smaller buttons/pills on top
  raw.sort((a, b) => b.rect.width * b.rect.height - a.rect.width * a.rect.height);

  return raw.slice(0, 44).map(({ el, rect, kind }) => {
    const computedRadius = parseFloat(window.getComputedStyle(el).borderTopLeftRadius) || (kind === 'card' ? 24 : 14);
    return {
      x: rect.left,
      y: rect.top,
      w: rect.width,
      h: rect.height,
      r: Math.min(32, computedRadius),
      kind,
    };
  });
}

/** Draw puffy sculpted white snow cap along top border of a UI surface */
function drawSnowCap(
  ctx: CanvasRenderingContext2D,
  box: SurfaceBox,
  thickness: number,
  seed: number,
  withIcicles: boolean
) {
  const x0 = box.x + Math.min(8, box.w * 0.04);
  const x1 = box.x + box.w - Math.min(8, box.w * 0.04);
  const span = x1 - x0;
  if (span < 18) return;

  const bumps = Math.max(3, Math.min(10, Math.round(span / 46)));
  const yBase = box.y + Math.min(5, thickness * 0.35);

  ctx.save();
  // Soft cool underside shadow so snow sits physically on top of cards
  ctx.fillStyle = 'rgba(92, 145, 192, 0.32)';
  ctx.beginPath();
  ctx.moveTo(x0, yBase + 3);
  for (let i = 0; i < bumps; i++) {
    const bx = x0 + (i / bumps) * span;
    const nw = span / bumps;
    const bh = thickness * (0.55 + hash(seed + i * 3.1) * 0.65);
    ctx.quadraticCurveTo(bx + nw * 0.5, yBase - bh + 2, bx + nw, yBase + 4);
  }
  ctx.lineTo(x1, yBase + 7);
  ctx.quadraticCurveTo(x0 + span * 0.5, yBase + 10, x0, yBase + 6);
  ctx.closePath();
  ctx.fill();

  // Main powdery white snow mound
  const grad = ctx.createLinearGradient(0, yBase - thickness * 1.15, 0, yBase + 6);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.65, '#f0f8ff');
  grad.addColorStop(1, '#cde6f7');
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.moveTo(x0 - 3, yBase + 2);
  for (let i = 0; i < bumps; i++) {
    const bx = x0 + (i / bumps) * span;
    const nw = span / bumps;
    const bh = thickness * (0.62 + hash(seed + i * 3.1) * 0.68);
    ctx.quadraticCurveTo(bx + nw * 0.5, yBase - bh, bx + nw, yBase + (hash(seed + i * 7.4) - 0.3) * 4);
  }
  ctx.lineTo(x1 + 3, yBase + 3);
  ctx.quadraticCurveTo(x0 + span * 0.5, yBase + 6.5, x0 - 3, yBase + 2);
  ctx.closePath();
  ctx.fill();

  // Subtle sunlit top highlight stroke
  ctx.strokeStyle = 'rgba(255,255,255,0.96)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Delicate translucent icicles (Taps 3+)
  if (withIcicles && span > 50) {
    const icicleCount = Math.max(2, Math.min(7, Math.floor(span / 68)));
    for (let i = 0; i < icicleCount; i++) {
      const ix = x0 + span * (0.1 + (i / Math.max(1, icicleCount - 1)) * 0.8) + (hash(seed + i * 9) - 0.5) * 14;
      const iw = 3.2 + hash(seed + i * 5.2) * 3.2;
      const ih = thickness * (0.9 + hash(seed + i * 11.7) * 1.15);
      const ig = ctx.createLinearGradient(ix, yBase, ix, yBase + ih);
      ig.addColorStop(0, 'rgba(240, 250, 255, 0.96)');
      ig.addColorStop(0.55, 'rgba(186, 230, 253, 0.78)');
      ig.addColorStop(1, 'rgba(255, 255, 255, 0.25)');
      ctx.fillStyle = ig;
      ctx.beginPath();
      ctx.moveTo(ix - iw, yBase + 2);
      ctx.lineTo(ix + iw, yBase + 2);
      ctx.lineTo(ix, yBase + 3 + ih);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Paint Stages 1..9 (10%..90%) or Tap 10 (100% Whiteout with embossed UI silhouettes) */
function paintSnowStage(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  taps: number,
  boxes: SurfaceBox[],
  isWhiteout: boolean
) {
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, w, h);

  if (taps <= 0 && !isWhiteout) {
    ctx.restore();
    return;
  }

  // ── TAP 10: 100% PACKED SNOW WHITEOUT WITH RAISED UI SILHOUETTES (Image 5) ──
  if (isWhiteout) {
    const bg = ctx.createLinearGradient(0, 0, w * 0.4, h);
    bg.addColorStop(0, '#f2f8fd');
    bg.addColorStop(0.35, '#e2eff8');
    bg.addColorStop(0.7, '#eef6fc');
    bg.addColorStop(1, '#dcebf6');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle wind-swept snow contour ridges across the whole screen
    for (let i = 0; i < 8; i++) {
      const y = (i / 7) * h;
      const g = ctx.createLinearGradient(0, y - 38, 0, y + 48);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.45, 'rgba(255,255,255,0.55)');
      g.addColorStop(0.75, 'rgba(168,200,226,0.22)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, y - 38);
      for (let x = 0; x <= w; x += Math.max(40, w / 10)) {
        ctx.lineTo(x, y + Math.sin(x * 0.008 + i * 1.4) * 24);
      }
      ctx.lineTo(w, y + 52);
      ctx.lineTo(0, y + 52);
      ctx.closePath();
      ctx.fill();
    }

    // Raised 3D embossed snow silhouettes matching every real UI card/button/pill underneath!
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      const pad = b.kind === 'card' ? 6 : 3;
      const sx = b.x - pad;
      const sy = b.y - pad;
      const sw = b.w + pad * 2;
      const sh = b.h + pad * 2;
      const depth = b.kind === 'card' ? 9 : b.kind === 'text' ? 5 : 7;

      // Cool blue bottom-right snow cast shadow
      ctx.save();
      ctx.fillStyle = 'rgba(146, 180, 210, 0.42)';
      roundRectPath(ctx, sx + depth * 0.55, sy + depth * 0.9, sw, sh, b.r + pad);
      ctx.fill();

      // Sunlit white top-left highlight edge
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      roundRectPath(ctx, sx - depth * 0.35, sy - depth * 0.45, sw, sh, b.r + pad);
      ctx.fill();

      // Soft pillowy snow mound surface
      const mg = ctx.createLinearGradient(sx, sy, sx + sw * 0.4, sy + sh);
      mg.addColorStop(0, '#fcfdff');
      mg.addColorStop(0.55, '#eef6fc');
      mg.addColorStop(1, '#dcebf6');
      ctx.fillStyle = mg;
      roundRectPath(ctx, sx, sy, sw, sh, b.r + pad * 0.6);
      ctx.fill();
      ctx.restore();
    }

    // Fine sparkling powdery grain across the whole whiteout
    const specks = Math.min(850, Math.round((w * h) / 1100));
    for (let i = 0; i < specks; i++) {
      const px = hash(i * 1.37) * w;
      const py = hash(i * 2.91) * h;
      const pr = 0.6 + hash(i * 4.13) * 1.8;
      ctx.fillStyle =
        i % 3 === 0 ? 'rgba(255,255,255,0.92)' : 'rgba(170,202,228,0.22)';
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // ── TAPS 1–9: PROGRESSIVE 10% -> 90% BUILDUP (Images 1–4) ──
  const t = ANTARCTIC_FREEZE_CONFIG.snowCurve(taps / ANTARCTIC_FREEZE_CONFIG.maxTaps);

  // Taps 4–9: Frost & billowing snowbanks creeping inward from ALL 4 edges & bottom!
  if (taps >= 4) {
    const edgeIntensity = Math.min(1, (taps - 3) / 6); // 0.16 at tap 4 -> 1.0 at tap 9

    // Frosted card halos encasing all 4 sides of main UI cards (Images 3 & 4)
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (b.kind !== 'card' && b.kind !== 'banner' && b.kind !== 'button') continue;
      const halo = 8 + edgeIntensity * (b.kind === 'card' ? 28 : 14);
      ctx.save();
      roundRectPath(ctx, b.x - halo * 0.35, b.y - halo * 0.35, b.w + halo * 0.7, b.h + halo * 0.7, b.r + halo * 0.35);
      ctx.strokeStyle = `rgba(232, 245, 255, ${(0.28 + edgeIntensity * 0.56).toFixed(3)})`;
      ctx.lineWidth = halo * 0.9;
      ctx.stroke();

      // Inner icy blue frost feather along card border
      roundRectPath(ctx, b.x + 2, b.y + 2, b.w - 4, b.h - 4, Math.max(8, b.r - 2));
      ctx.strokeStyle = `rgba(186, 226, 252, ${(0.2 + edgeIntensity * 0.38).toFixed(3)})`;
      ctx.lineWidth = 4 + edgeIntensity * 12;
      ctx.stroke();
      ctx.restore();
    }

    // Thick billowing snowdrifts creeping from outer LEFT, RIGHT, TOP & BOTTOM screen edges
    const sideDepth = w * (0.04 + edgeIntensity * 0.24);
    const botDepth = h * (0.05 + edgeIntensity * 0.32);
    const topDepth = h * (0.03 + edgeIntensity * 0.18);

    const drawBankPuffs = (count: number, fn: (i: number) => { x: number; y: number; r: number }) => {
      for (let i = 0; i < count; i++) {
        const { x, y, r } = fn(i);
        const g = ctx.createRadialGradient(x, y - r * 0.18, r * 0.1, x, y, r);
        g.addColorStop(0, `rgba(255, 255, 255, ${(0.88 + edgeIntensity * 0.12).toFixed(3)})`);
        g.addColorStop(0.62, `rgba(224, 241, 254, ${(0.62 + edgeIntensity * 0.28).toFixed(3)})`);
        g.addColorStop(1, 'rgba(224, 241, 254, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    // Left & right side snow walls
    drawBankPuffs(14 + taps * 2, (i) => {
      const left = i % 2 === 0;
      const py = hash(i * 4.7 + 2) * h;
      const r = sideDepth * (0.85 + hash(i * 6.3) * 0.72);
      const px = left ? r * 0.18 - 14 : w - r * 0.18 + 14;
      return { x: px, y: py, r };
    });

    // Bottom deep snowbank
    drawBankPuffs(14 + taps * 2, (i) => {
      const px = hash(i * 5.9 + 1) * w;
      const r = botDepth * (0.7 + hash(i * 3.8) * 0.68);
      const py = h - r * 0.22 + 12;
      return { x: px, y: py, r };
    });

    // Top frost & snow shelf
    drawBankPuffs(10 + taps, (i) => {
      const px = hash(i * 7.1 + 3) * w;
      const r = topDepth * (0.72 + hash(i * 2.9) * 0.65);
      const py = r * 0.18 - 16;
      return { x: px, y: py, r };
    });

    // At Taps 7–9, carve clean soft readability windows right over main buttons & headlines (Image 4!)
    if (taps >= 7) {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      for (const b of boxes) {
        if (b.kind === 'button' || b.kind === 'text' || b.kind === 'banner') {
          const cx = b.x + b.w / 2;
          const cy = b.y + b.h / 2;
          const rw = b.w * 0.54;
          const rh = b.h * 0.68;
          const g = ctx.createRadialGradient(cx, cy, Math.min(rw, rh) * 0.25, cx, cy, Math.max(rw, rh) * 1.05);
          g.addColorStop(0, 'rgba(0,0,0,0.92)');
          g.addColorStop(0.65, 'rgba(0,0,0,0.68)');
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rw * 1.05, rh * 1.05, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  // Light corner frost vignette from Tap 3 onward
  if (taps >= 3) {
    const vigA = Math.min(0.45, (taps - 2) * 0.065);
    const vig = ctx.createRadialGradient(
      w / 2,
      h / 2,
      Math.min(w, h) * 0.34,
      w / 2,
      h / 2,
      Math.hypot(w, h) * 0.58
    );
    vig.addColorStop(0, 'rgba(255,255,255,0)');
    vig.addColorStop(1, `rgba(218, 240, 255, ${vigA.toFixed(3)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  // Sculpted top snow caps (and icicles at Taps 3+) hugging every live UI card/button/nav pill!
  const withIcicles = taps >= 3;
  const baseThickness = 6 + t * 18;
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (b.kind === 'text') continue;
    const mul = b.kind === 'card' ? 1.15 : b.kind === 'banner' ? 1.05 : b.kind === 'nav' ? 0.62 : 0.85;
    drawSnowCap(ctx, b, Math.min(22, baseThickness * mul), i * 17.3 + 1, withIcicles && b.kind !== 'pill');
  }

  ctx.restore();
}

/** Generate deep organic Antarctic fracture cracks */
function createIceFissures(w: number, h: number): IceFissure[] {
  const list: IceFissure[] = [];
  for (let i = 0; i < 8; i++) {
    const fromEdge = i % 2 === 0;
    let x = fromEdge ? (i % 4 === 0 ? -12 : w + 12) : w * (0.15 + Math.random() * 0.7);
    let y = fromEdge ? Math.random() * h : i % 4 === 1 ? -12 : h + 12;
    let ang = fromEdge
      ? i % 4 === 0
        ? (Math.random() - 0.5) * 1.1
        : Math.PI + (Math.random() - 0.5) * 1.1
      : i % 4 === 1
        ? Math.PI * 0.5 + (Math.random() - 0.5) * 0.8
        : -Math.PI * 0.5 + (Math.random() - 0.5) * 0.8;

    const pts = [{ x, y }];
    const branches: Array<Array<{ x: number; y: number }>> = [];
    const segs = 10 + Math.floor(Math.random() * 6);
    for (let s = 0; s < segs; s++) {
      ang += (Math.random() - 0.5) * 0.44;
      x += Math.cos(ang) * (54 + Math.random() * 84);
      y += Math.sin(ang) * (54 + Math.random() * 84);
      pts.push({ x, y });
      if (Math.random() < 0.45) {
        let bx = x;
        let by = y;
        let bang = ang + (Math.random() < 0.5 ? 1 : -1) * (0.45 + Math.random() * 0.7);
        const bp = [{ x: bx, y: by }];
        for (let k = 0; k < 2 + Math.floor(Math.random() * 3); k++) {
          bang += (Math.random() - 0.5) * 0.35;
          bx += Math.cos(bang) * (28 + Math.random() * 44);
          by += Math.sin(bang) * (28 + Math.random() * 44);
          bp.push({ x: bx, y: by });
        }
        branches.push(bp);
      }
    }
    list.push({
      pts,
      branches,
      width: 1.1 + Math.random() * 1.5,
      alpha: 0.5 + Math.random() * 0.36,
    });
  }
  return list;
}

/** Generate clusters of frozen white air bubbles trapped inside glacial river ice */
function createIceBubbles(w: number, h: number): TrappedBubble[] {
  const out: TrappedBubble[] = [];
  const clusters = Math.max(9, Math.round((w * h) / 62000));
  for (let c = 0; c < clusters; c++) {
    const cx = Math.random() * w;
    const cy = Math.random() * h;
    const count = 5 + Math.floor(Math.random() * 7);
    for (let j = 0; j < count; j++) {
      const spread = 12 + j * 8;
      out.push({
        x: cx + (Math.random() - 0.5) * spread * 2.1,
        y: cy + (Math.random() - 0.5) * spread * 1.8,
        r: 1.4 + Math.random() * (j < 2 ? 6.8 : 3.8),
        alpha: 0.3 + (1 - j / count) * 0.52,
        depth: j / count,
      });
    }
  }
  return out;
}

/** Paint the crystal-clear deep sapphire/glacial blue Antarctic Ice River slab (Image 6!) */
function paintAntarcticIceRiver(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  fissures: IceFissure[],
  bubbles: TrappedBubble[]
) {
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, w, h);

  // 1) Crystal-clear deep sapphire / glacial blue translucent river sheet
  const bg = ctx.createLinearGradient(0, 0, w * 0.5, h);
  bg.addColorStop(0, 'rgba(130, 210, 252, 0.28)');
  bg.addColorStop(0.28, 'rgba(28, 128, 202, 0.16)');
  bg.addColorStop(0.62, 'rgba(12, 88, 162, 0.20)');
  bg.addColorStop(1, 'rgba(8, 62, 130, 0.32)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 2) Thick frosty glacial blue edge vignette framing the submerged Home Screen
  const rim = ctx.createRadialGradient(
    w / 2,
    h / 2,
    Math.min(w, h) * 0.25,
    w / 2,
    h / 2,
    Math.hypot(w, h) * 0.56
  );
  rim.addColorStop(0, 'rgba(255,255,255,0)');
  rim.addColorStop(0.66, 'rgba(180, 228, 255, 0.16)');
  rim.addColorStop(1, 'rgba(218, 244, 255, 0.62)');
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, w, h);

  // 3) Sculptural feathery glacial ice ridges & crystalline drift sheets along the edges (zero hard round tubes)
  const drawGlacialDrift = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    rot: number,
    alpha: number
  ) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.scale(1, ry / Math.max(1, rx));
    const g = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
    g.addColorStop(0, `rgba(240, 251, 255, ${(alpha * 0.92).toFixed(3)})`);
    g.addColorStop(0.32, `rgba(176, 226, 255, ${(alpha * 0.56).toFixed(3)})`);
    g.addColorStop(0.68, `rgba(38, 146, 218, ${(alpha * 0.22).toFixed(3)})`);
    g.addColorStop(1, 'rgba(38, 146, 218, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Layered flowing ice banks sweeping gracefully along left/right/corner borders
  drawGlacialDrift(-w * 0.03, h * 0.22, w * 0.22, h * 0.34, -0.35, 0.55);
  drawGlacialDrift(w * 0.02, h * 0.84, w * 0.28, h * 0.26, 0.28, 0.62);
  drawGlacialDrift(w * 1.03, h * 0.18, w * 0.22, h * 0.32, 0.32, 0.55);
  drawGlacialDrift(w * 0.98, h * 0.82, w * 0.28, h * 0.28, -0.26, 0.62);
  drawGlacialDrift(w * 0.5, -h * 0.05, w * 0.42, h * 0.16, 0, 0.46);
  drawGlacialDrift(w * 0.5, h * 1.05, w * 0.45, h * 0.18, 0, 0.52);

  // Delicate tapered glacial shear-veins inside the border ice (varying opacity, crisp wispy tips)
  const drawShearVein = (
    x0: number,
    y0: number,
    cx: number,
    cy: number,
    x1: number,
    y1: number,
    maxW: number
  ) => {
    ctx.save();
    for (let pass = 0; pass < 3; pass++) {
      ctx.beginPath();
      const segs = 28;
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const inv = 1 - u;
        const px = inv * inv * x0 + 2 * inv * u * cx + u * u * x1;
        const py = inv * inv * y0 + 2 * inv * u * cy + u * u * y1;
        const taper = Math.sin(u * Math.PI);
        const wHere = maxW * (pass === 0 ? 1.8 : pass === 1 ? 0.9 : 0.32) * taper;
        if (i === 0) ctx.moveTo(px, py);
        else {
          ctx.strokeStyle =
            pass === 0
              ? `rgba(10, 72, 136, ${(0.18 * taper).toFixed(3)})`
              : pass === 1
                ? `rgba(210, 244, 255, ${(0.34 * taper).toFixed(3)})`
                : `rgba(255, 255, 255, ${(0.72 * taper).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.4, wHere);
          ctx.lineTo(px, py);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(px, py);
        }
      }
    }
    ctx.restore();
  };

  drawShearVein(-10, h * 0.06, w * 0.16, h * 0.32, w * 0.08, h * 0.72, 5.5);
  drawShearVein(w + 10, h * 0.05, w * 0.84, h * 0.34, w * 0.92, h * 0.74, 5.5);
  drawShearVein(w * 0.08, -10, w * 0.36, h * 0.1, w * 0.68, h * 0.04, 4.0);
  drawShearVein(w * 0.06, h + 10, w * 0.34, h * 0.86, w * 0.64, h + 10, 4.5);
  drawShearVein(w * 0.94, h + 10, w * 0.72, h * 0.82, w * 0.56, h + 8, 4.5);

  // 4) Glossy diagonal ice slab light reflections
  const glare = ctx.createLinearGradient(0, 0, w * 0.9, h * 0.7);
  glare.addColorStop(0, 'rgba(255,255,255,0.28)');
  glare.addColorStop(0.24, 'rgba(255,255,255,0.03)');
  glare.addColorStop(0.48, 'rgba(224,247,255,0.18)');
  glare.addColorStop(0.7, 'rgba(255,255,255,0.02)');
  glare.addColorStop(1, 'rgba(255,255,255,0.16)');
  ctx.fillStyle = glare;
  ctx.fillRect(0, 0, w, h);

  // 5) Trapped white air bubbles suspended inside the frozen river
  for (const b of bubbles) {
    ctx.save();
    ctx.globalAlpha = b.alpha;
    const bg2 = ctx.createRadialGradient(b.x - b.r * 0.25, b.y - b.r * 0.25, 0, b.x, b.y, b.r);
    bg2.addColorStop(0, 'rgba(255,255,255,0.96)');
    bg2.addColorStop(0.6, b.depth < 0.45 ? 'rgba(224,247,255,0.68)' : 'rgba(125,211,252,0.42)');
    bg2.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = bg2;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 6) Deep organic glacial fracture cracks (shadow + bright crystal highlight)
  const strokePts = (pts: Array<{ x: number; y: number }>, ox: number, oy: number) => {
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x + ox, p.y + oy) : ctx.lineTo(p.x + ox, p.y + oy)));
    ctx.stroke();
  };

  for (const f of fissures) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = `rgba(6, 56, 118, ${(f.alpha * 0.48).toFixed(3)})`;
    ctx.lineWidth = f.width + 1.8;
    strokePts(f.pts, 2, 2.5);
    f.branches.forEach((bp) => {
      ctx.lineWidth = f.width * 0.8 + 1.2;
      strokePts(bp, 1.6, 2);
    });

    ctx.strokeStyle = `rgba(255, 255, 255, ${f.alpha.toFixed(3)})`;
    ctx.lineWidth = f.width;
    strokePts(f.pts, 0, 0);
    f.branches.forEach((bp) => {
      ctx.lineWidth = f.width * 0.65;
      strokePts(bp, 0, 0);
    });
    ctx.restore();
  }

  ctx.restore();
}

export function AntarcticFreezeOverlay({
  onPhaseChange,
}: {
  onPhaseChange?: (phase: FreezePhase, taps: number) => void;
}) {
  const snowCanvasRef = useRef<HTMLCanvasElement>(null);
  const iceCanvasRef = useRef<HTMLCanvasElement>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement>(null);

  const [taps, setTaps] = useState(0);
  const [phase, setPhase] = useState<FreezePhase>('clear');
  const soundOn = useSoundOn();
  const [holdSecs, setHoldSecs] = useState((ANTARCTIC_FREEZE_CONFIG.holdBeforeFreezeMs / 1000).toFixed(1));
  const [brokenPct, setBrokenPct] = useState(0);
  const [meltingOut, setMeltingOut] = useState(false);

  const tapsRef = useRef(0);
  const phaseRef = useRef<FreezePhase>('clear');
  const phaseStartRef = useRef(0);
  const boxesRef = useRef<SurfaceBox[]>([]);
  const flakesRef = useRef<Flake[]>([]);
  const shardsRef = useRef<IceShard[]>([]);
  const fissuresRef = useRef<IceFissure[]>([]);
  const bubblesRef = useRef<TrappedBubble[]>([]);
  const gridRef = useRef<Uint8Array>(new Uint8Array(18 * 12));
  const sizeRef = useRef({ w: 0, h: 0 });
  const rafRef = useRef<number | null>(null);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const isSwipingIceRef = useRef(false);
  const lastSwipeRef = useRef<{ x: number; y: number } | null>(null);
  const meltingOutRef = useRef(false);

  const syncPhase = useCallback(
    (nextPhase: FreezePhase, nextTaps: number) => {
      phaseRef.current = nextPhase;
      tapsRef.current = nextTaps;
      setPhase(nextPhase);
      setTaps(nextTaps);
      onPhaseChange?.(nextPhase, nextTaps);
    },
    [onPhaseChange]
  );

  const redrawSnow = useCallback(() => {
    const canvas = snowCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const { w, h } = sizeRef.current;
    if (w <= 0 || h <= 0) return;
    boxesRef.current = scanTargets(w, h);
    paintSnowStage(
      ctx,
      w,
      h,
      tapsRef.current,
      boxesRef.current,
      phaseRef.current === 'whiteout' || phaseRef.current === 'morphing'
    );
  }, []);

  const prepareIceCanvas = useCallback(() => {
    const canvas = iceCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const { w, h } = sizeRef.current;
    if (w <= 0 || h <= 0) return;
    fissuresRef.current = createIceFissures(w, h);
    bubblesRef.current = createIceBubbles(w, h);
    gridRef.current.fill(0);
    setBrokenPct(0);
    paintAntarcticIceRiver(ctx, w, h, fissuresRef.current, bubblesRef.current);
  }, []);

  const triggerWhiteoutNow = useCallback(() => {
    if (phaseRef.current !== 'clear') return;
    const { w, h } = sizeRef.current;
    boxesRef.current = scanTargets(w, h);
    phaseStartRef.current = performance.now();
    meltingOutRef.current = false;
    setMeltingOut(false);
    setHoldSecs((ANTARCTIC_FREEZE_CONFIG.holdBeforeFreezeMs / 1000).toFixed(1));
    syncPhase('whiteout', ANTARCTIC_FREEZE_CONFIG.maxTaps);

    // Immediately render 100% opaque packed white snow + embossed card/button silhouettes
    sfx.snowWhiteout();
    const sCtx = snowCanvasRef.current?.getContext('2d');
    if (sCtx && w > 0 && h > 0) {
      paintSnowStage(sCtx, w, h, ANTARCTIC_FREEZE_CONFIG.maxTaps, boxesRef.current, true);
    }
    prepareIceCanvas();
  }, [prepareIceCanvas, syncPhase]);

  const resetAll = useCallback(() => {
    if (meltingOutRef.current) return;
    meltingOutRef.current = true;
    setMeltingOut(true);

    const { w, h } = sizeRef.current;
    stopSnowWind();
    if (phaseRef.current === 'frozen' || phaseRef.current === 'morphing') {
      sfx.iceShatter();
      for (let i = 0; i < 60; i++) {
        shardsRef.current.push({
          x: Math.random() * w,
          y: Math.random() * h * 0.78,
          vx: (Math.random() - 0.5) * 145,
          vy: -55 + Math.random() * 130,
          size: 3.5 + Math.random() * 8.5,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 8,
          life: 0.6 + Math.random() * 0.5,
          max: 1.1,
          kind: i % 3 === 0 ? 'bubble' : 'shard',
        });
      }
    }

    window.setTimeout(() => {
      meltingOutRef.current = false;
      setMeltingOut(false);
      setBrokenPct(0);
      gridRef.current.fill(0);
      flakesRef.current = [];
      const sCtx = snowCanvasRef.current?.getContext('2d');
      const iCtx = iceCanvasRef.current?.getContext('2d');
      sCtx?.clearRect(0, 0, w, h);
      iCtx?.clearRect(0, 0, w, h);
      syncPhase('clear', 0);
    }, phaseRef.current === 'clear' ? 40 : ANTARCTIC_FREEZE_CONFIG.meltOutMs);
  }, [syncPhase]);

  const crackIceAt = useCallback(
    (clientX: number, clientY: number, isDrag = false) => {
      if (meltingOutRef.current || phaseRef.current !== 'frozen') return;
      const canvas = iceCanvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx) return;

      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const { w, h } = sizeRef.current;
      const baseR = isDrag ? 48 : Math.max(72, Math.min(118, Math.min(w, h) * 0.145));

      // Radiating fracture lines around tap point
      sfx.iceCrack(isDrag);
      if (!isDrag) {
        ctx.save();
        ctx.globalCompositeOperation = 'source-atop';
        ctx.strokeStyle = 'rgba(255,255,255,0.92)';
        for (let i = 0; i < 7; i++) {
          const ang = (i / 7) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
          const len = baseR * (1.2 + Math.random() * 0.9);
          ctx.lineWidth = 1.2 + Math.random() * 1.1;
          ctx.beginPath();
          let cx = x + Math.cos(ang) * (baseR * 0.6);
          let cy = y + Math.sin(ang) * (baseR * 0.6);
          ctx.moveTo(cx, cy);
          for (let j = 1; j <= 3; j++) {
            const d = (len / 3) * j;
            const jitter = (Math.random() - 0.5) * 18;
            cx = x + Math.cos(ang) * d + Math.cos(ang + Math.PI / 2) * jitter;
            cy = y + Math.sin(ang) * d + Math.sin(ang + Math.PI / 2) * jitter;
            ctx.lineTo(cx, cy);
          }
          ctx.stroke();
        }
        ctx.restore();
      }

      // Punch jagged opening through the Antarctic ice river slab
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      const verts = isDrag ? 10 : 14;
      for (let i = 0; i <= verts; i++) {
        const ang = (i / verts) * Math.PI * 2;
        const jag = isDrag ? 0.88 + Math.random() * 0.24 : 0.74 + Math.random() * 0.44;
        const px = x + Math.cos(ang) * baseR * jag;
        const py = y + Math.sin(ang) * baseR * jag;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = '#000';
      ctx.fill();
      ctx.restore();

      // Frosty shattered edge rim
      if (!isDrag) {
        ctx.save();
        ctx.globalCompositeOperation = 'source-atop';
        ctx.strokeStyle = 'rgba(255,255,255,0.92)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(x, y, baseR * 0.94, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Flying triangular shards & bubbles
      const count = isDrag ? 5 : 18;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const sp = (isDrag ? 45 : 90) + Math.random() * (isDrag ? 85 : 190);
        shardsRef.current.push({
          x: x + Math.cos(ang) * (baseR * 0.3),
          y: y + Math.sin(ang) * (baseR * 0.3),
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp - (isDrag ? 20 : 90),
          size: isDrag ? 3 + Math.random() * 4 : 4 + Math.random() * 8,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 9,
          life: 0.48 + Math.random() * 0.42,
          max: 0.9,
          kind: i % 4 === 0 ? 'bubble' : 'shard',
        });
      }

      // Lightweight cleared percentage tracker
      const grid = gridRef.current;
      let cleared = 0;
      for (let gy = 0; gy < 12; gy++) {
        for (let gx = 0; gx < 18; gx++) {
          const idx = gy * 18 + gx;
          if (!grid[idx]) {
            const cx = ((gx + 0.5) / 18) * w;
            const cy = ((gy + 0.5) / 12) * h;
            if (Math.hypot(cx - x, cy - y) <= baseR * 0.92) grid[idx] = 1;
          }
          if (grid[idx]) cleared++;
        }
      }
      const nextPct = Math.round((cleared / (18 * 12)) * 100);
      setBrokenPct(nextPct);
      if (nextPct >= ANTARCTIC_FREEZE_CONFIG.autoBreakPct) {
        resetAll();
      }
    },
    [resetAll]
  );

  // Global event bridge so external hero "Freeze" button can trigger whiteout cleanly
  useEffect(() => {
    const onExternalFreeze = () => triggerWhiteoutNow();
    window.addEventListener('aqua-trigger-freeze', onExternalFreeze);
    return () => window.removeEventListener('aqua-trigger-freeze', onExternalFreeze);
  }, [triggerWhiteoutNow]);

  // Global tap listener during Taps 1–9 (leaves normal clicks/scrolls completely unblocked!)
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (phaseRef.current !== 'clear') return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-snow-ignore="true"], input, textarea, select')) return;
      pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
    };

    const onUp = (e: PointerEvent) => {
      if (phaseRef.current !== 'clear') return;
      const start = pointerDownPosRef.current;
      pointerDownPosRef.current = null;
      if (!start) return;
      const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y);
      if (moved > ANTARCTIC_FREEZE_CONFIG.tapMoveThresholdPx) return; // ignore scroll/swipe!

      const next = tapsRef.current + 1;
      if (next >= ANTARCTIC_FREEZE_CONFIG.maxTaps) {
        triggerWhiteoutNow();
      } else {
        sfx.snowTap(next / ANTARCTIC_FREEZE_CONFIG.maxTaps);
        syncPhase('clear', next);
        // Spawn a crisp burst of falling snowflakes at tap point
        const burst = Math.min(20, 8 + next * 2);
        for (let i = 0; i < burst; i++) {
          flakesRef.current.push({
            x: e.clientX + (Math.random() - 0.5) * 90,
            y: Math.max(-10, e.clientY - Math.random() * 45),
            vx: (Math.random() - 0.5) * 65,
            vy: 42 + Math.random() * 95,
            size: 2.2 + Math.random() * 4.5,
            alpha: 0.72 + Math.random() * 0.28,
            phase: Math.random() * Math.PI * 2,
            sway: 16 + Math.random() * 28,
            kind: i % 4 === 0 ? 'star' : i % 3 === 0 ? 'bokeh' : 'dot',
          });
        }
        window.requestAnimationFrame(() => redrawSnow());
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && (phaseRef.current !== 'clear' || tapsRef.current > 0)) {
        resetAll();
      }
    };

    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('pointerup', onUp, true);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('pointerup', onUp, true);
      window.removeEventListener('keydown', onKey);
    };
  }, [redrawSnow, resetAll, syncPhase, triggerWhiteoutNow]);

  // Canvas sizing, throttled scroll tracking & 60fps FX loop
  useEffect(() => {
    const syncSize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      sizeRef.current = { w, h };
      const dpr = Math.min(2, window.devicePixelRatio || 1);

      [snowCanvasRef.current, iceCanvasRef.current, fxCanvasRef.current].forEach((c) => {
        if (!c) return;
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
        c.getContext('2d')?.setTransform(dpr, 0, 0, dpr, 0, 0);
      });

      redrawSnow();
      if (phaseRef.current === 'frozen' || phaseRef.current === 'morphing') {
        prepareIceCanvas();
      }
    };

    let scrollTimer: number | null = null;
    const onScroll = () => {
      if (tapsRef.current <= 0 || phaseRef.current === 'frozen') return;
      if (scrollTimer !== null) return;
      scrollTimer = window.setTimeout(() => {
        scrollTimer = null;
        redrawSnow();
      }, 65);
    };

    syncSize();
    window.addEventListener('resize', syncSize);
    window.addEventListener('scroll', onScroll, { passive: true });

    let lastTs = performance.now();
    let lastLabel = '';

    const tick = (ts: number) => {
      const fx = fxCanvasRef.current;
      const fCtx = fx?.getContext('2d');
      const sCanvas = snowCanvasRef.current;
      const iCanvas = iceCanvasRef.current;
      if (!fx || !fCtx || !sCanvas || !iCanvas) return;

      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      const { w, h } = sizeRef.current;
      fCtx.clearRect(0, 0, w, h);

      const curPhase = phaseRef.current;
      const curTaps = tapsRef.current;

      // ── Exact 2-second hold at 100% packed snow whiteout ──
      if (curPhase === 'whiteout') {
        const elapsed = ts - phaseStartRef.current;
        const remain = Math.max(0, (ANTARCTIC_FREEZE_CONFIG.holdBeforeFreezeMs - elapsed) / 1000);
        const label = remain.toFixed(1);
        if (label !== lastLabel) {
          lastLabel = label;
          setHoldSecs(label);
        }
        sCanvas.style.opacity = '1';
        iCanvas.style.opacity = '0';

        if (elapsed >= ANTARCTIC_FREEZE_CONFIG.holdBeforeFreezeMs) {
          phaseStartRef.current = ts;
          stopSnowWind();
          sfx.iceFreeze();
          syncPhase('morphing', ANTARCTIC_FREEZE_CONFIG.maxTaps);
        }
      }

      // ── Smooth morph: 100% white snow -> crystal-clear Antarctic ice river ──
      else if (curPhase === 'morphing') {
        const p = Math.min(1, (ts - phaseStartRef.current) / ANTARCTIC_FREEZE_CONFIG.freezeMorphMs);
        const ease = p * p * (3 - 2 * p);
        sCanvas.style.opacity = String(1 - ease);
        iCanvas.style.opacity = String(ease);

        // Moving glacial freeze wave sheen
        const waveY = h * ease;
        const wg = fCtx.createLinearGradient(0, waveY - 60, 0, waveY + 60);
        wg.addColorStop(0, 'rgba(125, 211, 252, 0)');
        wg.addColorStop(0.5, `rgba(224, 247, 255, ${(Math.sin(p * Math.PI) * 0.65).toFixed(3)})`);
        wg.addColorStop(1, 'rgba(125, 211, 252, 0)');
        fCtx.fillStyle = wg;
        fCtx.fillRect(0, waveY - 60, w, 120);

        if (p >= 1) {
          sCanvas.style.opacity = '0';
          iCanvas.style.opacity = '1';
          syncPhase('frozen', ANTARCTIC_FREEZE_CONFIG.maxTaps);
        }
      } else if (curPhase === 'frozen') {
        sCanvas.style.opacity = '0';
        iCanvas.style.opacity = '1';
      } else {
        sCanvas.style.opacity = '1';
        iCanvas.style.opacity = '0';
      }

      // ── Ambient 60fps snowfall during Taps 1–10 whiteout ──
      if (curTaps > 0 && (curPhase === 'clear' || curPhase === 'whiteout')) {
        const desired = Math.min(
          ANTARCTIC_FREEZE_CONFIG.maxFlakes,
          curPhase === 'whiteout' ? 115 : 14 + curTaps * 12
        );
        const flakes = flakesRef.current;
        while (flakes.length < desired) {
          const r = Math.random();
          flakes.push({
            x: Math.random() * w,
            y: Math.random() * -40,
            vx: -18 + Math.random() * 36,
            vy: 42 + Math.random() * (68 + curTaps * 8),
            size: r < 0.25 ? 5 + Math.random() * 6.5 : 1.8 + Math.random() * 3.2,
            alpha: r < 0.25 ? 0.34 + Math.random() * 0.28 : 0.72 + Math.random() * 0.26,
            phase: Math.random() * Math.PI * 2,
            sway: 14 + Math.random() * 26,
            kind: r < 0.25 ? 'bokeh' : r < 0.44 ? 'star' : 'dot',
          });
        }
        if (flakes.length > desired + 24) flakes.length = desired + 24;

        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i];
          f.phase += dt * 1.5;
          f.x += (f.vx + Math.sin(f.phase) * f.sway) * dt;
          f.y += f.vy * dt;
          if (f.y > h + 20) {
            f.y = -18;
            f.x = Math.random() * w;
          }
          if (f.x < -30) f.x = w + 30;
          if (f.x > w + 30) f.x = -30;

          fCtx.save();
          fCtx.globalAlpha = f.alpha;
          if (f.kind === 'bokeh') {
            fCtx.fillStyle = 'rgba(225, 244, 255, 0.46)';
            fCtx.beginPath();
            fCtx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
            fCtx.fill();
            fCtx.fillStyle = 'rgba(255, 255, 255, 0.88)';
            fCtx.beginPath();
            fCtx.arc(f.x, f.y, f.size * 0.45, 0, Math.PI * 2);
            fCtx.fill();
          } else if (f.kind === 'star') {
            fCtx.strokeStyle = '#ffffff';
            fCtx.lineWidth = 1.1;
            fCtx.translate(f.x, f.y);
            fCtx.rotate(f.phase * 0.4);
            fCtx.beginPath();
            for (let k = 0; k < 6; k++) {
              const a = (k * Math.PI) / 3;
              fCtx.moveTo(0, 0);
              fCtx.lineTo(Math.cos(a) * f.size, Math.sin(a) * f.size);
            }
            fCtx.stroke();
          } else {
            fCtx.fillStyle = '#ffffff';
            fCtx.beginPath();
            fCtx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
            fCtx.fill();
          }
          fCtx.restore();
        }
      }

      // ── Subtle underwater light refraction caustics inside frozen Antarctic river ──
      if (curPhase === 'frozen' && !meltingOutRef.current) {
        const t = ts * 0.00065;
        fCtx.save();
        fCtx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 4; i++) {
          const bandY = h * (0.18 + i * 0.22) + Math.sin(t * 1.1 + i * 1.7) * 26;
          const cg = fCtx.createLinearGradient(0, bandY - 52, 0, bandY + 52);
          cg.addColorStop(0, 'rgba(56, 189, 248, 0)');
          cg.addColorStop(0.5, 'rgba(125, 211, 252, 0.075)');
          cg.addColorStop(1, 'rgba(56, 189, 248, 0)');
          fCtx.fillStyle = cg;
          fCtx.beginPath();
          fCtx.moveTo(0, bandY - 52);
          for (let x = 0; x <= w; x += Math.max(40, w / 12)) {
            fCtx.lineTo(x, bandY - 32 + Math.sin(x * 0.0065 + t * 1.5 + i) * 18);
          }
          fCtx.lineTo(w, bandY + 52);
          fCtx.lineTo(0, bandY + 52);
          fCtx.closePath();
          fCtx.fill();
        }
        fCtx.restore();
      }

      // ── Shattered triangular ice shards & crystal bubbles ──
      if (shardsRef.current.length > 0) {
        const next: IceShard[] = [];
        for (const s of shardsRef.current) {
          s.life -= dt;
          if (s.life <= 0) continue;
          s.vy += (s.kind === 'shard' ? 420 : 120) * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.rot += s.vrot * dt;

          fCtx.save();
          fCtx.globalAlpha = Math.max(0, s.life / s.max);
          fCtx.translate(s.x, s.y);
          fCtx.rotate(s.rot);
          if (s.kind === 'shard') {
            fCtx.beginPath();
            fCtx.moveTo(0, -s.size);
            fCtx.lineTo(s.size * 0.72, s.size * 0.55);
            fCtx.lineTo(-s.size * 0.65, s.size * 0.25);
            fCtx.closePath();
            fCtx.fillStyle = 'rgba(186, 236, 255, 0.8)';
            fCtx.fill();
            fCtx.strokeStyle = 'rgba(255,255,255,0.96)';
            fCtx.lineWidth = 1.1;
            fCtx.stroke();
          } else {
            fCtx.beginPath();
            fCtx.arc(0, 0, s.size * 0.5, 0, Math.PI * 2);
            fCtx.fillStyle = 'rgba(224,247,255,0.86)';
            fCtx.fill();
          }
          fCtx.restore();
          next.push(s);
        }
        shardsRef.current = next;
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('resize', syncSize);
      window.removeEventListener('scroll', onScroll);
      if (scrollTimer !== null) window.clearTimeout(scrollTimer);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, [prepareIceCanvas, redrawSnow, syncPhase]);

  // Sync ambient falling-snow wind sound bed with current snow stage & navbar Mute toggle
  useEffect(() => {
    if (!soundOn || (phase !== 'clear' && phase !== 'whiteout') || taps <= 0) {
      stopSnowWind();
      return;
    }
    setSnowWindLevel(phase === 'whiteout' ? 1 : taps / ANTARCTIC_FREEZE_CONFIG.maxTaps);
  }, [phase, soundOn, taps]);

  useEffect(() => {
    return () => stopSnowWind();
  }, []);

  const isBlocking = phase === 'whiteout' || phase === 'morphing' || phase === 'frozen';

  return (
    <div
      className={`fixed inset-0 z-[45] select-none transition-all duration-700 ${
        meltingOut ? 'opacity-0 scale-105' : 'opacity-100'
      } ${isBlocking ? 'pointer-events-auto' : 'pointer-events-none'}`}
      style={isBlocking ? { touchAction: 'none' } : undefined}
    >
      {/* Layer 1: DOM-Matched Snow Caps, Icicles, Frost Halos & Tap-10 Embossed Whiteout */}
      <canvas
        ref={snowCanvasRef}
        aria-hidden
        className="pointer-events-none absolute inset-0 w-full h-full transition-opacity duration-150"
      />

      {/* Layer 2: Crystal-Clear Deep Sapphire Antarctic Glacial Blue Ice River */}
      <canvas
        ref={iceCanvasRef}
        onPointerDown={(e) => {
          if (phaseRef.current !== 'frozen') return;
          isSwipingIceRef.current = true;
          lastSwipeRef.current = { x: e.clientX, y: e.clientY };
          crackIceAt(e.clientX, e.clientY, false);
        }}
        onPointerMove={(e) => {
          if (!isSwipingIceRef.current || phaseRef.current !== 'frozen') return;
          const prev = lastSwipeRef.current;
          if (!prev || Math.hypot(e.clientX - prev.x, e.clientY - prev.y) >= 24) {
            lastSwipeRef.current = { x: e.clientX, y: e.clientY };
            crackIceAt(e.clientX, e.clientY, true);
          }
        }}
        onPointerUp={() => {
          isSwipingIceRef.current = false;
          lastSwipeRef.current = null;
        }}
        onPointerCancel={() => {
          isSwipingIceRef.current = false;
          lastSwipeRef.current = null;
        }}
        className={`absolute inset-0 w-full h-full transition-opacity duration-150 ${
          phase === 'frozen' ? 'pointer-events-auto cursor-crosshair' : 'pointer-events-none'
        }`}
        style={
          phase === 'morphing' || phase === 'frozen'
            ? { backdropFilter: 'blur(0.6px) saturate(1.18) brightness(1.04)' }
            : undefined
        }
      />

      {/* Layer 3: 60fps Falling Snowflakes, Underwater Light Refraction & Shattering Shards */}
      <canvas
        ref={fxCanvasRef}
        aria-hidden
        className="pointer-events-none absolute inset-0 w-full h-full"
      />

      {/* Compact Control & Status Pill */}
      {(taps > 0 || phase !== 'clear') && (
        <div
          data-snow-ignore="true"
          className="pointer-events-none fixed inset-x-0 bottom-5 sm:bottom-8 z-[50] flex justify-center px-3"
        >
          {phase === 'clear' && (
            <div className="pointer-events-auto flex items-center gap-2 rounded-full border-2 border-white/90 bg-[#041838]/88 px-3.5 py-1.5 text-[11px] sm:text-xs font-black text-white shadow-[0_8px_24px_rgba(4,24,56,0.45)] backdrop-blur-sm">
              <span className="text-cyan-200 whitespace-nowrap">
                ❄️ {taps * 10}% Snow ({taps}/{ANTARCTIC_FREEZE_CONFIG.maxTaps})
              </span>
              <button
                type="button"
                onClick={triggerWhiteoutNow}
                className="rounded-full bg-cyan-300 hover:bg-cyan-200 px-2.5 py-0.5 text-[10px] font-black uppercase text-[#041838] cursor-pointer active:scale-95"
              >
                Freeze
              </button>
              <button
                type="button"
                onClick={resetAll}
                title="Clear snow"
                className="rounded-full bg-white/15 hover:bg-white/25 px-2 py-0.5 text-[10px] font-black text-white cursor-pointer"
              >
                ↺
              </button>
            </div>
          )}

          {phase === 'whiteout' && (
            <div className="rounded-full border-2 border-white bg-[#041838]/88 px-4 py-2 text-xs sm:text-sm font-black text-white shadow-[0_10px_30px_rgba(4,24,56,0.45)] backdrop-blur-sm">
              ❄️ 100% Whiteout! Freezing into Antarctic ice in <span className="text-cyan-300">{holdSecs}s</span>...
            </div>
          )}

          {phase === 'morphing' && (
            <div className="rounded-full border-2 border-cyan-200 bg-[#041838]/88 px-4 py-2 text-xs sm:text-sm font-black text-cyan-200 shadow-[0_10px_30px_rgba(4,24,56,0.45)] backdrop-blur-sm animate-pulse">
              🧊 Turning into Antarctic glacial river ice...
            </div>
          )}

          {phase === 'frozen' && (
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-full border-2 border-cyan-200/95 bg-[#041838]/85 px-4 py-2 text-xs sm:text-sm font-black text-white shadow-[0_10px_30px_rgba(4,24,56,0.45)] backdrop-blur-sm">
              <span className="text-cyan-200">🧊 Antarctic Ice River · Tap/swipe to crack</span>
              <span className="rounded-full bg-cyan-400/25 border border-cyan-300/40 px-2.5 py-0.5 text-[11px] font-black text-cyan-200">
                {brokenPct}%
              </span>
              <button
                type="button"
                onClick={resetAll}
                className="rounded-full bg-gradient-to-r from-amber-300 to-yellow-400 hover:brightness-105 px-3 py-1 text-[11px] font-black uppercase text-[#041838] shadow cursor-pointer active:scale-95"
              >
                ☀️ Melt All
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
