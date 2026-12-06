import { useEffect, useRef, useState } from "react";
import { toPng } from "html-to-image";
import { jsPDF } from "jspdf";
import Logo from "./components/Logo";
import Poster, { POSTER_H, POSTER_W } from "./components/Poster";
import Animatic, { TOTAL_SEC } from "./components/Animatic";
import { rescue, selfRescue, stages, type Stage } from "./data/stages";

function useOverrides() {
  const [o, setO] = useState<Record<string, string>>({});
  useEffect(() => {
    try {
      setO(JSON.parse(localStorage.getItem("aqua-overrides") || "{}"));
    } catch {
      /* ignore */
    }
  }, []);
  const save = (next: Record<string, string>) => {
    setO(next);
    try {
      localStorage.setItem("aqua-overrides", JSON.stringify(next));
    } catch {
      /* storage full – keep in memory only */
    }
  };
  return [o, save] as const;
}

function resizeToDataUrl(file: File, max = 1400): Promise<string> {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const r = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = img.width * r;
      c.height = img.height * r;
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res(c.toDataURL("image/jpeg", 0.88));
    };
    img.onerror = rej;
    img.src = url;
  });
}

function StageCard({ s, onSelect }: { s: Stage; onSelect: (id: string) => void }) {
  const rescueC = s.collection === "rescue";
  const cover = s.panels[2].img[0];
  return (
    <button
      type="button"
      onClick={() => {
        onSelect(s.id);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }}
      className="group relative block text-left w-full overflow-hidden rounded-2xl bg-[#0a2a6b] text-white ring-1 ring-white/15 transition hover:-translate-y-1 hover:ring-[#ffd400]/70 cursor-pointer shadow-lg"
    >
      <div className="relative aspect-[16/10] overflow-hidden">
        <img
          src={cover}
          alt={s.title}
          className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
          style={{ objectPosition: s.panels[2].pos }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#061a46] via-transparent to-transparent" />
        <div
          className="absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-full text-lg font-black text-[#061a46]"
          style={{ background: "#ffd400" }}
        >
          {s.stageNo}
        </div>
        <div
          className="absolute right-3 top-3 rounded px-2 py-0.5 text-[10px] font-black tracking-widest text-white"
          style={{ background: rescueC ? "#e11d2e" : "#1ea7ff", color: rescueC ? "#fff" : "#061a46" }}
        >
          #{s.num}/10
        </div>
      </div>
      <div className="p-4">
        <div className="text-base sm:text-lg font-black leading-tight">{s.title}</div>
        <div className="mt-2 flex gap-2 text-[11px] font-bold">
          <span className="rounded bg-white/10 px-2 py-1">📄 A4 Poster</span>
          <span className="rounded bg-white/10 px-2 py-1">🎬 {TOTAL_SEC.toFixed(0)}s Video</span>
        </div>
      </div>
    </button>
  );
}

function StageView({
  stage,
  onSelect,
  onBack,
}: {
  stage: Stage;
  onSelect: (id: string) => void;
  onBack: () => void;
}) {
  const [tab, setTab] = useState<"poster" | "video">("poster");
  const [overrides, setOverrides] = useOverrides();
  const [busy, setBusy] = useState(false);
  const posterRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.8);

  useEffect(() => setTab("poster"), [stage.id]);
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / POSTER_W)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [tab]);

  const idx = stages.findIndex((s) => s.id === stage.id);
  const prev = stages[idx - 1];
  const next = stages[idx + 1];
  const rescueC = stage.collection === "rescue";

  const exportPng = async () => {
    if (!posterRef.current) return;
    setBusy(true);
    try {
      const url = await toPng(posterRef.current, { pixelRatio: 3, cacheBust: true, width: POSTER_W, height: POSTER_H });
      const a = document.createElement("a");
      a.href = url;
      a.download = `aqua-slash-${String(stage.num).padStart(2, "0")}-${stage.id}-A4.png`;
      a.click();
    } catch {
      alert("PNG export failed in this browser.");
    }
    setBusy(false);
  };

  const exportPdf = async () => {
    if (!posterRef.current) return;
    setBusy(true);
    try {
      const url = await toPng(posterRef.current, { pixelRatio: 2, cacheBust: true, width: POSTER_W, height: POSTER_H });
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      pdf.addImage(url, "PNG", 0, 0, 210, 297);
      pdf.save(`aqua-slash-${String(stage.num).padStart(2, "0")}-${stage.id}-A4.pdf`);
    } catch {
      alert("PDF export failed in this browser.");
    }
    setBusy(false);
  };

  const onFile = async (i: number, f?: File | null) => {
    if (!f) return;
    const url = await resizeToDataUrl(f);
    setOverrides({ ...overrides, [`${stage.id}-${i}`]: url });
  };

  const reset = (i: number) => {
    const n = { ...overrides };
    delete n[`${stage.id}-${i}`];
    setOverrides(n);
  };

  return (
    <div className="rounded-2xl sm:rounded-[28px] bg-[#040f2e] text-white p-4 sm:p-6 shadow-2xl border border-cyan-400/20">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4 mb-6">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 px-3.5 py-2 text-xs font-black cursor-pointer"
        >
          ← All Posters
        </button>
        <div className="flex items-center gap-2 text-xs font-bold">
          {prev && (
            <button
              type="button"
              onClick={() => onSelect(prev.id)}
              className="rounded-lg bg-white/10 px-3 py-2 hover:bg-white/20 cursor-pointer"
            >
              ← {prev.num}
            </button>
          )}
          {next && (
            <button
              type="button"
              onClick={() => onSelect(next.id)}
              className="rounded-lg bg-[#ffd400] px-3 py-2 text-[#061a46] font-black hover:brightness-110 cursor-pointer"
            >
              {next.num} →
            </button>
          )}
        </div>
      </div>

      <div className="mb-5">
        <span
          className="rounded px-2 py-1 text-[11px] font-black tracking-[0.2em]"
          style={{ background: rescueC ? "#e11d2e" : "#1ea7ff", color: rescueC ? "#fff" : "#061a46" }}
        >
          {rescueC ? "RESCUE" : "SELF-RESCUE"} · #{stage.num}/10
        </span>
        <h2 className="mt-2 text-2xl sm:text-4xl font-black tracking-tight">{stage.title}</h2>
      </div>

      <div className="mb-6 inline-flex rounded-xl bg-white/10 p-1 text-xs sm:text-sm font-black">
        {(["poster", "video"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-lg px-4 sm:px-5 py-2 transition cursor-pointer ${
              tab === t ? "bg-[#ffd400] text-[#061a46]" : "text-white/80 hover:text-white"
            }`}
          >
            {t === "poster" ? "📄 A4 POSTER" : "🎬 VIDEO"}
          </button>
        ))}
      </div>

      {tab === "poster" && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,794px)_1fr]">
          <div>
            <div ref={boxRef} className="w-full max-w-[794px]">
              <div
                className="print-area overflow-hidden rounded-md shadow-2xl ring-1 ring-white/20"
                style={{ width: POSTER_W * scale, height: POSTER_H * scale }}
              >
                <div style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: POSTER_W, height: POSTER_H }}>
                  <Poster ref={posterRef} stage={stage} overrides={overrides} />
                </div>
              </div>
            </div>
          </div>

          <aside className="space-y-5">
            <div className="rounded-2xl bg-[#0a2a6b] p-4 ring-1 ring-white/10">
              <div className="text-xs font-black tracking-[0.2em] text-[#ffd400]">EXPORT POSTER</div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={exportPng}
                  className="rounded-lg bg-[#ffd400] px-4 py-2 text-xs sm:text-sm font-black text-[#061a46] hover:brightness-110 disabled:opacity-50 cursor-pointer"
                >
                  {busy ? "Rendering…" : "⬇ Download PNG (A4)"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={exportPdf}
                  className="rounded-lg bg-emerald-400 px-4 py-2 text-xs sm:text-sm font-black text-[#061a46] hover:brightness-110 disabled:opacity-50 cursor-pointer"
                >
                  {busy ? "Rendering…" : "⬇ Download PDF (A4)"}
                </button>
              </div>
            </div>

            <div className="rounded-2xl bg-[#0a2a6b] p-4 ring-1 ring-white/10">
              <div className="text-xs font-black tracking-[0.2em] text-[#ffd400]">PANELS · REPLACE PHOTOS</div>
              <div className="mt-3 space-y-3">
                {stage.panels.map((p, i) => {
                  const custom = overrides[`${stage.id}-${i}`];
                  return (
                    <div key={i} className="rounded-xl bg-black/25 p-3">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#ffd400] text-xs font-black text-[#061a46]">
                          {i + 1}
                        </span>
                        <span className="text-xs sm:text-sm font-black">{p.label}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <label className="cursor-pointer rounded bg-white/10 px-2.5 py-1 text-[11px] font-bold hover:bg-white/20">
                          Replace image
                          <input type="file" accept="image/*" className="hidden" onChange={(e) => onFile(i, e.target.files?.[0])} />
                        </label>
                        {custom && (
                          <button
                            type="button"
                            onClick={() => reset(i)}
                            className="rounded bg-white/10 px-2.5 py-1 text-[11px] font-bold hover:bg-white/20 cursor-pointer"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      )}

      {tab === "video" && (
        <div>
          <Animatic stage={stage} overrides={overrides} />
        </div>
      )}
    </div>
  );
}

export default function SafetyCampaignStudio() {
  const [selectedStageId, setSelectedStageId] = useState<string | null>(null);
  const [overrides] = useOverrides();
  const [pdfProgress, setPdfProgress] = useState<number | null>(null);
  const batchRefs = useRef<(HTMLDivElement | null)[]>([]);
  const activeStage = selectedStageId ? stages.find((s) => s.id === selectedStageId) || null : null;

  const handleDownloadAllPdf = async () => {
    if (pdfProgress !== null) return;
    setPdfProgress(0);
    // Wait two animation frames so the offscreen 10 posters mount & load images
    await new Promise((r) => setTimeout(r, 500));
    try {
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      for (let i = 0; i < stages.length; i++) {
        setPdfProgress(i + 1);
        const node = batchRefs.current[i];
        if (!node) continue;
        // Ensure all <img> tags inside this poster finished loading
        const imgs = Array.from(node.querySelectorAll("img"));
        await Promise.all(
          imgs.map((img) =>
            img.complete
              ? Promise.resolve()
              : new Promise<void>((res) => {
                  img.onload = () => res();
                  img.onerror = () => res();
                })
          )
        );
        const dataUrl = await toPng(node, {
          pixelRatio: 2,
          cacheBust: true,
          width: POSTER_W,
          height: POSTER_H,
        });
        if (i > 0) pdf.addPage("a4", "portrait");
        pdf.addImage(dataUrl, "PNG", 0, 0, 210, 297);
      }
      pdf.save("aqua-slash-all-10-safety-posters-A4.pdf");
    } catch {
      alert("Could not generate PDF on this device. Try opening a single poster and using Download PNG/PDF.");
    } finally {
      setPdfProgress(null);
    }
  };

  if (activeStage) {
    return (
      <StageView
        stage={activeStage}
        onSelect={(id) => setSelectedStageId(id)}
        onBack={() => setSelectedStageId(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl sm:rounded-[28px] bg-[#040f2e] text-white p-4 sm:p-6 shadow-2xl border border-cyan-400/20 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Logo size={34} />
          <span className="rounded-full bg-[#ffd400] px-3 py-1 text-[10px] sm:text-xs font-black uppercase tracking-wider text-[#061a46]">
            Safety Posters &amp; Animatics
          </span>
        </div>
        <button
          type="button"
          disabled={pdfProgress !== null}
          onClick={handleDownloadAllPdf}
          className="rounded-xl bg-[#ffd400] px-4 py-2.5 text-xs sm:text-sm font-black text-[#061a46] hover:brightness-110 disabled:opacity-75 shadow cursor-pointer"
        >
          {pdfProgress !== null
            ? `⏳ Building PDF (${pdfProgress}/${stages.length})…`
            : "⬇ Download All Posters (PDF)"}
        </button>
      </div>

      {pdfProgress !== null && (
        <div
          aria-hidden="true"
          style={{
            position: "fixed",
            left: 0,
            top: 0,
            opacity: 0,
            pointerEvents: "none",
            zIndex: -1,
          }}
        >
          {stages.map((st, i) => (
            <Poster
              key={st.id}
              ref={(el) => {
                batchRefs.current[i] = el;
              }}
              stage={st}
              overrides={overrides}
            />
          ))}
        </div>
      )}

      {/* Rescue */}
      <section className="rounded-2xl sm:rounded-[28px] bg-[#061a46] p-4 sm:p-6 shadow-xl border border-white/10 space-y-4 text-white">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-xl sm:text-2xl font-black italic text-[#ffd400]">
            COLLECTION A · RESCUE
          </h3>
          <span className="rounded-full bg-[#e11d2e] px-3 py-1 text-[11px] font-black text-white">
            5 POSTERS
          </span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rescue.map((s) => (
            <StageCard key={s.id} s={s} onSelect={setSelectedStageId} />
          ))}
        </div>
      </section>

      {/* Self-Rescue */}
      <section className="rounded-2xl sm:rounded-[28px] bg-[#061a46] p-4 sm:p-6 shadow-xl border border-white/10 space-y-4 text-white">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-xl sm:text-2xl font-black italic text-[#1ea7ff]">
            COLLECTION B · SELF-RESCUE
          </h3>
          <span className="rounded-full bg-[#1ea7ff] px-3 py-1 text-[11px] font-black text-[#061a46]">
            5 POSTERS
          </span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {selfRescue.map((s) => (
            <StageCard key={s.id} s={s} onSelect={setSelectedStageId} />
          ))}
        </div>
      </section>
    </div>
  );
}
