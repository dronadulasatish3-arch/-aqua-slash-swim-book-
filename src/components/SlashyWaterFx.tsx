import { useCallback, useEffect, useRef } from 'react';

interface Droplet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  max: number;
  color: string;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
  max: number;
  lineW: number;
}

/**
 * Interactive 2D physics water layer around the Slashy AI button.
 * Reacts to:
 *  - Taps / clicks (splash burst of gravity droplets + concentric ripple rings + jelly wobble)
 *  - Page scrolling / rolling (spring-damper slosh tilt + trailing droplets on fast scroll)
 *  - Hover (light surface ripple)
 */
export function useSlashyWater(active: boolean) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const waveRef = useRef<HTMLDivElement>(null);

  const dropletsRef = useRef<Droplet[]>([]);
  const ripplesRef = useRef<Ripple[]>([]);
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number>(0);

  // Spring-damper state for jelly water pill wobble & scroll inertia
  const springRef = useRef({
    y: 0,
    vy: 0,
    squash: 0, // >0 => wider/shorter, <0 => taller/narrower
    vsquash: 0,
    tilt: 0,
    vtilt: 0,
    wavePhase: 0,
    idleRippleT: 0,
    lastScrollY: typeof window !== 'undefined' ? window.scrollY : 0,
    lastScrollEmit: 0,
  });

  const spawnSplash = useCallback((intensity = 1, biasY = 0) => {
    const cx = 110;
    const cy = 110;
    const count = Math.round(10 + intensity * 8);

    // Gravity droplets arcing outward like real water splash
    for (let i = 0; i < count; i++) {
      const spread = Math.PI * 2;
      const angle = (i / count) * spread + (Math.random() - 0.5) * 0.4;
      const speed = (65 + Math.random() * 145) * (0.7 + intensity * 0.5);
      const isWhite = Math.random() < 0.35;
      dropletsRef.current.push({
        x: cx + Math.cos(angle) * (16 + Math.random() * 12),
        y: cy + Math.sin(angle) * (12 + Math.random() * 6),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 65 * intensity + biasY * 1.4,
        r: 2 + Math.random() * (3.2 * Math.min(1.3, intensity)),
        life: 0.55 + Math.random() * 0.4,
        max: 0.95,
        color: isWhite ? 'rgba(255,255,255,0.95)' : 'rgba(103,232,249,0.92)',
      });
    }

    // Concentric expanding ripple rings
    const rings = intensity >= 0.85 ? 3 : 2;
    for (let r = 0; r < rings; r++) {
      ripplesRef.current.push({
        x: cx,
        y: cy,
        r: 20 + r * 6,
        maxR: 62 + intensity * 38 + r * 14,
        life: 0.72 + r * 0.16,
        max: 0.72 + r * 0.16,
        lineW: 2.8 - r * 0.55,
      });
    }

    // Physical squash-and-stretch impulse
    const s = springRef.current;
    s.vsquash += 4.2 * intensity;
    s.vy += biasY * 1.8 - 110 * intensity * 0.25;
    s.vtilt += (Math.random() - 0.5) * 85 * intensity;
  }, []);

  const spawnScrollTrail = useCallback((scrollVelY: number) => {
    const cx = 110;
    const cy = 110;
    const dir = scrollVelY > 0 ? 1 : -1;
    const count = Math.min(5, Math.max(1, Math.round(Math.abs(scrollVelY) / 14)));
    for (let i = 0; i < count; i++) {
      dropletsRef.current.push({
        x: cx + (Math.random() - 0.5) * 58,
        y: cy + dir * (10 + Math.random() * 10),
        vx: (Math.random() - 0.5) * 55,
        vy: dir * (35 + Math.random() * 65),
        r: 1.8 + Math.random() * 2.8,
        life: 0.45 + Math.random() * 0.25,
        max: 0.7,
        color: Math.random() < 0.4 ? 'rgba(255,255,255,0.9)' : 'rgba(125,211,252,0.88)',
      });
    }
    ripplesRef.current.push({
      x: cx,
      y: cy,
      r: 22,
      maxR: 66 + Math.min(28, Math.abs(scrollVelY) * 0.6),
      life: 0.6,
      max: 0.6,
      lineW: 2,
    });
  }, []);

  useEffect(() => {
    if (!active) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d') ?? null;

    const onScroll = () => {
      const s = springRef.current;
      const nowY = window.scrollY;
      const dy = Math.max(-80, Math.min(80, nowY - s.lastScrollY));
      s.lastScrollY = nowY;
      if (Math.abs(dy) < 0.5) return;

      // Inertia: water lags slightly behind scroll movement, then sloshes back
      s.vy -= dy * 0.9;
      s.vsquash -= Math.min(3.5, Math.abs(dy) * 0.08);
      s.vtilt += Math.max(-65, Math.min(65, dy * 1.6));

      const now = performance.now();
      if (Math.abs(dy) > 9 && now - s.lastScrollEmit > 75) {
        s.lastScrollEmit = now;
        spawnScrollTrail(dy);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    lastTsRef.current = performance.now();

    const step = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTsRef.current) / 1000));
      lastTsRef.current = ts;
      const s = springRef.current;

      // Spring-damper physics (natural water jelly feel)
      const kPos = 120;
      const dPos = 9.5;
      s.vy += (-kPos * s.y - dPos * s.vy) * dt;
      s.y = Math.max(-18, Math.min(18, s.y + s.vy * dt));

      const kSq = 180;
      const dSq = 8.5;
      s.vsquash += (-kSq * s.squash - dSq * s.vsquash) * dt;
      s.squash = Math.max(-0.18, Math.min(0.2, s.squash + s.vsquash * dt));

      const kTilt = 95;
      const dTilt = 7.2;
      s.vtilt += (-kTilt * s.tilt - dTilt * s.vtilt) * dt;
      s.tilt = Math.max(-11, Math.min(11, s.tilt + s.vtilt * dt));

      s.wavePhase += dt * (2.6 + Math.abs(s.vy) * 0.04);

      // Gentle ambient float + breathing liquid motion
      const floatY = Math.sin(s.wavePhase * 0.65) * 3.5;
      const sx = 1 + s.squash + Math.sin(s.wavePhase * 0.65 + 1.2) * 0.015;
      const sy = 1 - s.squash - Math.sin(s.wavePhase * 0.65 + 1.2) * 0.015;

      if (btnRef.current) {
        btnRef.current.style.transform = `translate3d(0, ${(floatY + s.y).toFixed(2)}px, 0) rotate(${s.tilt.toFixed(2)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
      }

      // Tilt the inner liquid wave meniscus inside the button
      if (waveRef.current) {
        const waveShift = Math.sin(s.wavePhase) * 18;
        const waveTilt = (-s.tilt * 1.4).toFixed(2);
        const waveLift = Math.max(-6, Math.min(8, s.y * 0.45));
        waveRef.current.style.transform = `translate3d(${waveShift.toFixed(1)}%, ${waveLift.toFixed(1)}px, 0) rotate(${waveTilt}deg)`;
      }

      // Occasional gentle idle ripple so it always feels alive like water
      s.idleRippleT += dt;
      if (s.idleRippleT > 2.8) {
        s.idleRippleT = 0;
        ripplesRef.current.push({
          x: 110,
          y: 110,
          r: 22,
          maxR: 60,
          life: 1.15,
          max: 1.15,
          lineW: 1.8,
        });
      }

      // Draw droplets & ripples on 220x220 canvas
      if (ctx && canvas) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Update & draw ripples
        const nextRipples: Ripple[] = [];
        for (const rip of ripplesRef.current) {
          rip.life -= dt;
          if (rip.life <= 0) continue;
          const p = 1 - rip.life / rip.max;
          const ease = 1 - Math.pow(1 - p, 2.2);
          const curR = rip.r + (rip.maxR - rip.r) * ease;
          const alpha = (1 - p) * 0.72;
          ctx.beginPath();
          ctx.ellipse(rip.x, rip.y, curR, curR * 0.62, 0, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(125, 211, 252, ${alpha.toFixed(3)})`;
          ctx.lineWidth = Math.max(0.6, rip.lineW * (1 - p * 0.6));
          ctx.stroke();
          // Bright inner specular edge
          ctx.beginPath();
          ctx.ellipse(rip.x, rip.y, Math.max(1, curR - 2), Math.max(1, curR * 0.62 - 2), 0, Math.PI * 1.05, Math.PI * 1.85);
          ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.75).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
          nextRipples.push(rip);
        }
        ripplesRef.current = nextRipples;

        // Update & draw droplets (with gravity + glossy water highlight)
        const nextDrops: Droplet[] = [];
        for (const d of dropletsRef.current) {
          d.life -= dt;
          if (d.life <= 0) continue;
          d.vy += 320 * dt; // real gravity
          d.vx *= 1 - 1.2 * dt; // air drag
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          const alpha = Math.max(0, d.life / d.max);

          ctx.save();
          ctx.globalAlpha = alpha;
          // Slightly elongate droplet along velocity vector
          const angle = Math.atan2(d.vy, d.vx);
          const speedLen = Math.min(1.8, 1 + Math.hypot(d.vx, d.vy) / 260);
          ctx.translate(d.x, d.y);
          ctx.rotate(angle);
          ctx.beginPath();
          ctx.ellipse(0, 0, d.r * speedLen, d.r * 0.85, 0, 0, Math.PI * 2);
          ctx.fillStyle = d.color;
          ctx.fill();
          ctx.lineWidth = 0.8;
          ctx.strokeStyle = 'rgba(6, 33, 74, 0.35)';
          ctx.stroke();
          // Glossy white highlight dot
          ctx.beginPath();
          ctx.arc(-d.r * 0.28, -d.r * 0.25, Math.max(0.7, d.r * 0.32), 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,255,255,0.95)';
          ctx.fill();
          ctx.restore();

          nextDrops.push(d);
        }
        dropletsRef.current = nextDrops;
      }

      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, [active, spawnScrollTrail]);

  return { canvasRef, btnRef, waveRef, spawnSplash };
}
