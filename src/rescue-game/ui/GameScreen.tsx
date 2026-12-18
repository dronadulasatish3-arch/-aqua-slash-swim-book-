import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { Game } from '../game/game';
import { sfx } from '../game/audio';
import { CHARS, LEVELS, MODE_INFO } from '../game/data';
import type { HudInfo, LevelResult, Mode } from '../game/types';
import type { Scene } from '../game/scene';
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
  sceneFactory?: (g: Game) => Scene;
  customMeta?: { title: string; blurb: string; subtitle?: string; showUpDown?: boolean };
}

const cq = (min: number, v: number, max: number) => `clamp(${min}px, ${v}cqw, ${max}px)`;

const isTouchScreen = () =>
  typeof window !== 'undefined' &&
  ('ontouchstart' in window ||
    (navigator?.maxTouchPoints ?? 0) > 0 ||
    !!window.matchMedia?.('(pointer: coarse)').matches);

function dispatchGameKey(type: 'keydown' | 'keyup', key: string, code: string) {
  window.dispatchEvent(new KeyboardEvent(type, { key, code, bubbles: true }));
}

function lockHorizontal() {
  try {
    const el = document.documentElement;
    if (el.requestFullscreen && !document.fullscreenElement) {
      el.requestFullscreen()
        .then(() => {
          const ori = screen.orientation as { lock?: (o: string) => Promise<void> } | undefined;
          ori?.lock?.('landscape').catch(() => {});
        })
        .catch(() => {});
    } else {
      const ori = screen.orientation as { lock?: (o: string) => Promise<void> } | undefined;
      ori?.lock?.('landscape').catch(() => {});
    }
  } catch {
    /* ignore */
  }
}

function unlockHorizontal() {
  try {
    const ori = screen.orientation as { unlock?: () => void } | undefined;
    ori?.unlock?.();
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  } catch {
    /* ignore */
  }
}

export function GameScreen({
  mode,
  level,
  charIdx,
  sound,
  touch,
  onSound,
  onTouch,
  onComplete,
  onQuit,
  sceneFactory,
  customMeta,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [hud, setHud] = useState<HudInfo | null>(null);
  const [intro, setIntro] = useState(true);
  const [paused, setPaused] = useState(false);
  const [runKey, setRunKey] = useState(0);
  const [tipOpen, setTipOpen] = useState(false);
  const [demoOn, setDemoOn] = useState(false);
  const [showButtons, setShowButtons] = useState<boolean>(() => touch || isTouchScreen());
  const introRef = useRef(true);
  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;

  const factoryRef = useRef(sceneFactory);
  factoryRef.current = sceneFactory;

  useEffect(() => {
    const canvas = canvasRef.current!;
    const game = new Game(
      canvas,
      mode,
      level,
      CHARS[charIdx],
      {
        onHud: (h) => setHud(h),
        onComplete: (r) => completeRef.current(r),
      },
      factoryRef.current,
    );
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
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        pause(!gameRef.current?.paused);
        return;
      }
      if (/^[0-9*#]$/.test(e.key) || e.key === 'Backspace' || e.key === 'Enter') {
        gameRef.current?.handleKeyChar(e.key);
      }
    };
    window.addEventListener('keydown', kd);
    return () => window.removeEventListener('keydown', kd);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pause]);

  const toggleDemo = () => {
    const next = !demoOn;
    setDemoOn(next);
    if (gameRef.current) gameRef.current.demo = next;
  };

  const toggleButtons = () => {
    const next = !showButtons;
    setShowButtons(next);
    onTouch(next);
  };

  const start = () => {
    lockHorizontal();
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

  const quitGame = () => {
    unlockHorizontal();
    onQuit();
  };

  const toCheckpoint = () => {
    gameRef.current?.restoreCheckpoint();
    pause(false);
  };

  const meta = customMeta ?? LEVELS[mode][level - 1];
  const showUpDown = customMeta?.showUpDown ?? true;
  const pct = hud ? Math.round(hud.progress * 100) : 0;

  return (
    <div className="flex h-full w-full flex-col items-center justify-between sm:justify-center bg-[#06182e] py-2 sm:py-0">
      {/* Mobile Portrait Top HUD (outside canvas) */}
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
          <div className="mt-1.5 flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setTipOpen((o) => !o)}
                className="cel rounded-full bg-[#e1f5fe] px-2.5 py-1 text-[10px] font-black uppercase text-[#0b2545]"
                style={{ touchAction: 'manipulation', userSelect: 'none' }}
              >
                💡 {tipOpen ? 'Hide' : 'Tip'}
              </button>
              <button
                onClick={toggleButtons}
                className={`cel rounded-full px-2.5 py-1 text-[10px] font-black uppercase text-[#0b2545] ${
                  showButtons ? 'bg-[#ffd23f]' : 'bg-white'
                }`}
                style={{ touchAction: 'manipulation', userSelect: 'none' }}
              >
                🎮 Buttons {showButtons ? 'ON' : 'OFF'}
              </button>
              {customMeta && (
                <button
                  onClick={toggleDemo}
                  className={`cel rounded-full px-2.5 py-1 text-[10px] font-black uppercase text-[#0b2545] ${
                    demoOn ? 'bg-emerald-300' : 'bg-white'
                  }`}
                  style={{ touchAction: 'manipulation', userSelect: 'none' }}
                >
                  {demoOn ? '⏸ Stop Demo' : '🎬 Demo'}
                </button>
              )}
            </div>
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

      {/* Fullscreen 16:9 Game Canvas */}
      <div
        className="@container relative overflow-hidden bg-[#0b2545] shrink-0"
        style={{ width: 'min(100vw, calc(100dvh * 16 / 9))', maxHeight: '100%', aspectRatio: '16 / 9', containerType: 'inline-size' }}
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full"
          style={{ touchAction: 'none' }}
          onPointerDown={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const cx = ((e.clientX - rect.left) / rect.width) * 960;
            const cy = ((e.clientY - rect.top) / rect.height) * 540;
            gameRef.current?.handleCanvasTap(cx, cy);
          }}
        />

        {/* Desktop / Landscape HUD */}
        {hud && !intro && (
          <div className="hidden sm:block">
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start gap-[1cqw] p-[1cqw]">
              <div className="cel min-w-0 flex-1 rounded-[1.2cqw] bg-white/95 px-[1.2cqw] py-[0.6cqw]" style={{ maxWidth: '48cqw' }}>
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
              <div className="cel rounded-[1.2cqw] bg-white/95 px-[1.2cqw] py-[0.6cqw] text-center" style={{ minWidth: '14cqw' }}>
                <div className="font-black uppercase" style={{ fontSize: cq(8, 1.1, 13) }}>
                  Step {Math.min(hud.step, hud.steps)}/{hud.steps}
                </div>
                <div className="mt-[0.3cqw] h-[1cqw] min-h-[6px] overflow-hidden rounded-full border-2 border-[#0b2545] bg-[#eceff1]">
                  <div className="h-full bg-[#43a047] transition-all duration-500" style={{ width: `${pct}%` }} />
                </div>
                <div className="font-black text-[#0b2545]" style={{ fontSize: cq(9, 1.3, 15) }}>⭐ {hud.xp} XP</div>
              </div>
              <div className="pointer-events-auto flex items-center gap-[0.6cqw]">
                {customMeta && (
                  <button
                    onClick={toggleDemo}
                    className={`cel rounded-full px-[1.1cqw] py-[0.45cqw] font-black uppercase text-[#0b2545] cursor-pointer transition ${
                      demoOn ? 'bg-emerald-300' : 'bg-white/95'
                    }`}
                    style={{ fontSize: cq(9, 1.1, 13), touchAction: 'manipulation', userSelect: 'none' }}
                    title="Watch automated demonstration of this Drop"
                  >
                    {demoOn ? '⏸ DEMO ON' : '🎬 WATCH DEMO'}
                  </button>
                )}
                <button
                  onClick={toggleButtons}
                  className={`cel rounded-full px-[1.1cqw] py-[0.45cqw] font-black uppercase text-[#0b2545] cursor-pointer transition ${
                    showButtons ? 'bg-[#ffd23f]' : 'bg-white/90 opacity-85'
                  }`}
                  style={{ fontSize: cq(9, 1.1, 13), touchAction: 'manipulation', userSelect: 'none' }}
                  title="Show or hide on-screen arcade buttons"
                >
                  🎮 BUTTONS
                </button>
                <RoundBtn title="Sound" onClick={() => onSound(!sound)}>{sound ? '🔊' : '🔇'}</RoundBtn>
                <RoundBtn title="Restart level" onClick={restart}>↺</RoundBtn>
                <RoundBtn title="Pause / Exit (Esc)" onClick={() => pause(true)}>⏸</RoundBtn>
              </div>
            </div>

            {/* Coach tip */}
            <div className="absolute left-[1cqw]" style={{ top: '9.2cqw' }}>
              {tipOpen ? (
                <button
                  onClick={() => setTipOpen(false)}
                  className="cel pop block rounded-[1.2cqw] bg-[#e1f5fe] px-[1.2cqw] py-[0.7cqw] text-left cursor-pointer"
                  style={{ maxWidth: '34cqw' }}
                >
                  <div className="font-black uppercase text-[#1e88e5]" style={{ fontSize: cq(8, 1.05, 12) }}>💡 Coach tip</div>
                  <div className="font-bold leading-snug" style={{ fontSize: cq(9, 1.3, 15) }}>{hud.tip}</div>
                </button>
              ) : (
                <button
                  onClick={() => setTipOpen(true)}
                  className="cel rounded-full bg-[#e1f5fe] px-[1.2cqw] py-[0.3cqw] font-black uppercase cursor-pointer"
                  style={{ fontSize: cq(9, 1.2, 14) }}
                >
                  💡 Coach tip
                </button>
              )}
            </div>
          </div>
        )}

        {/* Desktop / Landscape Arcade Buttons Overlay */}
        {showButtons && !intro && !paused && (
          <div className="hidden sm:block">
            <ArcadeButtons showUpDown={showUpDown} />
          </div>
        )}
      </div>

      {/* Mobile Portrait Bottom Arcade Buttons */}
      {showButtons && !intro && !paused && (
        <div className="w-full px-3 pb-2 pt-1 sm:hidden shrink-0">
          <ArcadeButtons showUpDown={showUpDown} docked />
        </div>
      )}

      {/* Intro / Safety Modal */}
      {intro && (
        <Overlay>
          <div className="text-center">
            <div className="font-black uppercase tracking-widest text-[#1e88e5] text-xs sm:text-sm">
              {customMeta?.subtitle ?? `${MODE_INFO[mode].name} · Level ${level}`}
            </div>
            <h2 className="font-black uppercase text-[#0b2545] text-2xl sm:text-4xl mt-1">{meta.title}</h2>
            <p className="mx-auto mt-1.5 max-w-md font-bold text-[#0b2545]/80 text-xs sm:text-sm">{meta.blurb}</p>

            <div className="mt-3 grid grid-cols-3 gap-2 text-left text-[11px] sm:text-xs">
              <Key k="◀ / ▶" t="Move Left / Right" />
              <Key k="⚡ USE (E)" t="Pick Up / Call Help" />
              <Key k="★ ACTION" t="Jump / Swim / Float" />
            </div>

            <div className="mt-4 flex justify-center gap-3">
              <Btn variant="white" onClick={quitGame}>◀ Levels</Btn>
              <Btn onClick={start}>▶ Play Horizontal</Btn>
            </div>
          </div>
        </Overlay>
      )}

      {/* Pause Modal */}
      {paused && !intro && (
        <Overlay>
          <div className="text-center">
            <h2 className="font-black uppercase text-[#0b2545] text-2xl sm:text-3xl">Paused</h2>
            <div className="mt-4 flex flex-col gap-2.5">
              <Btn onClick={() => pause(false)}>▶ Resume</Btn>
              {hud?.canCheckpoint && (
                <Btn variant="white" onClick={toCheckpoint}>⚑ Last Checkpoint</Btn>
              )}
              <Btn variant="blue" onClick={restart}>↺ Restart Level</Btn>
              <div className="grid grid-cols-2 gap-2">
                <Btn variant="white" onClick={() => onSound(!sound)}>{sound ? '🔊 Sound On' : '🔇 Sound Off'}</Btn>
                <Btn variant="white" onClick={toggleButtons}>
                  {showButtons ? '🎮 Buttons ON' : '🎮 Buttons OFF'}
                </Btn>
              </div>
              <Btn variant="red" onClick={quitGame}>✕ Exit Game to Levels</Btn>
            </div>
          </div>
        </Overlay>
      )}
    </div>
  );
}

function RoundBtn({ children, onClick, title }: { children: ReactNode; onClick: () => void; title: string }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className="cel flex items-center justify-center rounded-full bg-white font-black transition active:translate-y-[2px] cursor-pointer"
      style={{ width: cq(32, 4.4, 46), height: cq(32, 4.4, 46), fontSize: cq(13, 1.8, 20) }}
    >
      {children}
    </button>
  );
}

function Key({ k, t }: { k: string; t: string }) {
  return (
    <div className="cel rounded-xl bg-white p-2 text-center">
      <div className="font-black text-[#1e88e5]">{k}</div>
      <div className="mt-0.5 text-[10px] font-bold text-[#0b2545]/80">{t}</div>
    </div>
  );
}

function Overlay({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-[#0b2545]/85 p-3 backdrop-blur-sm">
      <div className="cel pop w-full max-w-md rounded-2xl bg-[#e1f5fe] p-4 sm:p-6">{children}</div>
    </div>
  );
}

/* ---------------- Arcade Controls (Pointer + Keyboard Event Mapped) ---------------- */
function ArcadeButtons({ showUpDown, docked }: { showUpDown: boolean; docked?: boolean }) {
  const bindKey = (key: string, code: string) => {
    const down = (e: RPointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      dispatchGameKey('keydown', key, code);
    };
    const up = (e: RPointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      dispatchGameKey('keyup', key, code);
    };
    return {
      onPointerDown: down,
      onPointerUp: up,
      onPointerCancel: up,
      onPointerLeave: up,
    };
  };

  const baseStyle: React.CSSProperties = {
    touchAction: 'manipulation',
    userSelect: 'none',
    WebkitUserSelect: 'none',
  };

  if (docked) {
    return (
      <div className="flex w-full items-center justify-between gap-2">
        {/* Left: Move Left & Move Right */}
        <div className="flex items-center gap-2">
          <button
            {...bindKey('ArrowLeft', 'ArrowLeft')}
            style={baseStyle}
            className="cel flex h-15 w-15 items-center justify-center rounded-2xl bg-white text-xl font-black text-[#0b2545] active:translate-y-[3px]"
            aria-label="Move Left"
          >
            ◀
          </button>
          <button
            {...bindKey('ArrowRight', 'ArrowRight')}
            style={baseStyle}
            className="cel flex h-15 w-15 items-center justify-center rounded-2xl bg-white text-xl font-black text-[#0b2545] active:translate-y-[3px]"
            aria-label="Move Right"
          >
            ▶
          </button>
        </div>

        {/* Right: (UP/DOWN in Self-Rescue / Glass) + USE + ACTION */}
        <div className="flex items-center gap-1.5">
          {showUpDown && (
            <>
              <button
                {...bindKey('ArrowUp', 'ArrowUp')}
                style={baseStyle}
                className="cel flex h-13 w-12 flex-col items-center justify-center rounded-2xl bg-cyan-300 text-[9px] font-black uppercase text-[#0b2545] active:translate-y-[3px]"
                aria-label="Swim Up"
              >
                <span className="text-sm leading-none">▲</span>
                <span>UP</span>
              </button>
              <button
                {...bindKey('ArrowDown', 'ArrowDown')}
                style={baseStyle}
                className="cel flex h-13 w-12 flex-col items-center justify-center rounded-2xl bg-orange-300 text-[9px] font-black uppercase text-[#0b2545] active:translate-y-[3px]"
                aria-label="Swim Down"
              >
                <span className="text-sm leading-none">▼</span>
                <span>DOWN</span>
              </button>
            </>
          )}
          <button
            {...bindKey('e', 'KeyE')}
            style={baseStyle}
            className="cel flex h-14 w-14 flex-col items-center justify-center rounded-full bg-[#1e88e5] text-[9px] font-black uppercase text-white active:translate-y-[3px]"
            aria-label="Use / Interact"
          >
            <span className="text-sm leading-none">⚡</span>
            <span>USE</span>
          </button>
          <button
            {...bindKey(' ', 'Space')}
            style={baseStyle}
            className="cel flex h-16 w-16 flex-col items-center justify-center rounded-full bg-[#ffd23f] text-[9px] font-black uppercase text-[#0b2545] active:translate-y-[3px]"
            aria-label="Action / Swim / Jump"
          >
            <span className="text-base leading-none">★</span>
            <span>ACTION</span>
          </button>
        </div>
      </div>
    );
  }

  // Landscape / Desktop responsive clamp() overlay
  return (
    <>
      {/* Bottom-Left: Move Left & Move Right */}
      <div
        className="pointer-events-auto absolute flex items-center"
        style={{
          left: 'clamp(8px, 2.2cqw, 24px)',
          bottom: 'clamp(8px, 2cqw, 22px)',
          gap: 'clamp(6px, 1.2cqw, 14px)',
        }}
      >
        <button
          {...bindKey('ArrowLeft', 'ArrowLeft')}
          style={{
            ...baseStyle,
            width: 'clamp(46px, 6.8cqw, 76px)',
            height: 'clamp(46px, 6.8cqw, 76px)',
            fontSize: 'clamp(16px, 2.2cqw, 26px)',
          }}
          className="cel flex items-center justify-center rounded-2xl bg-white/95 font-black text-[#0b2545] active:translate-y-[3px] cursor-pointer"
          aria-label="Move Left"
        >
          ◀
        </button>
        <button
          {...bindKey('ArrowRight', 'ArrowRight')}
          style={{
            ...baseStyle,
            width: 'clamp(46px, 6.8cqw, 76px)',
            height: 'clamp(46px, 6.8cqw, 76px)',
            fontSize: 'clamp(16px, 2.2cqw, 26px)',
          }}
          className="cel flex items-center justify-center rounded-2xl bg-white/95 font-black text-[#0b2545] active:translate-y-[3px] cursor-pointer"
          aria-label="Move Right"
        >
          ▶
        </button>
      </div>

      {/* Bottom-Right: (UP/DOWN in Self-Rescue / Glass), USE, ACTION */}
      <div
        className="pointer-events-auto absolute flex items-end"
        style={{
          right: 'clamp(8px, 2.2cqw, 24px)',
          bottom: 'clamp(8px, 2cqw, 22px)',
          gap: 'clamp(5px, 1cqw, 12px)',
        }}
      >
        {showUpDown && (
          <>
            <button
              {...bindKey('ArrowUp', 'ArrowUp')}
              style={{
                ...baseStyle,
                width: 'clamp(42px, 6cqw, 66px)',
                height: 'clamp(42px, 6cqw, 66px)',
                fontSize: 'clamp(8px, 1cqw, 11px)',
              }}
              className="cel flex flex-col items-center justify-center rounded-2xl bg-cyan-300/95 font-black uppercase text-[#0b2545] active:translate-y-[3px] cursor-pointer"
              aria-label="Swim Up"
            >
              <span style={{ fontSize: 'clamp(12px, 1.5cqw, 17px)' }} className="leading-none">▲</span>
              <span>UP</span>
            </button>
            <button
              {...bindKey('ArrowDown', 'ArrowDown')}
              style={{
                ...baseStyle,
                width: 'clamp(42px, 6cqw, 66px)',
                height: 'clamp(42px, 6cqw, 66px)',
                fontSize: 'clamp(8px, 1cqw, 11px)',
              }}
              className="cel flex flex-col items-center justify-center rounded-2xl bg-orange-300/95 font-black uppercase text-[#0b2545] active:translate-y-[3px] cursor-pointer"
              aria-label="Swim Down"
            >
              <span style={{ fontSize: 'clamp(12px, 1.5cqw, 17px)' }} className="leading-none">▼</span>
              <span>DOWN</span>
            </button>
          </>
        )}
        <button
          {...bindKey('e', 'KeyE')}
          style={{
            ...baseStyle,
            width: 'clamp(46px, 6.8cqw, 76px)',
            height: 'clamp(46px, 6.8cqw, 76px)',
            fontSize: 'clamp(9px, 1.1cqw, 12px)',
          }}
          className="cel flex flex-col items-center justify-center rounded-full bg-[#1e88e5]/95 font-black uppercase text-white active:translate-y-[3px] cursor-pointer"
          aria-label="Use / Interact"
        >
          <span style={{ fontSize: 'clamp(13px, 1.6cqw, 18px)' }} className="leading-none">⚡</span>
          <span>USE</span>
        </button>
        <button
          {...bindKey(' ', 'Space')}
          style={{
            ...baseStyle,
            width: 'clamp(52px, 7.8cqw, 86px)',
            height: 'clamp(52px, 7.8cqw, 86px)',
            fontSize: 'clamp(9px, 1.15cqw, 13px)',
          }}
          className="cel flex flex-col items-center justify-center rounded-full bg-[#ffd23f]/95 font-black uppercase text-[#0b2545] active:translate-y-[3px] cursor-pointer"
          aria-label="Action / Swim / Jump"
        >
          <span style={{ fontSize: 'clamp(14px, 1.8cqw, 20px)' }} className="leading-none">★</span>
          <span>ACTION</span>
        </button>
      </div>
    </>
  );
}
