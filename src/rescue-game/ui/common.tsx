import { useEffect, useRef, type ReactNode } from 'react';
import { drawFigure, poseWalk, poseIdle, poseWave, poseSwim, type Look } from '../game/figure';
import { CHARS } from '../game/data';

type Variant = 'yellow' | 'blue' | 'white' | 'red' | 'green';
const VARS: Record<Variant, string> = {
  yellow: 'bg-[#ffd23f] text-[#0b2545]',
  blue: 'bg-[#1e88e5] text-white',
  white: 'bg-white text-[#0b2545]',
  red: 'bg-[#ef5350] text-white',
  green: 'bg-[#43a047] text-white',
};

export function Btn({
  children, onClick, variant = 'yellow', className = '', disabled, title,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: Variant;
  className?: string;
  disabled?: boolean;
  title?: string;
}) {
  return (
    <button
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`rounded-2xl border-[3px] border-[#0b2545] px-5 py-3 font-extrabold uppercase tracking-wide shadow-[0_5px_0_#0b2545] transition active:translate-y-[4px] active:shadow-[0_1px_0_#0b2545] enabled:hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50 ${VARS[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Waves() {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 overflow-hidden">
      {[
        { c: 'rgba(255,255,255,.25)', cls: 'slow', h: 110 },
        { c: 'rgba(255,210,63,.35)', cls: '', h: 80 },
        { c: 'rgba(11,37,69,.35)', cls: 'slow', h: 55 },
      ].map((w, i) => (
        <svg key={i} className={`wave-layer ${w.cls} absolute bottom-0 left-0`} style={{ width: '200%', height: w.h }} viewBox="0 0 1200 100" preserveAspectRatio="none">
          <path d="M0 50 Q 75 0 150 50 T 300 50 T 450 50 T 600 50 T 750 50 T 900 50 T 1050 50 T 1200 50 V100 H0Z" fill={w.c} />
        </svg>
      ))}
    </div>
  );
}

export function FigurePreview({
  char, anim = 'walk', size = 200, look,
}: {
  char: number;
  anim?: 'walk' | 'idle' | 'wave' | 'swim';
  size?: number;
  look?: Look;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext('2d')!;
    let raf = 0;
    const l = look ?? CHARS[char];
    const loop = (now: number) => {
      const t = now / 1000;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, c.width, c.height);
      const s = c.width / 200;
      ctx.setTransform(s, 0, 0, s, 0, 0);
      const pose = anim === 'walk' ? poseWalk(t, 1, 0.8) : anim === 'wave' ? poseWave(t, 1) : anim === 'swim' ? poseSwim(t, 1) : poseIdle(t, 1);
      if (anim === 'swim') drawFigure(ctx, pose, l, 100, 130, { anchor: 'hip', scale: 1.4 });
      else drawFigure(ctx, pose, l, 100, 225, { scale: 1.65 });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [char, anim, look]);
  return <canvas ref={ref} width={size * 2} height={size * 2.4 /* keep ratio */} style={{ width: size, height: size * 1.2 }} />;
}
