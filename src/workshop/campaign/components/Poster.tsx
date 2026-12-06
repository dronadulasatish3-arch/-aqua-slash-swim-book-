import { forwardRef } from "react";
import Logo from "./Logo";
import { DISCLAIMER_RESCUE, DISCLAIMER_SELF, type Stage } from "../data/stages";

export const POSTER_W = 794; // A4 @ 96dpi
export const POSTER_H = 1123;

export function PanelImage({
  src,
  pos = "50% 50%",
  zoom = 1,
  className = "",
}: {
  src: string;
  pos?: string;
  zoom?: number;
  className?: string;
}) {
  return (
    <img
      src={src}
      alt=""
      draggable={false}
      className={`w-full h-full object-cover ${className}`}
      style={{ objectPosition: pos, transform: `scale(${zoom})`, transformOrigin: pos }}
    />
  );
}

const Poster = forwardRef<HTMLDivElement, { stage: Stage; overrides: Record<string, string> }>(
  ({ stage, overrides }, ref) => {
    const rescue = stage.collection === "rescue";
    const accent = rescue ? "#e11d2e" : "#1ea7ff";
    const trio = ["CALL", "REACH", "THROW"];
    return (
      <div
        ref={ref}
        className="poster relative overflow-hidden text-white"
        style={{
          width: POSTER_W,
          height: POSTER_H,
          background: "linear-gradient(180deg,#061a46 0%,#0a2a6b 55%,#061a46 100%)",
          fontFamily: "Inter, system-ui, sans-serif",
        }}
      >
        {/* HEADER */}
        <div className="relative" style={{ height: 182, padding: "20px 30px 0" }}>
          <div
            className="absolute inset-0 opacity-30"
            style={{
              background:
                "radial-gradient(600px 220px at 85% -20%, #1ea7ff 0%, transparent 70%), repeating-linear-gradient(115deg, transparent 0 22px, rgba(255,255,255,.05) 22px 24px)",
            }}
          />
          <div className="relative flex items-center justify-between">
            <Logo size={44} />
            <div className="text-right">
              <div className="text-[13px] font-extrabold tracking-[0.25em]" style={{ color: "#ffd400" }}>
                ONE DROP AT A TIME.
              </div>
              <div className="text-[10px] tracking-[0.2em] text-white/60">CUT THROUGH FEAR OF WATER</div>
            </div>
          </div>
          <div className="relative mt-4 flex items-end gap-4">
            <div
              className="flex flex-col items-center justify-center rounded-2xl font-black"
              style={{ width: 84, height: 84, background: accent, boxShadow: "0 6px 20px rgba(0,0,0,.4)" }}
            >
              <div className="text-[10px] tracking-widest opacity-90">STAGE</div>
              <div className="text-5xl leading-none">{stage.stageNo}</div>
            </div>
            <div className="min-w-0 flex-1">
              <div
                className="inline-block rounded-full px-3 py-[3px] text-[11px] font-extrabold tracking-[0.22em]"
                style={{ background: accent }}
              >
                {rescue ? "COLLECTION A · RESCUE" : "COLLECTION B · SELF-RESCUE"}
              </div>
              <div className="mt-1 text-[44px] font-black leading-[1.0] tracking-tight">{stage.title}</div>
              <div className="text-[14px] font-medium text-white/80">{stage.subtitle}</div>
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-[5px]" style={{ background: "linear-gradient(90deg,#ffd400,#1ea7ff,#e11d2e)" }} />
        </div>

        {/* PANELS */}
        <div className="flex flex-col items-stretch" style={{ padding: "14px 30px 0", height: 726 }}>
          {stage.panels.map((p, i) => {
            const key = `${stage.id}-${i}`;
            const custom = overrides[key];
            return (
              <div key={key} className="flex flex-col items-center">
                <div
                  className="flex w-full overflow-hidden rounded-xl"
                  style={{ height: 158, background: "#0d2f78", boxShadow: "0 4px 14px rgba(0,0,0,.45)", border: "2px solid rgba(255,255,255,.18)" }}
                >
                  <div className="relative overflow-hidden" style={{ width: 430 }}>
                    {custom ? (
                      <PanelImage src={custom} />
                    ) : p.img.length > 1 ? (
                      <div className="flex h-full w-full gap-[2px]">
                        {p.img.map((src, k) => (
                          <div key={k} className="relative flex-1 overflow-hidden">
                            <PanelImage src={src} pos={k === 0 ? "50% 50%" : k === 1 ? "35% 55%" : "50% 55%"} zoom={k === 2 ? 1.5 : 1} />
                            <div className="absolute bottom-1 left-1 rounded px-1.5 py-0.5 text-[10px] font-black" style={{ background: k === 0 ? "#e11d2e" : k === 1 ? "#1ea7ff" : "#ff7a00" }}>
                              {trio[k]}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <PanelImage src={p.img[0]} pos={p.pos} zoom={p.zoom} />
                    )}
                    <div
                      className="absolute left-0 top-0 flex h-9 w-9 items-center justify-center rounded-br-2xl text-xl font-black text-[#061a46]"
                      style={{ background: "#ffd400" }}
                    >
                      {i + 1}
                    </div>
                    <div className="absolute inset-x-0 bottom-0 h-10" style={{ background: "linear-gradient(transparent,rgba(0,0,0,.45))" }} />
                  </div>
                  <div className="flex flex-1 flex-col justify-center px-4" style={{ background: "linear-gradient(135deg,#0a2a6b,#0d3a95)" }}>
                    <div className="text-[19px] font-black leading-tight tracking-wide" style={{ color: "#ffd400" }}>
                      {p.label}
                    </div>
                    <div className="mt-1 text-[13.5px] font-medium leading-snug text-white">{p.caption}</div>
                  </div>
                </div>
                {i < 3 && (
                  <svg width="44" height="18" viewBox="0 0 44 18" className="my-0.5">
                    <path d="M22 16 L8 3 H36 Z" fill="#ffd400" transform="rotate(0)" />
                    <path d="M22 17 L10 5 H34 Z" fill="#ffd400" />
                  </svg>
                )}
              </div>
            );
          })}
        </div>

        {/* FOOTER */}
        <div className="absolute inset-x-0 bottom-0" style={{ height: 215, padding: "0 30px 14px" }}>
          {stage.warning && (
            <div className="mb-2 rounded-lg px-3 py-2 text-center text-[13px] font-black leading-tight" style={{ background: "#e11d2e", border: "2px solid #ffd400" }}>
              ⚠ {stage.warning.join("  ·  ")}
            </div>
          )}
          <div className="rounded-xl bg-white p-3 text-[#061a46]" style={{ boxShadow: "0 -2px 14px rgba(0,0,0,.3)" }}>
            <div className="mb-1.5 flex items-center gap-2">
              <span className="rounded px-2 py-0.5 text-[12px] font-black tracking-[0.2em] text-[#061a46]" style={{ background: "#ffd400" }}>
                KEY POINTS
              </span>
              <span className="h-[2px] flex-1 bg-[#1ea7ff]/40" />
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1">
              {stage.keyPoints.map((k, i) => (
                <div key={i} className="flex gap-1.5 text-[12px] font-semibold leading-snug">
                  <span className="mt-[1px] flex h-4 w-4 flex-none items-center justify-center rounded-full text-[10px] font-black text-white" style={{ background: "#1ea7ff" }}>
                    ✓
                  </span>
                  {k}
                </div>
              ))}
            </div>
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-3 text-[9.5px] leading-tight text-white/75">
            <span className="flex-1">{rescue ? DISCLAIMER_RESCUE : DISCLAIMER_SELF}</span>
            <span className="font-extrabold tracking-[0.2em]" style={{ color: "#ffd400" }}>
              AQUA SLASH · {stage.num}/10
            </span>
          </div>
        </div>
      </div>
    );
  }
);
Poster.displayName = "Poster";
export default Poster;
