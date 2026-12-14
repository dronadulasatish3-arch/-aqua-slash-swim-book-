import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { Game } from '../game/game';
import { sfx } from '../game/audio';
import { CHARS, LEVELS, MODE_INFO } from '../game/data';
import type { HudInfo, LevelResult, Mode } from '../game/types';
import { Btn } from './common';

interface Props {
  mode: Mode;
  level: number;
  charIdx: number;
  sound: boolean;
  touch: boolean;
  onSound: (v: boolean) => void;
  onTouch: (v: boolean) => void;
  onComplete: (r: LevelResult) => void;
  onQuit: () => void;
}

const cq = (min: number, v: number, max: number) => `clamp(${min}px, ${v}cqw, ${max}px)`;

export function GameScreen({ mode, level, charIdx, sound, touch, onSound, onTouch, onComplete, onQuit }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [hud, setHud] = useState<HudInfo | null>(null);
  const [intro, setIntro] = useState(true);
  const [paused, setPaused] = useState(false);
  const [runKey, setRunKey] = useState(0);
  const [tipOpen, setTipOpen] = useState(true);
  const introRef = useRef(true);
  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;

  useEffect(() => {
    const canvas = canvasRef.current!;
    const game = new Game(canvas, mode, level, CHARS[charIdx], {
      onHud: (h) => setHud(h),
      onComplete: (r) => completeRef.current(r),
    });
    gameRef.current = game;
    (window as unknown as { __aquaGame?: Game }).__aquaGame = game;
    game.setPaused(introRef.current);
    const ro = new ResizeObserver(() => game.resize(canvas.clientWidth));
    ro.observe(canvas);
    return () => {
      ro.disconnect();
      game.destroy();
      gameRef.current = null;
    };
  }, [mode, level, charIdx, runKey]);

  // auto-collapse coach tip
  const tipKey = hud ? hud.objective + '|' + hud.tip : '';
  useEffect(() => {
    setTipOpen(true);
    const id = window.setTimeout(() => setTipOpen(false), 8000);
    return () => clearTimeout(id);
  }, [tipKey]);

  const pause = useCallback((p: boolean) => {
    setPaused(p);
    gameRef.current?.setPaused(p);
  }, []);

  useEffect(() => {
    const kd = (e: KeyboardEvent) => {
      if (introRef.current) {
        if (e.key === 'Enter') start();
        return;
      }
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') pause(!gameRef.current?.paused);
    };
    window.addEventListener('keydown', kd);
    return () => window.removeEventListener('keydown', kd);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pause]);

  const start = () => {
    introRef.current = false;
    setIntro(false);
    gameRef.current?.setPaused(false);
    sfx.play('click');
  };

  const restart = () => {
    introRef.current = false;
    setIntro(false);
    setPaused(false);
    setHud(null);
    setRunKey((k) => k + 1);
  };

  const toCheckpoint = () => {
    gameRef.current?.restoreCheckpoint();
    pause(false);
  };

  const meta = LEVELS[mode][level - 1];
  const pct = hud ? Math.round(hud.progress * 100) : 0;

  return (
    <div className="flex h-full w-full flex-col items-center justify-between sm:justify-center bg-[#06182e] py-2 sm:py-0">
      {/* Mobile Portrait Top HUD (outside canvas so pool view stays 100% clear) */}
      {hud && !intro && (
        <div className="w-full px-2.5 sm:hidden shrink-0">
          <div className="flex items-start gap-2">
            <div className="cel min-w-0 flex-1 rounded-xl bg-white/95 px-2.5 py-1.5">
              <div className="flex items-center gap-1.5">
                <span className="rounded-full bg-[#ffd23f] px-2 py-0.5 text-[9px] font-black uppercase">
                  {MODE_INFO[mode].icon} Mission
                </span>
                <span className="truncate text-xs font-black uppercase">{hud.mission}</span>
              </div>
              <div className="mt-0.5 text-[11px] font-bold leading-tight text-[#0b2545]">
                <span className="text-[#1e88e5]">▶ </span>{hud.objective}
              </div>
            </div>
            <div className="cel shrink-0 rounded-xl bg-white/95 px-2.5 py-1 text-center">
              <div className="text-[10px] font-black uppercase">Step {Math.min(hud.step, hud.steps)}/{hud.steps}</div>
              <div className="mt-0.5 h-1.5 w-16 overflow-hidden rounded-full border border-[#0b2545] bg-[#eceff1]">
                <div className="h-full bg-[#43a047] transition-all duration-500" style={{ width: `${pct}%` }} />
              </div>
              <div className="mt-0.5 text-[10px] font-black text-[#0b2545]">⭐ {hud.xp} XP</div>
            </div>
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <button
              onClick={() => setTipOpen((o) => !o)}
              className="cel rounded-full bg-[#e1f5fe] px-2.5 py-1 text-[10px] font-black uppercase text-[#0b2545]"
            >
              💡 {tipOpen ? 'Hide Tip' : 'Coach Tip'}
            </button>
            <div className="flex items-center gap-1.5">
              <button onClick={() => onSound(!sound)} className="cel grid h-8 w-8 place-items-center rounded-full bg-white text-xs font-black">{sound ? '🔊' : '🔇'}</button>
              <button onClick={restart} className="cel grid h-8 w-8 place-items-center rounded-full bg-white text-xs font-black">↺</button>
              <button onClick={() => pause(true)} className="cel grid h-8 w-8 place-items-center rounded-full bg-[#ffd23f] text-xs font-black">⏸</button>
            </div>
          </div>
          {tipOpen && (
            <button
              onClick={() => setTipOpen(false)}
              className="cel pop mt-1.5 w-full rounded-xl bg-[#e1f5fe] px-2.5 py-1.5 text-left text-[11px] font-bold text-[#0b2545]"
            >
              <span className="font-black text-[#1e88e5]">💡 Tip: </span>{hud.tip}
            </button>
          )}
        </div>
      )}

      <div
        className="@container relative overflow-hidden bg-[#0b2545] shrink-0"
        style={{ width: 'min(100%, calc((100dvh - 88px) * 16 / 9))', maxHeight: '100%', aspectRatio: '16 / 9', containerType: 'inline-size' }}
      >
        <canvas ref={canvasRef} className="block h-full w-full" style={{ touchAction: 'none' }} />

        {/* Desktop / Landscape HUD (hidden on mobile portrait) */}
        {hud && !intro && (
          <div className="hidden sm:block">
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start gap-[1cqw] p-[1cqw]">
              <div className="cel min-w-0 flex-1 rounded-[1.2cqw] bg-white/95 px-[1.2cqw] py-[0.6cqw]" style={{ maxWidth: '50cqw' }}>
                <div className="flex items-center gap-[0.8cqw]">
                  <span className="rounded-full bg-[#ffd23f] px-[0.9cqw] font-black uppercase" style={{ fontSize: cq(8, 1.05, 12) }}>
                    {MODE_INFO[mode].icon} Mission
                  </span>
                  <span className="truncate font-black uppercase" style={{ fontSize: cq(11, 1.7, 20) }}>{hud.mission}</span>
                </div>
                <div className="font-bold leading-tight text-[#0b2545]" style={{ fontSize: cq(9, 1.35, 16) }}>
                  <span className="text-[#1e88e5]">▶ </span>{hud.objective}
                </div>
              </div>
              <div className="cel rounded-[1.2cqw] bg-white/95 px-[1.2cqw] py-[0.6cqw] text-center" style={{ minWidth: '15cqw' }}>
                <div className="font-black uppercase" style={{ fontSize: cq(8, 1.1, 13) }}>
                  Step {Math.min(hud.step, hud.steps)}/{hud.steps}
                </div>
                <div className="mt-[0.3cqw] h-[1cqw] min-h-[6px] overflow-hidden rounded-full border-2 border-[#0b2545] bg-[#eceff1]">
                  <div className="h-full bg-[#43a047] transition-all duration-500" style={{ width: `${pct}%` }} />
                </div>
                <div className="font-black text-[#0b2545]" style={{ fontSize: cq(9, 1.3, 15) }}>⭐ {hud.xp} XP</div>
              </div>
              <div className="pointer-events-auto flex flex-col gap-[0.6cqw]">
                <div className="flex gap-[0.6cqw]">
                  <RoundBtn title="Sound" onClick={() => onSound(!sound)}>{sound ? '🔊' : '🔇'}</RoundBtn>
                  <RoundBtn title="Restart level" onClick={restart}>↺</RoundBtn>
                  <RoundBtn title="Pause (Esc)" onClick={() => pause(true)}>⏸</RoundBtn>
                </div>
              </div>
            </div>

            {/* coach tip */}
            <div className="absolute left-[1cqw]" style={{ top: '9.2cqw' }}>
              {tipOpen ? (
                <button
                  onClick={() => setTipOpen(false)}
                  className="cel pop block rounded-[1.2cqw] bg-[#e1f5fe] px-[1.2cqw] py-[0.7cqw] text-left"
                  style={{ maxWidth: '34cqw' }}
                >
                  <div className="font-black uppercase text-[#1e88e5]" style={{ fontSize: cq(8, 1.05, 12) }}>💡 Coach tip</div>
                  <div className="font-bold leading-snug" style={{ fontSize: cq(9, 1.3, 15) }}>{hud.tip}</div>
                </button>
              ) : (
                <button
                  onClick={() => setTipOpen(true)}
                  className="cel rounded-full bg-[#e1f5fe] px-[1.2cqw] py-[0.3cqw] font-black uppercase"
                  style={{ fontSize: cq(9, 1.2, 14) }}
                >
                  💡 Coach tip
                </button>
              )}
            </div>
          </div>
        )}

        {/* Desktop / Landscape touch controls */}
        {touch && !intro && !paused && (
          <div className="hidden sm:block">
            <TouchControls game={gameRef} />
          </div>
        )}

        {/* intro / safety reminder */}
        {intro && (
          <Overlay>
            <div className="text-center">
              <div className="font-black uppercase tracking-widest text-[#1e88e5]" style={{ fontSize: cq(10, 1.4, 16) }}>
                {MODE_INFO[mode].name} · Level {level}
              </div>
              <h2 className="logo-text font-black uppercase" style={{ fontSize: cq(26, 5, 56) }}>{meta.icon} {meta.title}</h2>
            </div>
            <div className="cel mt-[1.2cqw] rounded-[1.4cqw] bg-[#fff3cd] p-[1.2cqw]" style={{ fontSize: cq(10, 1.5, 17) }}>
              <div className="font-black uppercase text-[#b71c1c]">⚠ Safety reminder</div>
              <ul className="mt-[0.4cqw] list-disc pl-[2cqw] font-bold leading-snug">
                <li>This is a game simulation. <b>Never enter the water to rescue someone.</b></li>
                <li>Shout for help, alert a lifeguard and call 112. Only trained lifeguards do in-water rescues.</li>
                <li>Practise real swimming only with a trained adult watching.</li>
              </ul>
            </div>
            <div className="mt-[1.2cqw] grid grid-cols-2 gap-[0.8cqw] font-bold sm:grid-cols-4" style={{ fontSize: cq(9, 1.3, 15) }}>
              <Key k="A / D  ← →" t="Move" />
              <Key k="W / S  ↑ ↓" t="Up / Down / Crouch" />
              <Key k="SPACE" t="Jump / Act" />
              <Key k="E" t="Interact" />
            </div>
            <p className="mt-[0.8cqw] text-center font-bold opacity-70" style={{ fontSize: cq(9, 1.2, 14) }}>
              Touch screens: use the on-screen joystick and buttons. Press Esc or P to pause.
            </p>
            <div className="mt-[1.2cqw] flex justify-center gap-3">
              <Btn onClick={start} className="!py-[0.8cqw] text-[length:clamp(14px,2cqw,22px)]">▶ I understand — Start!</Btn>
              <Btn variant="white" onClick={onQuit} className="!py-[0.8cqw] text-[length:clamp(12px,1.5cqw,18px)]">Back</Btn>
            </div>
          </Overlay>
        )}

        {/* pause menu */}
        {paused && !intro && (
          <Overlay>
            <h2 className="logo-text text-center font-black uppercase" style={{ fontSize: cq(26, 5, 56) }}>Paused</h2>
            <div className="mx-auto mt-[1.5cqw] grid max-w-[44cqw] gap-[1cqw]" style={{ fontSize: cq(12, 1.8, 20) }}>
              <Btn onClick={() => pause(false)}>▶ Resume</Btn>
              {hud?.canCheckpoint && <Btn variant="green" onClick={toCheckpoint}>⚑ Back to last checkpoint</Btn>}
              <Btn variant="blue" onClick={restart}>↺ Restart level</Btn>
              <div className="grid grid-cols-2 gap-[1cqw]">
                <Btn variant="white" onClick={() => onSound(!sound)} className="!px-2">{sound ? '🔊 Sound ON' : '🔇 Sound OFF'}</Btn>
                <Btn variant="white" onClick={() => onTouch(!touch)} className="!px-2">{touch ? '📱 Touch ON' : '📱 Touch OFF'}</Btn>
              </div>
              <Btn variant="red" onClick={onQuit}>✖ Quit to levels</Btn>
            </div>
          </Overlay>
        )}
      </div>

      {/* Mobile Portrait Bottom Gamepad Bar (below canvas so pool stays clear) */}
      {touch && !intro && !paused && (
        <div className="w-full px-4 pb-2 pt-1 sm:hidden shrink-0">
          <TouchControls game={gameRef} docked />
        </div>
      )}
    </div>
  );
}

function RoundBtn({ children, onClick, title }: { children: ReactNode; onClick: () => void; title: string }) {
  return (
    <button
      title={title}
      onClick={onClick}
      className="cel flex items-center justify-center rounded-full bg-[#ffd23f] font-black active:translate-y-[2px]"
      style={{ width: cq(30, 4.4, 48), height: cq(30, 4.4, 48), fontSize: cq(14, 2.2, 24) }}
    >
      {children}
    </button>
  );
}

function Key({ k, t }: { k: string; t: string }) {
  return (
    <div className="cel rounded-[1cqw] bg-white px-[1cqw] py-[0.6cqw] text-center">
      <div className="font-black text-[#1e88e5]">{k}</div>
      <div className="text-[0.85em]">{t}</div>
    </div>
  );
}

function Overlay({ children }: { children: ReactNode }) {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto bg-[#0b2545]/80 p-[2cqw] backdrop-blur-sm">
      <div className="cel pop w-full max-w-[92%] sm:max-w-[72cqw] rounded-2xl sm:rounded-[2cqw] bg-[#e1f5fe] p-3 sm:p-[2cqw]">{children}</div>
    </div>
  );
}

/* ---------------- Touch controls ---------------- */
function TouchControls({ game, docked }: { game: React.RefObject<Game | null>; docked?: boolean }) {
  const base = useRef<HTMLDivElement>(null);
  const pid = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const upd = (e: RPointerEvent) => {
    const r = base.current!.getBoundingClientRect();
    let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    setKnob({ x: dx, y: dy });
    const dz = 0.28;
    game.current?.input.setAxes(Math.abs(dx) > dz ? dx : 0, Math.abs(dy) > dz ? dy : 0);
  };
  const reset = () => {
    pid.current = null;
    setKnob({ x: 0, y: 0 });
    game.current?.input.setAxes(0, 0);
  };

  const hold = (which: 'jump' | 'int') => ({
    onPointerDown: (e: RPointerEvent) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      if (which === 'jump') game.current?.input.setJump(true);
      else game.current?.input.setInteract(true);
    },
    onPointerUp: () => (which === 'jump' ? game.current?.input.setJump(false) : game.current?.input.setInteract(false)),
    onPointerCancel: () => (which === 'jump' ? game.current?.input.setJump(false) : game.current?.input.setInteract(false)),
  });

  if (docked) {
    return (
      <div className="flex w-full items-center justify-between gap-3">
        <div
          ref={base}
          className="cel relative h-28 w-28 shrink-0 rounded-full bg-white/25 backdrop-blur-sm"
          style={{ touchAction: 'none' }}
          onPointerDown={(e) => {
            pid.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            upd(e);
          }}
          onPointerMove={(e) => pid.current === e.pointerId && upd(e)}
          onPointerUp={reset}
          onPointerCancel={reset}
        >
          <div
            className="cel absolute rounded-full bg-[#ffd23f]"
            style={{
              width: '42%', height: '42%', left: `${29 + knob.x * 29}%`, top: `${29 + knob.y * 29}%`,
            }}
          />
        </div>
        <div className="flex items-center gap-3">
          <button
            {...hold('int')}
            className="cel h-18 w-18 rounded-full bg-[#1e88e5] text-xs font-black uppercase text-white active:translate-y-[3px]"
            style={{ touchAction: 'none' }}
          >
            Interact
          </button>
          <button
            {...hold('jump')}
            className="cel h-22 w-22 rounded-full bg-[#ffd23f] text-sm font-black uppercase text-[#0b2545] active:translate-y-[3px]"
            style={{ touchAction: 'none' }}
          >
            Action
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div
        ref={base}
        className="cel absolute rounded-full bg-white/35 backdrop-blur-sm"
        style={{ left: '3cqw', bottom: '3cqw', width: cq(90, 17, 170), height: cq(90, 17, 170), touchAction: 'none' }}
        onPointerDown={(e) => {
          pid.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          upd(e);
        }}
        onPointerMove={(e) => pid.current === e.pointerId && upd(e)}
        onPointerUp={reset}
        onPointerCancel={reset}
      >
        <div
          className="cel absolute rounded-full bg-[#ffd23f]"
          style={{
            width: '42%', height: '42%', left: `${29 + knob.x * 29}%`, top: `${29 + knob.y * 29}%`,
          }}
        />
      </div>
      <div className="absolute flex items-end gap-[2cqw]" style={{ right: '3cqw', bottom: '3cqw' }}>
        <button
          {...hold('int')}
          className="cel rounded-full bg-[#1e88e5] font-black uppercase text-white active:translate-y-[3px]"
          style={{ width: cq(60, 10, 100), height: cq(60, 10, 100), fontSize: cq(11, 1.7, 18), touchAction: 'none' }}
        >
          Interact
        </button>
        <button
          {...hold('jump')}
          className="cel rounded-full bg-[#ffd23f] font-black uppercase active:translate-y-[3px]"
          style={{ width: cq(70, 12.5, 124), height: cq(70, 12.5, 124), fontSize: cq(12, 2, 20), touchAction: 'none' }}
        >
          Action
        </button>
      </div>
    </>
  );
}
