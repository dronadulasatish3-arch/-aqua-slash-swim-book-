import { useEffect, useRef } from 'react';
import type { Hotspot, WorldConfig } from './worlds';
import { drawFigure, poseIdle, poseSwim, poseWalk, poseFloat2D } from '../rescue-game/game/figure';
import { CHARS } from '../rescue-game/game/data';
import { W, H, C, rrect, txt } from '../rescue-game/game/art';

interface Props {
  world: WorldConfig;
  exploredIds: string[];
  experienceActive: boolean;
  onDiscoverHotspot: (h: Hotspot) => void;
  onExperienceAction: () => void;
}

export function WorldCanvas({
  world,
  exploredIds,
  experienceActive,
  onDiscoverHotspot,
  onExperienceAction,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const exploredRef = useRef(exploredIds);
  exploredRef.current = exploredIds;
  const expRef = useRef(experienceActive);
  expRef.current = experienceActive;
  const discoverCb = useRef(onDiscoverHotspot);
  discoverCb.current = onDiscoverHotspot;
  const actionCb = useRef(onExperienceAction);
  actionCb.current = onExperienceAction;

  // Player state inside world
  const playerRef = useRef({
    x: world.id === 'glass' || world.id === 'pool' ? 140 : 120,
    face: 1 as 1 | -1,
    moving: false,
    floating: false,
    actionTimer: 0,
  });

  // River drift leaves / bubbles
  const leavesRef = useRef<{ x: number; y: number; speed: number }[]>([]);
  const bubblesRef = useRef<{ x: number; y: number; r: number; vy: number }[]>([]);

  useEffect(() => {
    // Reset player start when world changes
    playerRef.current = {
      x: world.id === 'glass' || world.id === 'pool' ? 140 : 115,
      face: 1,
      moving: false,
      floating: false,
      actionTimer: 0,
    };
    leavesRef.current = [];
    bubblesRef.current = [];
  }, [world.id]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const keys = new Set<string>();
    let raf = 0;
    let last = performance.now();
    let t = 0;

    const handleKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['arrowleft', 'arrowright', 'a', 'd', ' ', 'e'].includes(k)) {
        if (['arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
        keys.add(k);
        if (k === 'e') {
          checkNearestHotspot();
        } else if (k === ' ') {
          triggerWorldAction();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
    };

    const checkNearestHotspot = () => {
      const p = playerRef.current;
      let best: Hotspot | null = null;
      let bestDist = 140;
      for (const hs of world.hotspots) {
        const d = Math.abs(hs.x - p.x);
        if (d < bestDist) {
          bestDist = d;
          best = hs;
        }
      }
      if (best) discoverCb.current(best);
    };

    const triggerWorldAction = () => {
      const p = playerRef.current;
      p.actionTimer = 1.6;
      if (world.id === 'glass') {
        p.floating = !p.floating;
        for (let i = 0; i < 10; i++) {
          bubblesRef.current.push({
            x: p.x + (Math.random() - 0.5) * 30,
            y: 280 + Math.random() * 25,
            r: 3 + Math.random() * 4,
            vy: 30 + Math.random() * 35,
          });
        }
      } else if (world.id === 'river') {
        leavesRef.current.push({ x: 250, y: 270 + Math.random() * 60, speed: 170 + Math.random() * 70 });
      }
      actionCb.current();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.clientWidth || W;
      const scale = Math.max(1, (cw / W) * dpr);
      canvas.width = Math.round(W * scale);
      canvas.height = Math.round(H * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;

      const p = playerRef.current;
      if (p.actionTimer > 0) p.actionTimer = Math.max(0, p.actionTimer - dt);

      // Movement bounds: controlled pools allow full pool exploration; natural banks keep student safely on shore/pier
      const maxX = world.id === 'glass' || world.id === 'pool' ? 880 : world.id === 'lake' ? 350 : 240;
      const minX = 60;
      const dir = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
      p.moving = dir !== 0;
      if (dir !== 0) {
        p.face = dir > 0 ? 1 : -1;
        p.x = Math.max(minX, Math.min(maxX, p.x + dir * 210 * dt));
      }

      // Update particles
      bubblesRef.current = bubblesRef.current.filter((b) => {
        b.y -= b.vy * dt;
        return b.y > 250;
      });
      leavesRef.current = leavesRef.current.filter((l) => {
        l.x += l.speed * dt;
        l.y += Math.sin(t * 5 + l.x * 0.02) * 28 * dt;
        return l.x < W + 20;
      });

      // Draw world
      ctx.clearRect(0, 0, W, H);
      drawWorldBackdrop(ctx, world.id, t, expRef.current);

      // Draw leaves (River)
      for (const l of leavesRef.current) {
        ctx.save();
        ctx.translate(l.x, l.y);
        ctx.rotate(Math.sin(t * 6 + l.x * 0.05) * 0.4);
        ctx.fillStyle = '#4ade80';
        ctx.strokeStyle = '#0b2545';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 12, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Draw bubbles
      for (const b of bubblesRef.current) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Draw player
      const inWater = (world.id === 'glass' || world.id === 'pool') && p.x > 290;
      let py = 250;
      if (world.id === 'ocean') py = 248;
      else if (world.id === 'pond' || world.id === 'river') py = 244;
      else if (world.id === 'lake') py = p.x > 195 ? 236 : 246;
      else if (inWater) py = 278 + Math.sin(t * 3) * 3;

      const pose = inWater
        ? p.floating
          ? poseFloat2D(t, p.face)
          : p.moving
          ? poseSwim(t, p.face, 1.0)
          : poseIdle(t, p.face)
        : p.moving
        ? poseWalk(t, p.face, 1.2)
        : poseIdle(t, p.face);

      drawFigure(ctx, pose, CHARS[0], p.x, py, inWater ? { anchor: 'hip' } : undefined);

      // Draw interactive hotspots
      for (const hs of world.hotspots) {
        const found = exploredRef.current.includes(hs.id);
        const near = Math.abs(hs.x - p.x) < 120;
        const pulse = 1 + Math.sin(t * 4) * 0.08;
        ctx.save();
        ctx.translate(hs.x, hs.y + Math.sin(t * 2.5 + hs.x) * 4);
        ctx.scale(pulse, pulse);

        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.fillStyle = found ? '#22c55e' : near ? '#ffd23f' : '#ffffff';
        ctx.fill();
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = '#0b2545';
        ctx.stroke();

        ctx.font = '20px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(hs.icon, 0, 1);
        ctx.restore();

        // Label pill
        rrect(ctx, hs.x - 58, hs.y + 26, 116, 22, 11, found ? '#dcfce7' : '#ffffff', 2.5);
        txt(ctx, (found ? '✓ ' : '') + hs.label, hs.x, hs.y + 37, 11, C.navy, 'center', null);
      }

      // Simulated banner for natural worlds
      if (world.environmentType === 'Simulated Virtual Field Trip') {
        rrect(ctx, W - 260, 14, 246, 28, 14, 'rgba(11,37,69,0.82)', 2);
        txt(ctx, '🧭 SIMULATED FIELD TRIP', W - 137, 28, 11, '#7dd3fc', 'center', null);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [world]);

  const handleTap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * W;
    const cy = ((e.clientY - rect.top) / rect.height) * H;
    for (const hs of world.hotspots) {
      if (Math.hypot(cx - hs.x, cy - hs.y) <= 46) {
        onDiscoverHotspot(hs);
        return;
      }
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handleTap}
      className="block h-full w-full cursor-pointer"
      style={{ touchAction: 'none' }}
    />
  );
}

/* ── World-Specific Artwork Renderers ── */
function drawWorldBackdrop(ctx: CanvasRenderingContext2D, id: WorldConfig['id'], t: number, exp: boolean) {
  if (id === 'glass') {
    // Bright beginner teaching pool
    const sky = ctx.createLinearGradient(0, 0, 0, 250);
    sky.addColorStop(0, '#c7eeff');
    sky.addColorStop(1, '#f0fbff');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, 250);

    // Sun & windows
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(840, 75, 40, 0, Math.PI * 2);
    ctx.fill();

    // Tiled deck on left
    rrect(ctx, 0, 238, 285, 302, 0, '#cbd5e1', 3);
    rrect(ctx, 0, 232, 290, 18, 4, '#fff0bf', 3);

    // Ladder
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(265, 165);
    ctx.lineTo(265, 385);
    ctx.stroke();
    for (let y = 265; y <= 360; y += 34) {
      ctx.beginPath();
      ctx.moveTo(255, y);
      ctx.lineTo(278, y);
      ctx.stroke();
    }

    // Shallow pool water
    const water = ctx.createLinearGradient(0, 255, 0, H);
    water.addColorStop(0, '#38bdf8');
    water.addColorStop(1, '#0284c7');
    ctx.fillStyle = water;
    ctx.fillRect(285, 255, W - 285, H - 255);
    drawWaveLine(ctx, 285, W, 255, t, 3);
    txt(ctx, 'SHALLOW TEACHING POOL · 0.9m', 600, 470, 14, 'rgba(255,255,255,0.7)', 'center', null);
    return;
  }

  if (id === 'pool') {
    // Regulated 25m Swimming Center
    ctx.fillStyle = '#d9f2ff';
    ctx.fillRect(0, 0, W, 250);
    for (let i = 0; i < 4; i++) {
      rrect(ctx, 60 + i * 220, 45, 140, 100, 12, '#bae6fd', 3);
    }
    rrect(ctx, 0, 235, 285, 305, 0, '#e2e8f0', 3);
    rrect(ctx, 0, 230, 290, 16, 4, '#fef08a', 3);

    // Rescue rack & lifeguard tower
    rrect(ctx, 130, 140, 110, 90, 10, '#f8fafc', 3);
    rrect(ctx, 130, 140, 110, 22, 6, '#f97316', 3);
    txt(ctx, 'RESCUE', 185, 151, 11, '#fff', 'center', null);

    // Deepening pool water
    const water = ctx.createLinearGradient(0, 255, 0, H);
    water.addColorStop(0, '#22d3ee');
    water.addColorStop(1, '#0369a1');
    ctx.fillStyle = water;
    ctx.fillRect(285, 255, W - 285, H - 255);
    drawWaveLine(ctx, 285, W, 255, t, 4);

    // Lane rope
    for (let x = 310; x < W - 20; x += 26) {
      ctx.fillStyle = (x / 26) % 2 === 0 ? '#ef4444' : '#ffffff';
      ctx.beginPath();
      ctx.arc(x, 260, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    txt(ctx, '1.2m SHALLOW  ────────  2.0m DEEP', 620, 485, 13, 'rgba(255,255,255,0.75)', 'center', null);
    return;
  }

  if (id === 'pond') {
    // Natural countryside pond
    const sky = ctx.createLinearGradient(0, 0, 0, 250);
    sky.addColorStop(0, '#bae6fd');
    sky.addColorStop(1, '#dcfce7');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, 250);

    // Hills & trees
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.ellipse(260, 240, 320, 90, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.ellipse(720, 245, 340, 100, 0, Math.PI, 0);
    ctx.fill();

    // Muddy bank on left
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.moveTo(0, 240);
    ctx.lineTo(245, 245);
    ctx.lineTo(360, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#65a30d';
    ctx.fillRect(0, 232, 235, 16);

    // Murky pond water (clears slightly when X-Ray Visibility active)
    const water = ctx.createLinearGradient(0, 255, 0, H);
    water.addColorStop(0, exp ? '#2dd4bf' : '#4d7c0f');
    water.addColorStop(1, exp ? '#115e59' : '#1a2e05');
    ctx.fillStyle = water;
    ctx.fillRect(245, 255, W - 245, H - 255);
    drawWaveLine(ctx, 245, W, 255, t, 2);

    // Submerged weeds & sunken branch (revealed clearly in experience mode!)
    ctx.globalAlpha = exp ? 0.95 : 0.28;
    ctx.strokeStyle = '#84cc16';
    ctx.lineWidth = 6;
    for (let x = 370; x < 510; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, H);
      ctx.quadraticCurveTo(x + Math.sin(t * 2 + x) * 14, 410, x + 8, 355);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Lily pads
    for (const lx of [490, 560, 620]) {
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.ellipse(lx, 260, 24, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (id === 'lake') {
    // Alpine Mountain Lake (split-view)
    const sky = ctx.createLinearGradient(0, 0, 0, 250);
    sky.addColorStop(0, exp ? '#475569' : '#38bdf8');
    sky.addColorStop(1, exp ? '#94a3b8' : '#e0f2fe');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, 250);

    // Mountains
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(120, 250);
    ctx.lineTo(360, 95);
    ctx.lineTo(590, 250);
    ctx.lineTo(790, 110);
    ctx.lineTo(W, 250);
    ctx.closePath();
    ctx.fill();

    // Wooden pier on left
    rrect(ctx, 0, 242, 340, 16, 4, '#92400e', 3);
    rrect(ctx, 70, 258, 14, 160, 0, '#78350f', 2);
    rrect(ctx, 290, 258, 14, 180, 0, '#78350f', 2);

    // Lake water + deep drop-off
    const water = ctx.createLinearGradient(0, 255, 0, H);
    water.addColorStop(0, '#0ea5e9');
    water.addColorStop(1, '#082f49');
    ctx.fillStyle = water;
    ctx.fillRect(0, 255, W, H - 255);
    drawWaveLine(ctx, 0, W, 255, t, exp ? 11 : 3);
    return;
  }

  if (id === 'river') {
    // Flowing River
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(0, 0, W, 250);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, 220, 240, 320);

    const water = ctx.createLinearGradient(230, 0, W, 0);
    water.addColorStop(0, '#0284c7');
    water.addColorStop(0.5, '#0ea5e9');
    water.addColorStop(1, '#0369a1');
    ctx.fillStyle = water;
    ctx.fillRect(230, 252, W - 230, H - 252);
    drawWaveLine(ctx, 230, W, 252, t * 2.2, 6);

    // Animated current streamlines
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const sx = ((t * 220 + i * 160) % 720) + 250;
      const sy = 295 + (i % 3) * 58;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 55, sy);
      ctx.stroke();
    }

    // Boulders in river
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.arc(680, 355, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0b2545';
    ctx.lineWidth = 3;
    ctx.stroke();
    return;
  }

  // Ocean
  const sky = ctx.createLinearGradient(0, 0, 0, 250);
  sky.addColorStop(0, '#0ea5e9');
  sky.addColorStop(1, '#bae6fd');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 250);

  // Sandy beach
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.moveTo(0, 240);
  ctx.lineTo(270, 252);
  ctx.lineTo(360, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  // Ocean water
  const water = ctx.createLinearGradient(0, 255, 0, H);
  water.addColorStop(0, '#06b6d4');
  water.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = water;
  ctx.fillRect(260, 255, W - 260, H - 255);
  drawWaveLine(ctx, 260, W, 255, t * 1.4, 9);

  // Rip current X-Ray arrows when experience toggled
  if (exp) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 5;
    for (let x = 440; x < 700; x += 65) {
      ctx.beginPath();
      ctx.moveTo(x, 305);
      ctx.lineTo(x + 35, 305);
      ctx.stroke();
    }
    txt(ctx, '⚠️ RIP CURRENT FLOWING SEAWARD →', 560, 285, 13, '#fde047', 'center', '#0b2545');
  }
}

function drawWaveLine(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, t: number, amp: number) {
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  for (let x = x0; x <= x1; x += 16) {
    const wy = y + Math.sin(x * 0.03 + t * 3.5) * amp;
    if (x === x0) ctx.moveTo(x, wy);
    else ctx.lineTo(x, wy);
  }
  ctx.stroke();
}
