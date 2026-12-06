"use client";

import type { CSSProperties, ReactNode } from "react";
import type { Episode, Speaker } from "./lib/types";
import { STAGE_LEN, STAGE_START } from "./lib/types";

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = (x: number) => {
  const c = clamp(x);
  return c * c * (3 - 2 * c);
};
const cq = (n: number) => `${n}cqw`;

export function DropMark({ size = 6 }: { size?: number }) {
  return (
    <svg viewBox="0 0 100 120" style={{ width: cq(size), height: cq(size * 1.2) }}>
      <defs>
        <linearGradient id="dg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8be9ff" />
          <stop offset="1" stopColor="#0a7fe0" />
        </linearGradient>
      </defs>
      <path d="M50 4 C50 4 12 52 12 78 a38 38 0 0 0 76 0 C88 52 50 4 50 4Z" fill="url(#dg)" stroke="#fff" strokeWidth="5" />
      <path d="M22 96 L78 36" stroke="#fff" strokeWidth="9" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ size = 1 }: { size?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: cq(1.2 * size), filter: "drop-shadow(0 0.5cqw 1cqw rgba(0,30,90,.5))" }}>
      <DropMark size={7 * size} />
      <div style={{ lineHeight: 0.9, fontWeight: 900, fontStyle: "italic", letterSpacing: "-0.02em", fontSize: cq(8 * size) }}>
        <span style={{ color: "#fff" }}>AQUA</span>
        <br />
        <span style={{ color: "#7fe9ff", marginLeft: cq(2 * size) }}>SLASH</span>
      </div>
    </div>
  );
}

export function IntroOverlay({ t }: { t: number }) {
  if (t > 3.7) return null;
  const X = t < 1.1 ? -200 + ease(t / 1.1) * 1900 : t < 2.2 ? 1700 : 1700 + ease((t - 2.2) / 1.1) * 1800;
  const logoO = clamp((t - 0.5) / 0.4) * (1 - clamp((t - 2.5) / 0.6));
  const l1 = clamp((t - 1.0) / 0.4) * (1 - clamp((t - 2.5) / 0.6));
  const l2 = clamp((t - 1.5) / 0.4) * (1 - clamp((t - 2.5) / 0.6));
  const path = "M-1700,0 H0 C140,150 -140,300 0,450 C140,600 -140,750 0,900 H-1700 Z";
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <svg viewBox="0 0 1600 900" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="wv" x1="0" x2="1">
            <stop offset="0" stopColor="#0a3d91" />
            <stop offset="1" stopColor="#12a4e8" />
          </linearGradient>
        </defs>
        <g transform={`translate(${X},0)`}>
          <path d={path} fill="#a8f0ff" opacity=".6" transform="translate(110,0)" />
          <path d={path} fill="#ffffff" opacity=".9" transform="translate(55,0)" />
          <path d={path} fill="url(#wv)" />
        </g>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ opacity: logoO, transform: `scale(${0.9 + 0.1 * ease((t - 0.5) / 1.2)})` }}>
        <Logo size={1.15} />
        <div style={{ opacity: l1, marginTop: cq(2.2), fontWeight: 900, letterSpacing: "0.25em", color: "#fff", fontSize: cq(2.1), textShadow: "0 0.2cqw 0.6cqw rgba(0,0,0,.4)" }}>CUT THROUGH FEAR OF WATER</div>
        <div style={{ opacity: l2, marginTop: cq(0.7), fontWeight: 800, letterSpacing: "0.4em", color: "#8aecff", fontSize: cq(1.6) }}>ONE DROP AT A TIME</div>
      </div>
    </div>
  );
}

export function TitleCard({ ep, t }: { ep: Episode; t: number }) {
  if (t < 3 || t > 6.1) return null;
  const e = ease((t - 3) / 0.6);
  const out = 1 - clamp((t - 5.5) / 0.5);
  const col = ep.collection === "rescue" ? "#ff7a1a" : "#12b5ea";
  return (
    <div className="pointer-events-none absolute left-0 bottom-[12%]" style={{ opacity: out, transform: `translateX(${(1 - e) * -40}cqw)`, paddingLeft: cq(4) }}>
      <div style={{ display: "inline-block", background: col, color: "#fff", fontWeight: 900, letterSpacing: "0.2em", fontSize: cq(1.5), padding: `${cq(0.5)} ${cq(1.4)}`, borderRadius: cq(0.6), transform: "skewX(-12deg)" }}>
        EPISODE {String(ep.no).padStart(2, "0")} · {ep.collection === "rescue" ? "RESCUE" : "SELF-RESCUE"}
      </div>
      <div style={{ fontWeight: 900, fontStyle: "italic", color: "#fff", fontSize: cq(6.4), lineHeight: 1, marginTop: cq(0.8), textShadow: "0 0.5cqw 1.2cqw rgba(0,40,100,.7)", letterSpacing: "-0.02em" }}>{ep.title}</div>
      <div style={{ height: cq(0.5), width: cq(30 * e), background: col, marginTop: cq(0.8), borderRadius: cq(0.3) }} />
      <div style={{ color: "#e6f7ff", fontWeight: 700, fontSize: cq(1.9), marginTop: cq(0.8), textShadow: "0 0.2cqw 0.6cqw rgba(0,0,0,.6)" }}>{ep.tagline}</div>
    </div>
  );
}

export function StageChip({ ep, t }: { ep: Episode; t: number }) {
  if (t < STAGE_START || t >= 30) return null;
  const i = Math.min(3, Math.floor((t - STAGE_START) / STAGE_LEN));
  const lt = t - (STAGE_START + i * STAGE_LEN);
  const st = ep.steps[i];
  const e = ease(lt / 0.5);
  const unsafe = st.label.startsWith("UNSAFE");
  const col = unsafe ? "#ef4444" : ep.collection === "rescue" ? "#ff7a1a" : "#12b5ea";
  return (
    <div className="pointer-events-none absolute left-0 top-[4%]" style={{ transform: `translateX(${(1 - e) * -30}cqw)`, opacity: e, paddingLeft: cq(2.5) }}>
      <div style={{ display: "flex", alignItems: "center", gap: cq(1) }}>
        <div style={{ background: col, color: "#fff", fontWeight: 900, fontSize: cq(2.6), width: cq(4.4), height: cq(4.4), borderRadius: cq(1), display: "grid", placeItems: "center", transform: "skewX(-8deg)" }}>{i + 1}</div>
        <div>
          <div style={{ color: "#fff", fontWeight: 900, fontStyle: "italic", fontSize: cq(3.1), letterSpacing: "0.02em", textShadow: "0 0.3cqw 0.8cqw rgba(0,0,0,.7)", lineHeight: 1 }}>{st.label}</div>
          <div style={{ color: "#fff", fontWeight: 700, fontSize: cq(1.45), marginTop: cq(0.3), textShadow: "0 0.2cqw 0.6cqw rgba(0,0,0,.8)", maxWidth: cq(46) }}>{st.caption}</div>
        </div>
      </div>
      <div style={{ display: "flex", gap: cq(0.5), marginTop: cq(0.9) }}>
        {[0, 1, 2, 3].map((k) => (
          <div key={k} style={{ height: cq(0.5), width: cq(5), borderRadius: cq(0.3), background: k < i ? col : k === i ? "rgba(255,255,255,.3)" : "rgba(255,255,255,.25)", overflow: "hidden" }}>
            {k === i && <div style={{ height: "100%", width: `${(lt / STAGE_LEN) * 100}%`, background: col }} />}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ShotLabel({ ep, t, slow }: { ep: Episode; t: number; slow: boolean }) {
  if (t < 0.5 || t > 34) return null;
  let shot = ep.shots[0];
  for (const s of ep.shots) if (t >= s.t0) shot = s;
  return (
    <div className="pointer-events-none absolute right-0 top-[4%]" style={{ paddingRight: cq(2.5), textAlign: "right" }}>
      <div style={{ display: "inline-flex", alignItems: "center", gap: cq(0.6), background: "rgba(0,20,50,.55)", color: "#fff", fontWeight: 800, fontSize: cq(1.2), letterSpacing: "0.12em", padding: `${cq(0.4)} ${cq(1)}`, borderRadius: cq(0.5) }}>
        <span style={{ width: cq(0.8), height: cq(0.8), borderRadius: "50%", background: "#ef4444", display: "inline-block", opacity: Math.sin(t * 6) > 0 ? 1 : 0.4 }} />
        {shot.type}
      </div>
      {slow && (
        <div style={{ marginTop: cq(0.6), display: "inline-block", background: "#f59e0b", color: "#1f1300", fontWeight: 900, fontSize: cq(1.2), letterSpacing: "0.15em", padding: `${cq(0.3)} ${cq(1)}`, borderRadius: cq(0.5), float: "right", clear: "both" }}>
          ◐ SLOW MOTION
        </div>
      )}
    </div>
  );
}

const SPEAKER: Record<Speaker, { name: string; color: string }> = {
  narrator: { name: "NARRATOR", color: "#7fe9ff" },
  bystander: { name: "BYSTANDER", color: "#6ee7a0" },
  swimmer: { name: "SWIMMER", color: "#93c5fd" },
  lifeguard: { name: "LIFEGUARD", color: "#fca5a5" },
  dispatcher: { name: "112", color: "#fde68a" },
};

export function Subtitle({ ep, t }: { ep: Episode; t: number }) {
  let cue = null as Episode["cues"][number] | null;
  for (const c of ep.cues) if (t >= c.t && t <= c.t + c.d + 0.4) cue = c;
  if (!cue) return null;
  const sp = SPEAKER[cue.who];
  const o = clamp((t - cue.t) / 0.2) * (1 - clamp((t - (cue.t + cue.d + 0.1)) / 0.3));
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[4.5%] flex justify-center" style={{ opacity: o }}>
      <div style={{ background: "rgba(5,15,40,.72)", borderRadius: cq(1), padding: `${cq(0.7)} ${cq(1.8)}`, maxWidth: cq(78), textAlign: "center", backdropFilter: "blur(3px)", border: `${cq(0.1)} solid ${sp.color}55` }}>
        {cue.who !== "narrator" && <span style={{ color: sp.color, fontWeight: 900, fontSize: cq(1.15), letterSpacing: "0.15em", marginRight: cq(0.9) }}>{sp.name}</span>}
        <span style={{ color: "#fff", fontWeight: 700, fontSize: cq(2.1), fontStyle: cue.who === "narrator" ? "normal" : "italic" }}>{cue.who === "narrator" ? cue.text : `“${cue.text}”`}</span>
      </div>
    </div>
  );
}

function Panel({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div style={{ position: "absolute", background: "rgba(5,20,50,.78)", border: `${cq(0.12)} solid rgba(255,255,255,.3)`, borderRadius: cq(1.2), color: "#fff", backdropFilter: "blur(4px)", ...style }}>{children}</div>
  );
}

function energyAt(t: number) {
  const pts: [number, number][] = [[6, 100], [9, 62], [12, 38], [14, 30], [18, 32], [24, 46], [30, 62]];
  if (t <= pts[0][0]) return 100;
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, va] = pts[i];
    const [b, vb] = pts[i + 1];
    if (t >= a && t <= b) return va + ((t - a) / (b - a)) * (vb - va);
  }
  return pts[pts.length - 1][1];
}

export function Insets({ ep, t }: { ep: Episode; t: number }) {
  const out: ReactNode[] = [];
  ep.insets.forEach((ins, idx) => {
    if (t < ins.t0 || t > ins.t1) return;
    const lt = t - ins.t0;
    const fade = clamp(lt / 0.35) * (1 - clamp((t - (ins.t1 - 0.35)) / 0.35));
    if (ins.kind === "phone112") {
      const digits = "112".slice(0, Math.min(3, Math.floor(lt / 0.55)));
      const stage = lt < 2.2 ? "dial" : lt < 3.6 ? "calling" : "connected";
      out.push(
        <Panel key={idx} style={{ right: cq(3), top: cq(11), width: cq(15), padding: cq(1.2), opacity: fade, transform: `translateY(${(1 - ease(lt / 0.5)) * 4}cqw)` }}>
          <div style={{ fontSize: cq(1), fontWeight: 800, letterSpacing: "0.15em", color: "#fde68a" }}>EMERGENCY · INDIA</div>
          <div style={{ fontSize: cq(5), fontWeight: 900, letterSpacing: "0.15em", textAlign: "center", margin: `${cq(0.8)} 0`, minHeight: cq(6), fontFamily: "monospace" }}>{digits || "—"}</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: cq(0.5) }}>
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((k) => (
              <div key={k} style={{ background: ["1", "2"].includes(k) && stage === "dial" && digits.includes(k) ? "#22c55e" : "rgba(255,255,255,.15)", borderRadius: cq(0.6), textAlign: "center", fontWeight: 800, fontSize: cq(1.3), padding: `${cq(0.3)} 0` }}>{k}</div>
            ))}
          </div>
          <div style={{ marginTop: cq(1), textAlign: "center", fontWeight: 900, fontSize: cq(1.35), color: stage === "connected" ? "#4ade80" : "#fff", opacity: stage === "calling" ? 0.5 + 0.5 * Math.sin(t * 9) : 1 }}>
            {stage === "dial" ? "DIALLING…" : stage === "calling" ? "CALLING 112…" : "● CONNECTED"}
          </div>
          {stage === "connected" && <div style={{ fontSize: cq(1), textAlign: "center", marginTop: cq(0.3), color: "#cbd5e1" }}>State clearly: WHERE + WHAT</div>}
        </Panel>,
      );
    } else if (ins.kind === "energy") {
      const e = energyAt(t);
      const col = e > 60 ? "#22c55e" : e > 38 ? "#f59e0b" : "#ef4444";
      out.push(
        <Panel key={idx} style={{ left: cq(2.5), bottom: cq(11.5), width: cq(22), padding: `${cq(0.9)} ${cq(1.2)}`, opacity: fade }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 900, fontSize: cq(1.15), letterSpacing: "0.12em" }}>
            <span>⚡ ENERGY</span>
            <span style={{ color: col }}>{Math.round(e)}%</span>
          </div>
          <div style={{ height: cq(1.3), background: "rgba(255,255,255,.15)", borderRadius: cq(0.7), marginTop: cq(0.5), overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${e}%`, background: col, borderRadius: cq(0.7), transition: "background .3s" }} />
          </div>
          <div style={{ fontSize: cq(1.05), fontWeight: 700, marginTop: cq(0.5), color: "#cbd5e1" }}>{t < 12.5 ? "Panic burns energy fast" : t < 18 ? "Thrashing stopped — energy stabilises" : "Calm saves energy"}</div>
        </Panel>,
      );
    } else if (ins.kind === "breath") {
      const phase = (ep.breath ?? []).find(([a, b]) => t >= a && t <= b);
      let scale = 0.6;
      let label = "RESTING BREATH";
      let sub = "relax";
      let col = "#7fe9ff";
      let count = "";
      if (phase) {
        const k = clamp((t - phase[0]) / (phase[1] - phase[0]));
        const secs = Math.min(4, Math.floor(t - phase[0]) + 1);
        count = String(secs);
        if (phase[2] === "out") {
          scale = 1 - 0.5 * ease(k);
          label = "BREATHE OUT";
          sub = "slowly · through the NOSE";
          col = "#a5f3fc";
        } else {
          scale = 0.5 + 0.5 * ease(k);
          label = "BREATHE IN";
          sub = "gently · through the MOUTH";
          col = "#86efac";
        }
      } else {
        const prev = (ep.breath ?? []).filter(([, b]) => b < t).pop();
        scale = prev ? (prev[2] === "out" ? 0.5 : 1) : 0.75;
      }
      out.push(
        <Panel key={idx} style={{ right: cq(3), top: cq(11), width: cq(17), padding: cq(1.2), textAlign: "center", opacity: fade }}>
          <div style={{ position: "relative", height: cq(11), display: "grid", placeItems: "center" }}>
            <div style={{ width: cq(10 * scale), height: cq(10 * scale), borderRadius: "50%", background: `radial-gradient(circle at 35% 30%, #fff, ${col})`, boxShadow: `0 0 ${cq(3)} ${col}` }} />
            <div style={{ position: "absolute", fontWeight: 900, fontSize: cq(3.2), color: "#06304f" }}>{count}</div>
          </div>
          <div style={{ fontWeight: 900, fontSize: cq(1.5), letterSpacing: "0.1em", marginTop: cq(0.6), color: col }}>{label}</div>
          <div style={{ fontSize: cq(1.05), fontWeight: 700, color: "#e2e8f0" }}>{sub}</div>
          <div style={{ fontSize: cq(0.85), marginTop: cq(0.6), color: "#94a3b8" }}>Aqua Slash lesson pattern — not a rule for every swimmer</div>
        </Panel>,
      );
    } else if (ins.kind === "danger") {
      out.push(
        <div key={idx} className="pointer-events-none absolute inset-0" style={{ opacity: fade }}>
          <div className="absolute inset-0" style={{ boxShadow: `inset 0 0 ${cq(12)} ${cq(2)} rgba(239,68,68,${0.55 + 0.2 * Math.sin(t * 6)})`, background: "rgba(220,38,38,.1)" }} />
          <div className="absolute inset-x-0 flex justify-center" style={{ top: cq(11) }}>
            <div style={{ background: "#dc2626", color: "#fff", fontWeight: 900, fontSize: cq(2.2), letterSpacing: "0.12em", padding: `${cq(0.7)} ${cq(2.2)}`, borderRadius: cq(0.8), border: `${cq(0.2)} solid #fff`, transform: `scale(${1 + 0.02 * Math.sin(t * 8)})` }}>⚠ {ins.text}</div>
          </div>
        </div>,
      );
    } else if (ins.kind === "rewind") {
      out.push(
        <div key={idx} className="pointer-events-none absolute inset-0 flex items-center justify-center" style={{ background: `rgba(255,255,255,${0.25 * (1 - lt)})` }}>
          <div style={{ fontWeight: 900, fontStyle: "italic", fontSize: cq(8), color: "#fff", textShadow: "0 0 2cqw #0ea5e9", opacity: Math.sin(t * 40) > -0.3 ? 1 : 0.5 }}>◀◀ REWIND</div>
          <div className="absolute" style={{ bottom: cq(14), fontWeight: 900, color: "#bbf7d0", fontSize: cq(2.2), letterSpacing: "0.2em" }}>THE SAFER WAY</div>
        </div>,
      );
    } else if (ins.kind === "tip") {
      out.push(
        <div key={idx} className="pointer-events-none absolute right-0" style={{ top: cq(11.5), paddingRight: cq(2.5), opacity: fade, transform: `translateX(${(1 - ease(lt / 0.4)) * 10}cqw)` }}>
          <div style={{ background: "linear-gradient(90deg,#0ea5e9,#2563eb)", color: "#fff", fontWeight: 900, fontSize: cq(1.5), letterSpacing: "0.08em", padding: `${cq(0.7)} ${cq(1.5)}`, borderRadius: cq(0.8), border: `${cq(0.15)} solid #fff`, maxWidth: cq(38), textAlign: "center" }}>💡 {ins.text}</div>
        </div>,
      );
    }
  });
  if (ep.chips && t >= 24.4 && t < 30.2) {
    let active = -1;
    ep.chips.forEach((c, i) => {
      if (t >= c.t) active = i;
    });
    out.push(
      <div key="chips" className="pointer-events-none absolute inset-x-0 flex justify-center" style={{ top: cq(11), gap: cq(1.2) }}>
        {ep.chips.map((c, i) => (
          <div key={c.label} style={{ background: i === active ? "#16a34a" : "rgba(5,20,50,.7)", color: "#fff", fontWeight: 900, fontSize: cq(2.6), letterSpacing: "0.1em", padding: `${cq(0.6)} ${cq(2.2)}`, borderRadius: cq(1), border: `${cq(0.2)} solid ${i === active ? "#bbf7d0" : "rgba(255,255,255,.4)"}`, transform: `scale(${i === active ? 1.12 : 1})`, margin: `0 ${cq(0.5)}` }}>
            {i + 1}. {c.label}
          </div>
        ))}
      </div>,
    );
  }
  return <>{out}</>;
}

export function MessageCard({ ep, t }: { ep: Episode; t: number }) {
  if (t < 30 || t >= 34.3) return null;
  const lt = t - 30;
  const e = ease(lt / 0.6);
  const o = e * (1 - clamp((t - 33.8) / 0.5));
  const words = ep.message.headline.split(" ");
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center" style={{ opacity: o, background: `rgba(4,30,80,${0.5 * e})` }}>
      <div style={{ textAlign: "center", transform: `scale(${0.85 + 0.15 * e})`, maxWidth: cq(80) }}>
        <div style={{ fontWeight: 900, letterSpacing: "0.3em", color: "#7fe9ff", fontSize: cq(1.5) }}>REMEMBER</div>
        <div style={{ fontWeight: 900, fontStyle: "italic", color: "#fff", fontSize: cq(6.2), lineHeight: 1.02, marginTop: cq(0.8), textShadow: "0 0.5cqw 1.5cqw rgba(0,0,0,.6)" }}>
          {words.map((w, i) => (
            <span key={i} style={{ display: "inline-block", marginRight: cq(1.4), opacity: clamp((lt - 0.2 - i * 0.28) / 0.25), transform: `translateY(${(1 - clamp((lt - 0.2 - i * 0.28) / 0.25)) * 2}cqw)` }}>{w}</span>
          ))}
        </div>
        <div style={{ color: "#e0f2fe", fontWeight: 700, fontSize: cq(2.2), marginTop: cq(1.2), opacity: clamp((lt - 1.6) / 0.4) }}>{ep.message.body}</div>
        {ep.note && <div style={{ color: "#fde68a", fontWeight: 700, fontSize: cq(1.35), marginTop: cq(1.4), opacity: clamp((lt - 2) / 0.4), maxWidth: cq(60), marginInline: "auto" }}>{ep.note}</div>}
      </div>
    </div>
  );
}

export function Outro({ ep, t }: { ep: Episode; t: number }) {
  if (t < 34) return null;
  const lt = t - 34;
  const o = ease(lt / 0.8);
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center" style={{ background: `linear-gradient(180deg, rgba(5,40,110,${0.55 * o}), rgba(5,20,60,${0.85 * o}))`, opacity: o }}>
      <div style={{ transform: `scale(${0.9 + 0.1 * ease(lt / 1.2)})` }}>
        <Logo size={1.1} />
      </div>
      <div style={{ marginTop: cq(2.2), color: "#fff", fontWeight: 900, fontStyle: "italic", fontSize: cq(3.1), textAlign: "center", opacity: clamp((lt - 0.8) / 0.6) }}>
        Water Safety Is Everyone&apos;s Responsibility.
      </div>
      <div style={{ marginTop: cq(0.8), color: "#8aecff", fontWeight: 800, letterSpacing: "0.3em", fontSize: cq(1.3), opacity: clamp((lt - 1.4) / 0.6) }}>CUT THROUGH FEAR OF WATER · ONE DROP AT A TIME</div>
      <div style={{ position: "absolute", bottom: cq(2.2), left: cq(6), right: cq(6), textAlign: "center", color: "#cbd5e1", fontWeight: 600, fontSize: cq(1.05), opacity: clamp((lt - 2) / 0.6) }}>
        Skills must be practised under qualified supervision. These videos do not replace lifeguards, supervision or emergency services. In India, call 112.
        {ep.note ? ` ${ep.note}` : ""}
      </div>
    </div>
  );
}

export function Watermark({ t }: { t: number }) {
  if (t < 3.6 || t > 34) return null;
  return (
    <div className="pointer-events-none absolute right-0 bottom-0" style={{ padding: cq(1.2), opacity: 0.8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: cq(0.4), fontWeight: 900, fontStyle: "italic", color: "#fff", fontSize: cq(1.3), textShadow: "0 0.2cqw 0.5cqw rgba(0,0,0,.6)" }}>
        <DropMark size={1.6} /> AQUA SLASH
      </div>
    </div>
  );
}
