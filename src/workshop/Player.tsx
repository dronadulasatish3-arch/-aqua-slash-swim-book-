import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import Scene from "./three/Scene";
import { createEngine } from "./three/engine";
import { clearFx } from "./three/Fx";
import { IntroOverlay, Insets, MessageCard, Outro, ShotLabel, StageChip, Subtitle, TitleCard, Watermark } from "./Overlays";
import { AquaAudio } from "./lib/audio";
import { fxBus } from "./lib/fx";
import { speak, stopSpeech, unlockSpeech } from "./lib/speech";
import { episodes } from "./lib/episodes";
import { DURATION, type Episode } from "./lib/types";

const fmt = (s: number) => `0:${String(Math.floor(s)).padStart(2, "0")}`;

export default function Player({
  ep,
  onSelectEpisode,
  onBack,
  onRecordStat,
  autoRecord,
}: {
  ep: Episode;
  onSelectEpisode: (id: string) => void;
  onBack: () => void;
  onRecordStat?: (episodeId: string, completed: boolean) => void;
  autoRecord?: boolean;
}) {
  const engine = useMemo(() => createEngine(DURATION), []);
  const audioRef = useRef<AquaAudio | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const mutedRef = useRef(false);
  const recRef = useRef<MediaRecorder | null>(null);
  const reported = useRef(false);

  const [t, setT] = useState(0);
  const [rate, setRate] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [ended, setEnded] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [recording, setRecording] = useState(false);

  const idx = episodes.findIndex((e) => e.id === ep.id);
  const prev = idx > 0 ? episodes[idx - 1] : null;
  const next = idx < episodes.length - 1 ? episodes[idx + 1] : null;

  useEffect(() => {
    const a = new AquaAudio();
    audioRef.current = a;
    fxBus.onSplash = (p) => a.splash(p);
    return () => {
      fxBus.onSplash = null;
      fxBus.playing = false;
      stopSpeech();
      a.stop();
      audioRef.current = null;
    };
  }, []);

  // UI clock (throttled React updates; the 3D scene reads engine.t directly)
  useEffect(() => {
    const id = window.setInterval(() => {
      setT(engine.t);
      setRate(engine.rate);
    }, 50);
    return () => window.clearInterval(id);
  }, [engine]);

  const report = useCallback(
    (completed: boolean) => {
      onRecordStat?.(ep.id, completed);
    },
    [ep.id, onRecordStat],
  );

  const onStep = useCallback(
    (prevT: number, now: number) => {
      // lip-sync flags
      const talk: Record<string, boolean> = {};
      for (const c of ep.cues) {
        if (c.who !== "narrator" && c.who !== "dispatcher" && now >= c.t && now <= c.t + c.d) talk[c.who] = true;
      }
      engine.talking = talk;
      if (!engine.playing || now <= prevT) return;
      const a = audioRef.current;
      for (const c of ep.cues) {
        if (prevT < c.t && now >= c.t && !mutedRef.current) speak(c);
      }
      for (const [st, kind] of ep.sfx) {
        if (prevT < st && now >= st && a) {
          if (kind === "splash") a.splash(0.9);
          else if (kind === "bigsplash") a.bigSplash();
          else if (kind === "whistle") a.whistle();
          else if (kind === "whoosh") a.whoosh();
          else if (kind === "ding") a.ding();
          else a.beep();
        }
      }
      if (a && ((prevT < 0.2 && now >= 0.2) || (prevT < 34.2 && now >= 34.2))) a.sweep();
    },
    [ep, engine],
  );

  const stopRecording = useCallback(() => {
    const rec = recRef.current;
    if (!rec || rec.state === "inactive") return;
    try {
      rec.requestData?.();
    } catch {
      /* ignore */
    }
    window.setTimeout(() => {
      if (rec.state !== "inactive") {
        rec.stop();
      }
    }, 300);
  }, []);

  const onEnd = useCallback(() => {
    setEnded(true);
    setPlaying(false);
    setT(engine.duration);
    report(true);
    stopRecording();
  }, [engine, report, stopRecording]);

  const play = useCallback(async () => {
    if (!mutedRef.current) unlockSpeech();
    const a = audioRef.current;
    if (a) await a.start();
    if (engine.t >= engine.duration - 0.05) {
      engine.t = 0;
      clearFx();
    }
    if (!started) {
      setStarted(true);
      if (!reported.current) {
        reported.current = true;
        report(false);
      }
    }
    setEnded(false);
    engine.playing = true;
    fxBus.playing = true;
    a?.resume();
    setPlaying(true);
  }, [engine, report, started]);

  const pause = useCallback(() => {
    engine.playing = false;
    fxBus.playing = false;
    stopSpeech();
    audioRef.current?.pause();
    setPlaying(false);
  }, [engine]);

  const seek = useCallback(
    (v: number) => {
      engine.t = v;
      clearFx();
      stopSpeech();
      setT(v);
      setEnded(false);
    },
    [engine],
  );

  const restart = useCallback(() => {
    seek(0);
    play();
  }, [seek, play]);

  const toggleMute = () => {
    const m = !muted;
    setMuted(m);
    mutedRef.current = m;
    audioRef.current?.setMuted(m);
    if (m) stopSpeech();
  };

  const fullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen?.();
  };

  const record = async () => {
    const canvas = containerRef.current?.querySelector("canvas");
    const a = audioRef.current;
    if (!canvas || recording || typeof MediaRecorder === "undefined") return;
    try {
      await a?.start();
    } catch {
      /* continue recording video even if audio unlock is blocked */
    }
    engine.speed = 1;
    setSpeed(1);
    const stream = canvas.captureStream(30);
    a?.dest?.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
    const mime = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"].find((m) => MediaRecorder.isTypeSupported(m));
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(stream, {
        ...(mime ? { mimeType: mime } : {}),
        videoBitsPerSecond: 4_000_000,
      });
    } catch {
      rec = new MediaRecorder(stream);
    }
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };
    rec.onstop = () => {
      const blob = new Blob(chunks, { type: mime || "video/webm" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `aqua-slash-episode-${String(ep.no).padStart(2, "0")}-${ep.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.webm`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      setRecording(false);
      recRef.current = null;
    };
    recRef.current = rec;
    setRecording(true);
    seek(0);
    rec.start(100);
    await play();
  };

  useEffect(() => {
    if (!autoRecord) return;
    const id = window.setTimeout(() => {
      record();
    }, 350);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRecord]);

  const slow = playing && rate < 0.99;

  return (
    <div className="w-full">
      <div
        ref={containerRef}
        className="relative aspect-video w-full overflow-hidden rounded-2xl bg-sky-300 shadow-2xl ring-1 ring-white/20 select-none"
        style={{ containerType: "inline-size" }}
        onClick={() => {
          if (recording) return;
          playing ? pause() : play();
        }}
      >
        <Canvas shadows dpr={[1, 2]} camera={{ fov: 50, near: 0.05, far: 300, position: [0, 5, 16] }} gl={{ antialias: true, preserveDrawingBuffer: true }}>
          <Scene ep={ep} engine={engine} onStep={onStep} onEnd={onEnd} />
        </Canvas>

        {recording && (
          <div className="pointer-events-none absolute right-3 top-3 z-20 rounded-full bg-rose-600/95 px-3 py-1 text-[11px] font-black text-white shadow-lg">
            ● Recording {fmt(t)} / {fmt(DURATION)}
          </div>
        )}

        {/* cinematic vignette */}
        <div className="pointer-events-none absolute inset-0" style={{ boxShadow: "inset 0 0 12cqw rgba(0,20,60,.45)" }} />

        <IntroOverlay t={t} />
        <TitleCard ep={ep} t={t} />
        <StageChip ep={ep} t={t} />
        <ShotLabel ep={ep} t={t} slow={slow} />
        <Insets ep={ep} t={t} />
        <Subtitle ep={ep} t={t} />
        <MessageCard ep={ep} t={t} />
        <Outro ep={ep} t={t} />
        <Watermark t={t} />

        {!started && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-gradient-to-b from-sky-900/60 to-blue-950/80 text-center text-white">
            <div style={{ fontSize: "1.6cqw", letterSpacing: "0.3em", fontWeight: 800, color: "#7fe9ff" }}>
              EPISODE {String(ep.no).padStart(2, "0")} · {ep.collection === "rescue" ? "RESCUE" : "SELF-RESCUE"}
            </div>
            <div style={{ fontSize: "6.5cqw", fontWeight: 900, fontStyle: "italic", lineHeight: 1 }}>{ep.title}</div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                play();
              }}
              className="grid place-items-center rounded-full bg-white text-sky-700 shadow-2xl transition hover:scale-110"
              style={{ width: "8cqw", height: "8cqw", fontSize: "3.5cqw" }}
              aria-label="Play episode"
            >
              ▶
            </button>
            <div style={{ fontSize: "1.3cqw" }} className="opacity-80">
              🔊 Press play to start with narration, music &amp; pool sounds
            </div>
          </div>
        )}
        {ended && (
          <div className="absolute inset-x-0 top-0 flex justify-center" style={{ paddingTop: "1.2cqw" }}>
            <div className="rounded-full bg-black/50 px-4 py-1 text-xs font-bold tracking-widest text-white">EPISODE COMPLETE</div>
          </div>
        )}
      </div>

      {/* controls */}
      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-slate-900 p-3 text-white">
        <button onClick={() => (playing ? pause() : play())} className="w-24 rounded-lg bg-sky-500 px-3 py-2 text-sm font-bold hover:bg-sky-400">
          {playing ? "❚❚ Pause" : ended ? "↺ Replay" : "▶ Play"}
        </button>
        <button onClick={restart} className="rounded-lg bg-slate-700 px-3 py-2 text-sm font-semibold hover:bg-slate-600">⏮ Restart</button>
        <div className="flex min-w-48 flex-1 items-center gap-2">
          <span className="w-10 text-xs tabular-nums text-slate-300">{fmt(t)}</span>
          <input
            type="range"
            min={0}
            max={DURATION}
            step={0.05}
            value={t}
            onChange={(e) => seek(parseFloat(e.target.value))}
            className="h-2 flex-1 cursor-pointer accent-sky-400"
            aria-label="Timeline"
          />
          <span className="w-10 text-xs tabular-nums text-slate-300">{fmt(DURATION)}</span>
        </div>
        <select
          value={speed}
          onChange={(e) => {
            const v = parseFloat(e.target.value);
            setSpeed(v);
            engine.speed = v;
          }}
          className="rounded-lg bg-slate-700 px-2 py-2 text-sm"
          aria-label="Speed"
        >
          <option value={0.5}>0.5×</option>
          <option value={1}>1×</option>
          <option value={1.5}>1.5×</option>
        </select>
        <button onClick={toggleMute} className="rounded-lg bg-slate-700 px-3 py-2 text-sm font-semibold hover:bg-slate-600">{muted ? "🔇 Muted" : "🔊 Sound"}</button>
        <button onClick={fullscreen} className="rounded-lg bg-slate-700 px-3 py-2 text-sm font-semibold hover:bg-slate-600">⛶ Fullscreen</button>
        <button onClick={record} disabled={recording} className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-bold hover:bg-emerald-500 disabled:opacity-60 cursor-pointer" title="Records the 3D episode with audio and downloads a WebM video">
          {recording ? "● Recording Video…" : "⬇ Download Video"}
        </button>
        {prev && (
          <button
            type="button"
            onClick={() => onSelectEpisode(prev.id)}
            className="rounded-lg bg-slate-700 px-3 py-2 text-sm font-bold hover:bg-slate-600 cursor-pointer"
          >
            ⏮ Prev
          </button>
        )}
        {next && (
          <button
            type="button"
            onClick={() => onSelectEpisode(next.id)}
            className="rounded-lg bg-cyan-400 px-3.5 py-2 text-sm font-black text-[#06214a] hover:bg-cyan-300 cursor-pointer"
          >
            Next Video ⏭
          </button>
        )}
      </div>
      <div className="mt-3 flex items-center justify-between text-sm">
        {prev ? (
          <button type="button" onClick={() => onSelectEpisode(prev.id)} className="font-semibold text-sky-700 hover:underline cursor-pointer">
            ← Ep {prev.no}: {prev.title}
          </button>
        ) : (
          <span />
        )}
        {next ? (
          <button type="button" onClick={() => onSelectEpisode(next.id)} className="font-semibold text-sky-700 hover:underline cursor-pointer">
            Ep {next.no}: {next.title} →
          </button>
        ) : (
          <button type="button" onClick={onBack} className="font-semibold text-sky-700 hover:underline cursor-pointer">
            Back to all episodes
          </button>
        )}
      </div>
    </div>
  );
}
