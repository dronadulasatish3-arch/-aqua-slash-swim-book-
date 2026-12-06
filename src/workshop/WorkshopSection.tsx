import { useCallback, useState } from 'react';
import Player from './Player';
import SafetyCampaignStudio from './campaign/SafetyCampaignStudio';
import { episodes, rescueEpisodes, selfRescueEpisodes } from './lib/episodes';
import type { Episode } from './lib/types';

const STATS_KEY = 'aquaslash-workshop-stats-v1';

interface EpisodeStat {
  plays: number;
  done: number;
}

function loadStats(): Record<string, EpisodeStat> {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, EpisodeStat>) : {};
  } catch {
    return {};
  }
}

function EpisodeCard({
  ep,
  stat,
  onWatch,
  onDownload,
}: {
  ep: Episode;
  stat?: EpisodeStat;
  onWatch: (id: string) => void;
  onDownload: (id: string) => void;
}) {
  const rescue = ep.collection === 'rescue';
  return (
    <div className="group overflow-hidden rounded-2xl bg-white shadow-md ring-1 ring-sky-100 transition hover:-translate-y-1 hover:shadow-xl flex flex-col justify-between">
      <button
        type="button"
        onClick={() => onWatch(ep.id)}
        className={`relative flex aspect-video w-full items-end overflow-hidden p-4 text-left cursor-pointer ${
          rescue
            ? 'bg-gradient-to-br from-orange-500 via-rose-500 to-blue-800'
            : 'bg-gradient-to-br from-cyan-400 via-sky-600 to-indigo-800'
        }`}
      >
        <div className="absolute -right-2 -top-5 text-[6.5rem] sm:text-[7.5rem] font-black italic leading-none text-white/25">
          {String(ep.no).padStart(2, '0')}
        </div>
        <svg className="absolute inset-x-0 bottom-0 w-full opacity-55" viewBox="0 0 400 60" preserveAspectRatio="none">
          <path d="M0 30 C60 0 120 60 200 30 S340 0 400 30 V60 H0Z" fill="#ffffff" fillOpacity=".35" />
          <path d="M0 40 C80 10 140 70 220 40 S350 10 400 40 V60 H0Z" fill="#ffffff" fillOpacity=".5" />
        </svg>
        <div className="relative z-10">
          <div className="text-[10px] sm:text-xs font-bold tracking-[0.2em] text-white/90">
            {rescue ? 'RESCUE' : 'SELF-RESCUE'} · EP {String(ep.no).padStart(2, '0')}
          </div>
          <div className="text-lg sm:text-2xl font-black italic leading-tight text-white drop-shadow">
            {ep.title}
          </div>
        </div>
        <div className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-white/95 text-sky-700 shadow transition group-hover:scale-110">
          ▶
        </div>
      </button>

      <div className="px-4 py-3 flex items-center justify-between gap-2 text-[11px] font-bold text-slate-500">
        <span>3D Video · ~38s {stat ? `· ${stat.plays} plays` : ''}</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onWatch(ep.id)}
            className="rounded-lg bg-sky-100 hover:bg-sky-200 px-2.5 py-1 text-sky-800 font-black cursor-pointer"
          >
            ▶ Watch
          </button>
          <button
            type="button"
            onClick={() => onDownload(ep.id)}
            className="rounded-lg bg-emerald-100 hover:bg-emerald-200 px-2.5 py-1 text-emerald-800 font-black cursor-pointer"
          >
            ⬇ Video
          </button>
        </div>
      </div>
    </div>
  );
}

export default function WorkshopSection() {
  const [workshopMode, setWorkshopMode] = useState<'3d' | 'campaign'>('3d');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [autoRecord, setAutoRecord] = useState(false);
  const [stats, setStats] = useState<Record<string, EpisodeStat>>(loadStats);

  const recordStat = useCallback((episodeId: string, completed: boolean) => {
    setStats((prev) => {
      const cur = prev[episodeId] || { plays: 0, done: 0 };
      const next: Record<string, EpisodeStat> = {
        ...prev,
        [episodeId]: {
          plays: completed ? cur.plays : cur.plays + 1,
          done: completed ? cur.done + 1 : cur.done,
        },
      };
      try {
        localStorage.setItem(STATS_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const activeEpisode = selectedId ? episodes.find((e) => e.id === selectedId) || null : null;

  const modeSwitcher = (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#041838]/90 p-1.5 border border-cyan-300/25 shadow-lg">
      <div className="grid grid-cols-2 w-full sm:w-auto sm:inline-flex gap-1.5">
        <button
          type="button"
          onClick={() => {
            setWorkshopMode('3d');
            setSelectedId(null);
          }}
          className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-black transition cursor-pointer ${
            workshopMode === '3d'
              ? 'bg-gradient-to-r from-cyan-400 to-sky-400 text-[#06214a] shadow'
              : 'text-sky-100 hover:bg-white/10'
          }`}
        >
          🎬 3D Animation Series
        </button>
        <button
          type="button"
          onClick={() => {
            setWorkshopMode('campaign');
            setSelectedId(null);
          }}
          className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-black transition cursor-pointer ${
            workshopMode === 'campaign'
              ? 'bg-[#ffd400] text-[#061a46] shadow'
              : 'text-sky-100 hover:bg-white/10'
          }`}
        >
          📄 Safety Posters &amp; Animatics
        </button>
      </div>
    </div>
  );

  if (workshopMode === 'campaign') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#06214a] via-[#0b3b75] to-[#f0f9ff] pb-20">
        <div className="mx-auto max-w-6xl px-3 sm:px-6 pt-4 sm:pt-6 space-y-5">
          {modeSwitcher}
          <SafetyCampaignStudio />
        </div>
      </div>
    );
  }

  if (activeEpisode) {
    return (
      <div className="mx-auto max-w-6xl px-3 sm:px-6 py-4 sm:py-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#06214a] px-4 py-3 text-white shadow-lg">
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-300">
              {activeEpisode.collection === 'rescue' ? 'Rescue' : 'Self-Rescue'} · Episode {String(activeEpisode.no).padStart(2, '0')}
            </p>
            <h2 className="font-display text-lg sm:text-2xl font-black italic truncate">
              {activeEpisode.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            className="shrink-0 rounded-xl bg-white/15 hover:bg-white/25 px-3.5 py-2 text-xs font-black text-white cursor-pointer"
          >
            ← All Videos
          </button>
        </div>

        <Player
          key={activeEpisode.id}
          ep={activeEpisode}
          autoRecord={autoRecord}
          onSelectEpisode={(id) => {
            setAutoRecord(false);
            setSelectedId(id);
          }}
          onBack={() => {
            setAutoRecord(false);
            setSelectedId(null);
          }}
          onRecordStat={recordStat}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#06214a] via-[#0b3b75] to-[#f0f9ff] pb-20">
      <div className="mx-auto max-w-6xl px-3 sm:px-6 pt-4 sm:pt-6 space-y-5">
        {modeSwitcher}

        {/* Collection A: Rescue */}
        <section className="rounded-2xl sm:rounded-[28px] bg-white p-4 sm:p-6 shadow-xl ring-1 ring-sky-100 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl sm:text-2xl font-black italic text-orange-600">
              COLLECTION A · RESCUE
            </h2>
            <span className="rounded-full bg-orange-100 px-3 py-1 text-[11px] font-black text-orange-700">
              5 VIDEOS
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rescueEpisodes.map((ep) => (
              <EpisodeCard
                key={ep.id}
                ep={ep}
                stat={stats[ep.id]}
                onWatch={(id) => {
                  setAutoRecord(false);
                  setSelectedId(id);
                }}
                onDownload={(id) => {
                  setAutoRecord(true);
                  setSelectedId(id);
                }}
              />
            ))}
          </div>
        </section>

        {/* Collection B: Self-Rescue */}
        <section className="rounded-2xl sm:rounded-[28px] bg-white p-4 sm:p-6 shadow-xl ring-1 ring-sky-100 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl sm:text-2xl font-black italic text-sky-700">
              COLLECTION B · SELF-RESCUE
            </h2>
            <span className="rounded-full bg-sky-100 px-3 py-1 text-[11px] font-black text-sky-700">
              5 VIDEOS
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {selfRescueEpisodes.map((ep) => (
              <EpisodeCard
                key={ep.id}
                ep={ep}
                stat={stats[ep.id]}
                onWatch={(id) => {
                  setAutoRecord(false);
                  setSelectedId(id);
                }}
                onDownload={(id) => {
                  setAutoRecord(true);
                  setSelectedId(id);
                }}
              />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
