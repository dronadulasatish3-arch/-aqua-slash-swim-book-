import { useCallback, useEffect, useRef, useState } from "react";
import Logo from "./Logo";
import { PanelImage } from "./Poster";
import type { Stage } from "../data/stages";

const OPEN_MS = 2800;
const PANEL_MS = 3400;
const FINAL_MS = 3400;
const durations = [OPEN_MS, PANEL_MS, PANEL_MS, PANEL_MS, PANEL_MS, FINAL_MS];
export const TOTAL_SEC = durations.reduce((a, b) => a + b, 0) / 1000;

const KB = ["kb-a", "kb-b", "kb-c", "kb-d"];

export default function Animatic({ stage, overrides }: { stage: Stage; overrides: Record<string, string> }) {
  const [step, setStep] = useState(-1); // -1 = idle
  const [muted, setMuted] = useState(false);
  const [done, setDone] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const rescue = stage.collection === "rescue";

  const speak = useCallback(
    (text: string) => {
      if (muted || typeof window === "undefined" || !("speechSynthesis" in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      u.voice = voices.find((v) => v.lang === "en-IN") || voices.find((v) => v.lang.startsWith("en")) || null;
      u.rate = 0.98;
      u.pitch = 0.95;
      window.speechSynthesis.speak(u);
    },
    [muted]
  );

  const lineFor = useCallback(
    (s: number) => {
      if (s === 0) return `${stage.title}. ${stage.subtitle}`;
      if (s >= 1 && s <= 4) return stage.voiceOver[s - 1];
      return stage.finalMessage + " Aqua Slash. One drop at a time.";
    },
    [stage]
  );

  // advance
  useEffect(() => {
    if (step < 0) return;
    speak(lineFor(step));
    timer.current = window.setTimeout(() => {
      if (step >= 5) {
        setDone(true);
        setStep(-1);
      } else setStep(step + 1);
    }, durations[step]);
    return () => window.clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // reset on stage change
  useEffect(() => {
    setStep(-1);
    setDone(false);
    window.speechSynthesis?.cancel();
  }, [stage.id]);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  const play = () => {
    setDone(false);
    setStep(0);
  };
  const stop = () => {
    window.clearTimeout(timer.current);
    window.speechSynthesis?.cancel();
    setStep(-1);
  };

  const playing = step >= 0;
  const panelIdx = step >= 1 && step <= 4 ? step - 1 : -1;
  const subtitle =
    step === 0 ? stage.subtitle : panelIdx >= 0 ? stage.panels[panelIdx].caption : step === 5 ? stage.finalMessage : "";
  const phase = step === 0 ? "OPENING" : step === 1 ? "PROBLEM" : step >= 2 && step <= 4 ? "DEMONSTRATION" : step === 5 ? "FINAL MESSAGE" : "";

  const imgFor = (i: number) => {
    const p = stage.panels[i];
    const key = `${stage.id}-${i}`;
    if (overrides[key]) return <PanelImage src={overrides[key]} />;
    if (p.img.length > 1)
      return (
        <div className="flex h-full w-full">
          {p.img.map((s, k) => (
            <div key={k} className="relative flex-1 overflow-hidden">
              <PanelImage src={s} zoom={k === 2 ? 1.4 : 1} />
            </div>
          ))}
        </div>
      );
    return <PanelImage src={p.img[0]} pos={p.pos} zoom={p.zoom} />;
  };

  return (
    <div>
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-2xl ring-1 ring-white/10">
        {/* background media */}
        {!playing && !done && (
          <div className="absolute inset-0">
            <div className="h-full w-full opacity-60">{imgFor(0)}</div>
          </div>
        )}
        {playing && step === 0 && (
          <div className="absolute inset-0 kb-a" key="open">
            <div className="h-full w-full">{imgFor(0)}</div>
          </div>
        )}
        {panelIdx >= 0 && (
          <div className={`absolute inset-0 ${KB[panelIdx]}`} key={`p${panelIdx}`}>
            {imgFor(panelIdx)}
          </div>
        )}
        {step === 5 && (
          <div className="absolute inset-0 kb-b" key="final">
            <div className="h-full w-full">{imgFor(3)}</div>
          </div>
        )}

        {/* water shimmer + grade */}
        <div className="pointer-events-none absolute inset-0 water-shimmer mix-blend-screen opacity-30" />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              step === 0 || step === 5
                ? "linear-gradient(180deg,rgba(6,26,70,.75),rgba(6,26,70,.85))"
                : "linear-gradient(180deg,rgba(0,0,0,.35) 0%,transparent 25%,transparent 60%,rgba(0,0,0,.75) 100%)",
          }}
        />
        <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_120px_rgba(0,0,0,.6)]" />

        {/* top HUD */}
        <div className="absolute left-0 right-0 top-0 flex items-start justify-between p-3 sm:p-5">
          <div>
            <div className="inline-block rounded px-2 py-0.5 text-[10px] font-black tracking-[0.2em] sm:text-xs" style={{ background: rescue ? "#e11d2e" : "#1ea7ff" }}>
              {rescue ? "RESCUE" : "SELF-RESCUE"} · STAGE {stage.stageNo}
            </div>
            {playing && step >= 1 && step <= 4 && (
              <div key={`t${step}`} className="fade-up mt-1 text-xl font-black tracking-tight text-white drop-shadow sm:text-3xl">
                {stage.title}
              </div>
            )}
          </div>
          <div className="hidden sm:block">
            <Logo size={32} />
          </div>
        </div>

        {/* opening / final title cards */}
        {step === 0 && (
          <div key="oc" className="fade-up absolute inset-0 flex flex-col items-center justify-center text-center">
            <div className="text-[10px] font-extrabold tracking-[0.35em] text-[#ffd400] sm:text-sm">AQUA SLASH PRESENTS</div>
            <div className="mt-2 px-4 text-3xl font-black tracking-tight text-white drop-shadow-lg sm:text-6xl">{stage.title}</div>
            <div className="mt-2 text-sm font-medium text-white/85 sm:text-xl">{stage.subtitle}</div>
          </div>
        )}
        {step === 5 && (
          <div key="fc" className="fade-up absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            <div className="rounded px-3 py-1 text-[10px] font-black tracking-[0.3em] sm:text-sm" style={{ background: "#ffd400", color: "#061a46" }}>
              SAFETY MESSAGE
            </div>
            <div className="mt-3 text-2xl font-black leading-tight text-white drop-shadow-lg sm:text-5xl">{stage.finalMessage}</div>
            {stage.warning && <div className="mt-3 max-w-2xl text-xs font-semibold text-[#ffd400] sm:text-lg">{stage.warning[stage.warning.length - 1]}</div>}
            <div className="mt-4 scale-75 sm:scale-100">
              <Logo size={46} />
            </div>
            <div className="mt-1 text-[10px] font-extrabold tracking-[0.3em] text-[#ffd400] sm:text-sm">ONE DROP AT A TIME.</div>
          </div>
        )}

        {/* step badge + subtitles */}
        {panelIdx >= 0 && (
          <div key={`b${panelIdx}`} className="fade-up absolute left-3 top-1/2 -translate-y-1/2 sm:left-5">
            <div className="flex items-center gap-2 rounded-full bg-black/55 py-1 pl-1 pr-3 backdrop-blur">
              <span className="flex h-7 w-7 items-center justify-center rounded-full text-sm font-black text-[#061a46] sm:h-9 sm:w-9" style={{ background: "#ffd400" }}>
                {panelIdx + 1}
              </span>
              <span className="text-xs font-black tracking-widest text-white sm:text-base">{stage.panels[panelIdx].label}</span>
            </div>
          </div>
        )}
        {subtitle && step >= 1 && step <= 4 && (
          <div key={`s${step}`} className="fade-up absolute inset-x-0 bottom-7 flex justify-center px-4 sm:bottom-10">
            <div className="max-w-3xl rounded-lg bg-black/70 px-4 py-2 text-center text-xs font-semibold leading-snug text-white sm:text-lg">{subtitle}</div>
          </div>
        )}

        {/* progress segments */}
        <div className="absolute inset-x-0 bottom-0 flex gap-[3px] px-2 pb-2">
          {durations.map((d, i) => (
            <div key={i} className="h-1 flex-1 overflow-hidden rounded bg-white/25">
              {step === i && <div className="h-full bg-[#ffd400] seg-fill" style={{ animationDuration: `${d}ms` }} />}
              {step > i && <div className="h-full w-full bg-[#ffd400]" />}
              {step < 0 && done && <div className="h-full w-full bg-[#ffd400]" />}
            </div>
          ))}
        </div>

        {/* idle overlay */}
        {!playing && (
          <button onClick={play} className="group absolute inset-0 flex flex-col items-center justify-center bg-[#061a46]/55 text-white backdrop-blur-[1px]">
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-[#ffd400] text-3xl text-[#061a46] shadow-xl transition group-hover:scale-110">
              {done ? "↺" : "▶"}
            </span>
            <span className="mt-3 text-sm font-black tracking-widest">{done ? "REPLAY" : "PLAY ANIMATED PREVIEW"}</span>
            <span className="mt-1 text-xs text-white/70">{TOTAL_SEC.toFixed(1)}s · 16:9 · voice-over + subtitles</span>
          </button>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {playing ? (
          <button onClick={stop} className="rounded-lg bg-white/10 px-4 py-2 text-sm font-bold hover:bg-white/20">
            ■ Stop
          </button>
        ) : (
          <button onClick={play} className="rounded-lg bg-[#ffd400] px-4 py-2 text-sm font-black text-[#061a46] hover:brightness-110">
            ▶ {done ? "Replay" : "Play"}
          </button>
        )}
        <button onClick={() => setMuted(!muted)} className="rounded-lg bg-white/10 px-4 py-2 text-sm font-bold hover:bg-white/20">
          {muted ? "🔇 Voice-over off" : "🔊 Voice-over on"}
        </button>
        <span className="text-xs text-white/60">Phase: {phase || "—"}</span>
      </div>
    </div>
  );
}
