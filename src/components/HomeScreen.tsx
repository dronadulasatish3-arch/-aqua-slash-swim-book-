import { useCallback, useEffect, useState } from 'react';
import aquaSlashLogo from '../assets/aqua-slash-logo.png';
import type { MainTab } from '../App';
import { CONFIG } from '../config';
import { useAdmin } from '../context/AdminContext';
import { api } from '../lib/api';
import {
  deleteMediaItem,
  loadAllMedia,
  saveMediaItem,
  subscribeMediaUpdates,
} from '../lib/mediaStorage';
import { cn } from '../utils/cn';
import type { MediaItem } from './SwimVideoDashboard';

interface HomeBannerConfig {
  badge: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  images: string[]; // Multiple or single poster/display photos
}

interface PlanARow {
  pkg: string;
  classes: number;
  fee: string;
  comp: string;
  reward: string;
}

interface PlanBRow {
  students: string;
  fee8: string;
  fee12: string;
}

interface PlanCRow {
  pkg: string;
  classes: number;
  perClass: string;
  regularTotal: string;
  discount: string;
  advanceTotal: string;
}

interface FeePlansConfig {
  sectionTitle: string;
  sectionSubtitle: string;
  planATitle: string;
  planABatchNote: string;
  planARows: PlanARow[];
  planBTitle: string;
  planBSlotNote: string;
  planBRows: PlanBRow[];
  planCTitle: string;
  planCNote: string;
  planCRows: PlanCRow[];
  importantNotes: string[];
  monthlyPackageTitle: string;
  monthlyPackageNote: string;
}

interface FullHomeConfig {
  banner: HomeBannerConfig;
  feePlans: FeePlansConfig;
}

const HOME_CONFIG_STORAGE_KEY = 'aquaslash-home-config-v3';

const DEFAULT_BANNER: HomeBannerConfig = {
  badge: 'Aqua Slash Swimming Academy',
  title: 'Learn to Swim with Confidence & Safety',
  subtitle:
    'Structured 108 Drops curriculum from water confidence to multi-stroke mastery in a safe swimming pool.',
  ctaLabel: '🏊 Open Swim Book →',
  images: [],
};

const DEFAULT_FEE_PLANS: FeePlansConfig = {
  sectionTitle: '💦 Fee Plans',
  sectionSubtitle: 'All fees are per student · Monthly packages',
  planATitle: 'Plan A – Group',
  planABatchNote: 'Batch Size: Minimum 4 students | Maximum 6 students',
  planARows: [
    { pkg: '4 CLASSES', classes: 4, fee: '₹1,555', comp: '1', reward: '100% = +1' },
    { pkg: '6 CLASSES', classes: 6, fee: '₹2,111', comp: '1', reward: '100% = +1' },
    { pkg: '8 CLASSES', classes: 8, fee: '₹2,666', comp: '2', reward: '70–99% = +1 | 100% = +2' },
    { pkg: '12 CLASSES', classes: 12, fee: '₹3,444', comp: '2', reward: '70–99% = +1 | 100% = +2' },
  ],
  planBTitle: 'Plan B – Semi-Private',
  planBSlotNote: 'Maximum 3 students per coaching slot',
  planBRows: [
    { students: '1 STUDENT', fee8: '₹5,333', fee12: '₹6,888' },
    { students: '2 STUDENTS', fee8: '₹4,444', fee12: '₹5,555' },
    { students: '3 STUDENTS', fee8: '₹3,999', fee12: '₹5,222' },
  ],
  planCTitle: 'Plan C – Private One-on-One',
  planCNote: '1 Coach + 1 Toddler / Student',
  planCRows: [
    { pkg: '4 CLASSES', classes: 4, perClass: '₹1,500', regularTotal: '₹6,000', discount: '₹1,800', advanceTotal: '₹4,200' },
    { pkg: '8 CLASSES', classes: 8, perClass: '₹1,250', regularTotal: '₹10,000', discount: '₹3,000', advanceTotal: '₹7,000' },
    { pkg: '12 CLASSES', classes: 12, perClass: '₹1,000', regularTotal: '₹12,000', discount: '₹3,600', advanceTotal: '₹8,400' },
  ],
  importantNotes: [
    'All fees are Aqua Slash coaching fees only.',
    'Pool / community / facility charges are separate and not included in the above fees.',
    'Compensation classes are provided only when an eligible normal class is missed.',
    'Attendance reward classes are earned based on attendance percentage.',
  ],
  monthlyPackageTitle: '📅 All Plans Are Monthly Packages',
  monthlyPackageNote: 'Schedule and additional classes are subject to coach, pool, and operational availability.',
};

function loadLocalHomeConfig(): FullHomeConfig {
  try {
    const raw = localStorage.getItem(HOME_CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<FullHomeConfig>;
      return {
        banner: { ...DEFAULT_BANNER, ...(parsed.banner || {}) },
        feePlans: { ...DEFAULT_FEE_PLANS, ...(parsed.feePlans || {}) },
      };
    }
  } catch {
    /* ignore */
  }
  return { banner: DEFAULT_BANNER, feePlans: DEFAULT_FEE_PLANS };
}

function getPlayableEmbedUrl(item: MediaItem): { kind: 'video' | 'iframe'; src: string } {
  const raw = item.localDataUrl || item.directUrl || item.previewUrl || item.driveViewUrl || '';
  if (raw.startsWith('data:') || raw.endsWith('.mp4') || raw.endsWith('.webm')) {
    return { kind: 'video', src: raw };
  }
  const driveMatch = raw.match(/\/d\/([a-zA-Z0-9_-]{15,})/);
  if (driveMatch) {
    return { kind: 'iframe', src: `https://drive.google.com/file/d/${driveMatch[1]}/preview` };
  }
  const ytMatch = raw.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{6,})/);
  if (ytMatch) {
    return { kind: 'iframe', src: `https://www.youtube.com/embed/${ytMatch[1]}` };
  }
  return { kind: 'iframe', src: raw };
}

export function HomeScreen({
  onNavigateTab,
}: {
  onNavigateTab: (tab: MainTab) => void;
  onOpenComics?: () => void;
}) {
  const { isAdmin } = useAdmin();

  const [homeConfig, setHomeConfig] = useState<FullHomeConfig>(loadLocalHomeConfig);
  const [slideIdx, setSlideIdx] = useState(0);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  // Banner Editor State
  const [editingBanner, setEditingBanner] = useState(false);
  const [bannerDraft, setBannerDraft] = useState<HomeBannerConfig>(homeConfig.banner);
  const [imageUrlInput, setImageUrlInput] = useState('');

  // Fee Plans Visibility & Editor State (hidden by default; users click "Open to See")
  const [showFeePlans, setShowFeePlans] = useState(false);
  const [editingPlans, setEditingPlans] = useState(false);
  const [feeDraft, setFeeDraft] = useState<FeePlansConfig>(homeConfig.feePlans);

  // Public Swimming Videos State
  const [videos, setVideos] = useState<MediaItem[]>([]);
  const [activeVideo, setActiveVideo] = useState<MediaItem | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [videoTitle, setVideoTitle] = useState('');
  const [videoDesc, setVideoDesc] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoDataUrl, setVideoDataUrl] = useState('');
  const [videoFileName, setVideoFileName] = useState('');
  const [uploadingVideo, setUploadingVideo] = useState(false);

  // Sync Home Config from Google Sheets on mount
  useEffect(() => {
    api
      .getHomeConfig()
      .then((res) => {
        if (res && res.success && res.config && typeof res.config === 'object') {
          const remote = res.config as Partial<FullHomeConfig>;
          const merged: FullHomeConfig = {
            banner: { ...DEFAULT_BANNER, ...(remote.banner || {}) },
            feePlans: { ...DEFAULT_FEE_PLANS, ...(remote.feePlans || {}) },
          };
          setHomeConfig(merged);
          try {
            localStorage.setItem(HOME_CONFIG_STORAGE_KEY, JSON.stringify(merged));
          } catch {
            /* ignore */
          }
        }
      })
      .catch(() => {});
  }, []);

  const persistHomeConfig = async (nextConfig: FullHomeConfig, label: string) => {
    setHomeConfig(nextConfig);
    try {
      localStorage.setItem(HOME_CONFIG_STORAGE_KEY, JSON.stringify(nextConfig));
    } catch {
      /* ignore */
    }
    setSaveMsg(`✅ ${label} saved locally!`);
    try {
      const res = await api.saveHomeConfig(nextConfig);
      if (res && res.success) {
        setSaveMsg(`✅ ${label} saved & synced to Google Sheets!`);
      }
    } catch {
      /* local save already succeeded */
    }
    window.setTimeout(() => setSaveMsg(null), 3000);
  };

  const refreshVideos = useCallback(async () => {
    try {
      const all = await loadAllMedia({ role: isAdmin ? 'ADMIN' : 'STUDENT' });
      const pubVideos = all.filter(
        (m) => (m.access || 'Public').toLowerCase() === 'public' && (m.type || 'video') === 'video'
      );
      setVideos(pubVideos);
    } catch (err) {
      console.warn('Home videos load error:', err);
    }
  }, [isAdmin]);

  useEffect(() => {
    refreshVideos();
    return subscribeMediaUpdates(() => {
      refreshVideos();
    });
  }, [refreshVideos]);

  const handleBannerImageFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setBannerDraft((prev) => ({
            ...prev,
            images: [...prev.images, reader.result as string],
          }));
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistHomeConfig({ ...homeConfig, banner: bannerDraft }, 'Home Display & Photos');
    setSlideIdx(0);
    setEditingBanner(false);
  };

  const handleSaveFeePlans = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistHomeConfig({ ...homeConfig, feePlans: feeDraft }, 'Fee Plans & Notes');
    setEditingPlans(false);
  };

  const handleVideoFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVideoFileName(file.name);
    if (!videoTitle.trim()) {
      setVideoTitle(file.name.replace(/\.[^.]+$/, ''));
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setVideoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadHomeVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoTitle.trim() || (!videoDataUrl && !videoUrl.trim())) return;
    setUploadingVideo(true);
    try {
      const id = `home_vid_${Date.now()}`;
      const newItem: MediaItem = {
        id,
        title: videoTitle.trim(),
        category: 'Swimming Showcase',
        access: 'Public',
        type: 'video',
        description: videoDesc.trim() || 'Uploaded by Aqua Slash Coach',
        swimmingLevel: 'All Levels',
        driveViewUrl: videoUrl.trim(),
        url: videoUrl.trim(),
        previewUrl: videoUrl.trim(),
        directUrl: videoUrl.trim(),
        localDataUrl: videoDataUrl || undefined,
        fileName: videoFileName || undefined,
      };
      await saveMediaItem(newItem);
      setVideoTitle('');
      setVideoDesc('');
      setVideoUrl('');
      setVideoDataUrl('');
      setVideoFileName('');
      setShowUploadModal(false);
      await refreshVideos();
    } finally {
      setUploadingVideo(false);
    }
  };

  const whatsappEnquiry = (planName: string) => {
    const msg = encodeURIComponent(
      `Hi Aqua Slash! I would like to enquire about ${planName}.`
    );
    return `https://wa.me/${CONFIG.WHATSAPP_NUMBER}?text=${msg}`;
  };

  const { banner, feePlans } = homeConfig;
  const activeImage = banner.images[slideIdx % Math.max(1, banner.images.length)] || '';

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#06214a] via-[#0b3b75] to-[#e0f2fe] pb-20 sm:pb-24">
      <div className="mx-auto max-w-6xl px-3 sm:px-6 pt-3 sm:pt-5 space-y-4 sm:space-y-7">
        {saveMsg && (
          <div className="rounded-xl sm:rounded-2xl bg-emerald-500 text-white px-4 py-2.5 text-xs font-black text-center shadow-lg">
            {saveMsg}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════
            1. EDITABLE DISPLAY IMAGE(S) / HERO POSTER
            ═══════════════════════════════════════════════════════ */}
        <section className="relative overflow-hidden rounded-2xl sm:rounded-[28px] border border-cyan-300/35 bg-[#041838] text-white shadow-2xl">
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setBannerDraft(banner);
                setEditingBanner((v) => !v);
              }}
              className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 z-20 rounded-xl bg-white/95 hover:bg-white px-2.5 py-1.5 sm:px-3 text-[11px] sm:text-xs font-black text-[#06214a] shadow-lg cursor-pointer"
            >
              {editingBanner ? '✕ Close Editor' : '✏️ Edit Display'}
            </button>
          )}

          {activeImage ? (
            <div className="relative">
              <img
                src={activeImage}
                alt={banner.title}
                className="w-full min-h-[250px] max-h-[320px] sm:min-h-[340px] sm:max-h-[460px] object-cover"
              />
              {banner.images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setSlideIdx((i) => (i - 1 + banner.images.length) % banner.images.length)}
                    className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 z-10 h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-black/55 text-white font-black hover:bg-black/80 cursor-pointer"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() => setSlideIdx((i) => (i + 1) % banner.images.length)}
                    className="absolute right-2.5 sm:right-3 top-1/2 -translate-y-1/2 z-10 h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-black/55 text-white font-black hover:bg-black/80 cursor-pointer"
                  >
                    ›
                  </button>
                </>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#06214a] via-[#06214a]/50 to-transparent" />
              <div className="absolute bottom-0 inset-x-0 p-4 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
                <div>
                  <span className="inline-block rounded-full bg-cyan-400/20 border border-cyan-300/40 px-2.5 py-0.5 sm:px-3 sm:py-1 text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-cyan-200">
                    {banner.badge}
                  </span>
                  <h1 className="mt-1.5 sm:mt-2 font-display text-xl sm:text-4xl font-bold text-white leading-tight">
                    {banner.title}
                  </h1>
                  <p className="mt-1 text-xs sm:text-sm text-sky-100 max-w-2xl line-clamp-2 sm:line-clamp-none">
                    {banner.subtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab('book')}
                  className="w-full sm:w-auto shrink-0 rounded-xl sm:rounded-2xl bg-gradient-to-r from-cyan-400 to-sky-400 px-4 py-2.5 sm:px-5 sm:py-3 text-xs sm:text-sm font-black text-[#06214a] shadow-lg hover:brightness-105 cursor-pointer"
                >
                  {banner.ctaLabel || '🏊 Open Swim Book →'}
                </button>
              </div>
            </div>
          ) : (
            <div className="relative p-4 sm:p-10 bg-gradient-to-br from-[#06214a] via-[#0a336e] to-[#0284c7]">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
                <div className="max-w-2xl">
                  <div className="flex items-center justify-between gap-3 md:block">
                    <span className="inline-block rounded-full bg-cyan-400/20 border border-cyan-300/40 px-2.5 py-1 text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-cyan-200">
                      {banner.badge}
                    </span>
                    <div className="md:hidden shrink-0 grid h-12 w-12 place-items-center rounded-xl bg-white p-1.5 shadow-lg">
                      <img src={aquaSlashLogo} alt="Aqua Slash" className="h-full w-full object-contain" />
                    </div>
                  </div>
                  <h1 className="mt-2.5 sm:mt-3 font-display text-2xl sm:text-5xl font-bold text-white leading-tight">
                    {banner.title}
                  </h1>
                  <p className="mt-2 text-xs sm:text-base text-sky-100 leading-relaxed">
                    {banner.subtitle}
                  </p>
                  <div className="mt-4 sm:mt-5 grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 sm:gap-3">
                    <button
                      type="button"
                      onClick={() => onNavigateTab('book')}
                      className="rounded-xl sm:rounded-2xl bg-gradient-to-r from-cyan-400 to-sky-400 px-3 py-2.5 sm:px-5 sm:py-3 text-xs sm:text-sm font-black text-[#06214a] shadow-lg hover:brightness-105 cursor-pointer text-center"
                    >
                      {banner.ctaLabel || '🏊 Open Swim Book →'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigateTab('library')}
                      className="rounded-xl sm:rounded-2xl border border-white/30 bg-white/10 px-3 py-2.5 sm:px-5 sm:py-3 text-xs sm:text-sm font-extrabold text-white hover:bg-white/20 cursor-pointer text-center"
                    >
                      🎬 Swim Library
                    </button>
                  </div>
                </div>
                <div className="hidden md:grid shrink-0 h-36 w-36 place-items-center rounded-3xl bg-white p-3 shadow-2xl">
                  <img src={aquaSlashLogo} alt="Aqua Slash" className="h-full w-full object-contain" />
                </div>
              </div>
            </div>
          )}

          {/* Admin Full Display & Photo Editor */}
          {isAdmin && editingBanner && (
            <form
              onSubmit={handleSaveBanner}
              className="border-t border-cyan-400/30 bg-slate-950/95 p-5 space-y-4 text-white"
            >
              <p className="text-xs font-black uppercase tracking-wider text-cyan-300">
                ✏️ Admin Editor: Change Home Lines & Photos
              </p>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-bold text-sky-200 mb-1">Top Badge Text</label>
                  <input
                    type="text"
                    value={bannerDraft.badge}
                    onChange={(e) => setBannerDraft({ ...bannerDraft, badge: e.target.value })}
                    className="w-full rounded-xl border border-cyan-500/40 bg-slate-900 px-3 py-2 text-xs text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-sky-200 mb-1">Button Label</label>
                  <input
                    type="text"
                    value={bannerDraft.ctaLabel}
                    onChange={(e) => setBannerDraft({ ...bannerDraft, ctaLabel: e.target.value })}
                    className="w-full rounded-xl border border-cyan-500/40 bg-slate-900 px-3 py-2 text-xs text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-sky-200 mb-1">Headline</label>
                  <input
                    type="text"
                    value={bannerDraft.title}
                    onChange={(e) => setBannerDraft({ ...bannerDraft, title: e.target.value })}
                    className="w-full rounded-xl border border-cyan-500/40 bg-slate-900 px-3 py-2 text-xs text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-sky-200 mb-1">Subtitle</label>
                  <input
                    type="text"
                    value={bannerDraft.subtitle}
                    onChange={(e) => setBannerDraft({ ...bannerDraft, subtitle: e.target.value })}
                    className="w-full rounded-xl border border-cyan-500/40 bg-slate-900 px-3 py-2 text-xs text-white outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-bold text-sky-200 mb-1">
                    Upload Display Photo(s)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleBannerImageFiles}
                    className="w-full rounded-xl border border-cyan-500/40 bg-slate-900 px-3 py-2 text-xs text-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-sky-200 mb-1">
                    Or Add Photo by URL
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      placeholder="https://..."
                      className="flex-1 rounded-xl border border-cyan-500/40 bg-slate-900 px-3 py-2 text-xs text-white outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!imageUrlInput.trim()) return;
                        setBannerDraft((prev) => ({
                          ...prev,
                          images: [...prev.images, imageUrlInput.trim()],
                        }));
                        setImageUrlInput('');
                      }}
                      className="rounded-xl bg-sky-600 px-3 text-xs font-black text-white cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>

              {bannerDraft.images.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {bannerDraft.images.map((img, idx) => (
                    <div key={idx} className="relative h-16 w-24 rounded-xl overflow-hidden border border-cyan-400">
                      <img src={img} alt="" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          setBannerDraft((prev) => ({
                            ...prev,
                            images: prev.images.filter((_, j) => j !== idx),
                          }))
                        }
                        className="absolute top-0.5 right-0.5 h-5 w-5 rounded-full bg-rose-600 text-[10px] font-black text-white cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="submit"
                  className="rounded-xl bg-cyan-400 px-4 py-2 text-xs font-black text-[#06214a] cursor-pointer"
                >
                  💾 Save Display & Sync
                </button>
                <button
                  type="button"
                  onClick={() => setBannerDraft(DEFAULT_BANNER)}
                  className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-bold text-slate-300 cursor-pointer"
                >
                  ↺ Reset Default
                </button>
              </div>
            </form>
          )}
        </section>

        {/* ═══════════════════════════════════════════════════════
            2. OFFICIAL AQUA SLASH FEE PLANS (Hidden until "Open to See" · Editable)
            ═══════════════════════════════════════════════════════ */}
        <section className="rounded-2xl sm:rounded-[28px] bg-white p-4 sm:p-7 shadow-xl ring-1 ring-sky-100 space-y-4 sm:space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center justify-between gap-3 w-full sm:w-auto">
              <div className="text-left min-w-0">
                <span className="inline-block rounded-full bg-[#06214a] px-2.5 py-0.5 sm:px-3 sm:py-1 text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] text-cyan-300">
                  Aqua Slash
                </span>
                <h2 className="mt-1 font-display text-lg sm:text-3xl font-black uppercase text-[#06214a] leading-tight">
                  {feePlans.sectionTitle}
                </h2>
                <p className="text-[11px] sm:text-xs font-bold text-slate-500">{feePlans.sectionSubtitle}</p>
              </div>

              <button
                type="button"
                onClick={() => setShowFeePlans((v) => !v)}
                className="sm:hidden shrink-0 rounded-xl bg-gradient-to-r from-[#06214a] to-[#0b4a8f] px-3.5 py-2.5 text-[11px] font-black text-cyan-200 shadow-sm cursor-pointer transition flex items-center gap-1"
              >
                {showFeePlans ? '▲ Hide' : '👁️ Open to See'}
              </button>
            </div>

            <div className="hidden sm:flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowFeePlans((v) => !v)}
                className="rounded-xl bg-gradient-to-r from-[#06214a] to-[#0b4a8f] hover:from-[#0b3b75] hover:to-[#0d5db5] px-4 py-2.5 text-xs font-black text-cyan-200 shadow-sm cursor-pointer transition flex items-center gap-1.5"
              >
                {showFeePlans ? '▲ Hide Fee Plans' : '👁️ Open to See'}
              </button>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setFeeDraft(feePlans);
                    setEditingPlans((v) => !v);
                  }}
                  className="rounded-xl bg-[#06214a] hover:bg-sky-800 px-3.5 py-2.5 text-xs font-black text-white cursor-pointer transition"
                >
                  {editingPlans ? '✕ Cancel Edit' : '✏️ Edit Fee Plans & Lines'}
                </button>
              )}
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setFeeDraft(feePlans);
                  setEditingPlans((v) => !v);
                }}
                className="sm:hidden w-full rounded-xl bg-[#06214a] hover:bg-sky-800 px-3.5 py-2 text-xs font-black text-white cursor-pointer transition"
              >
                {editingPlans ? '✕ Cancel Edit' : '✏️ Edit Fee Plans & Lines'}
              </button>
            )}
          </div>

          {isAdmin && editingPlans ? (
            <form onSubmit={handleSaveFeePlans} className="space-y-5 rounded-2xl border-2 border-sky-200 bg-sky-50 p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-black text-[#06214a] mb-1">Section Title</label>
                  <input
                    type="text"
                    value={feeDraft.sectionTitle}
                    onChange={(e) => setFeeDraft({ ...feeDraft, sectionTitle: e.target.value })}
                    className="w-full rounded-xl border border-sky-300 bg-white px-3 py-1.5 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-black text-[#06214a] mb-1">Section Subtitle</label>
                  <input
                    type="text"
                    value={feeDraft.sectionSubtitle}
                    onChange={(e) => setFeeDraft({ ...feeDraft, sectionSubtitle: e.target.value })}
                    className="w-full rounded-xl border border-sky-300 bg-white px-3 py-1.5 text-xs font-bold"
                  />
                </div>
              </div>

              {/* Plan A Edit */}
              <div className="space-y-2">
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={feeDraft.planATitle}
                    onChange={(e) => setFeeDraft({ ...feeDraft, planATitle: e.target.value })}
                    className="rounded-xl border border-sky-300 bg-white px-3 py-1.5 text-xs font-black text-[#06214a]"
                  />
                  <input
                    type="text"
                    value={feeDraft.planABatchNote}
                    onChange={(e) => setFeeDraft({ ...feeDraft, planABatchNote: e.target.value })}
                    className="rounded-xl border border-sky-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700"
                  />
                </div>
                <div className="grid gap-2 sm:grid-cols-4">
                  {feeDraft.planARows.map((r, idx) => (
                    <div key={idx} className="rounded-xl bg-white p-2.5 border border-sky-200 space-y-1.5">
                      <input
                        type="text"
                        value={r.pkg}
                        onChange={(e) => {
                          const next = [...feeDraft.planARows];
                          next[idx] = { ...r, pkg: e.target.value };
                          setFeeDraft({ ...feeDraft, planARows: next });
                        }}
                        className="w-full rounded-lg border border-sky-200 px-2 py-1 text-[11px] font-black text-[#06214a]"
                      />
                      <input
                        type="text"
                        value={r.fee}
                        onChange={(e) => {
                          const next = [...feeDraft.planARows];
                          next[idx] = { ...r, fee: e.target.value };
                          setFeeDraft({ ...feeDraft, planARows: next });
                        }}
                        placeholder="Fee"
                        className="w-full rounded-lg border border-sky-200 px-2 py-1 text-xs font-bold text-sky-700"
                      />
                      <input
                        type="text"
                        value={r.reward}
                        onChange={(e) => {
                          const next = [...feeDraft.planARows];
                          next[idx] = { ...r, reward: e.target.value };
                          setFeeDraft({ ...feeDraft, planARows: next });
                        }}
                        placeholder="Reward"
                        className="w-full rounded-lg border border-sky-200 px-2 py-1 text-[11px] font-semibold text-emerald-700"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Plan B Edit */}
              <div className="space-y-2">
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={feeDraft.planBTitle}
                    onChange={(e) => setFeeDraft({ ...feeDraft, planBTitle: e.target.value })}
                    className="rounded-xl border border-teal-300 bg-white px-3 py-1.5 text-xs font-black text-teal-900"
                  />
                  <input
                    type="text"
                    value={feeDraft.planBSlotNote}
                    onChange={(e) => setFeeDraft({ ...feeDraft, planBSlotNote: e.target.value })}
                    className="rounded-xl border border-teal-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700"
                  />
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  {feeDraft.planBRows.map((r, idx) => (
                    <div key={idx} className="rounded-xl bg-white p-2.5 border border-teal-200 space-y-1.5">
                      <p className="text-[11px] font-black text-teal-900">{r.students}</p>
                      <input
                        type="text"
                        value={r.fee8}
                        onChange={(e) => {
                          const next = [...feeDraft.planBRows];
                          next[idx] = { ...r, fee8: e.target.value };
                          setFeeDraft({ ...feeDraft, planBRows: next });
                        }}
                        placeholder="8 Classes Fee"
                        className="w-full rounded-lg border border-teal-200 px-2 py-1 text-xs font-bold text-slate-800"
                      />
                      <input
                        type="text"
                        value={r.fee12}
                        onChange={(e) => {
                          const next = [...feeDraft.planBRows];
                          next[idx] = { ...r, fee12: e.target.value };
                          setFeeDraft({ ...feeDraft, planBRows: next });
                        }}
                        placeholder="12 Classes Fee"
                        className="w-full rounded-lg border border-teal-200 px-2 py-1 text-xs font-bold text-slate-800"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Plan C Edit */}
              <div className="space-y-2">
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={feeDraft.planCTitle}
                    onChange={(e) => setFeeDraft({ ...feeDraft, planCTitle: e.target.value })}
                    className="rounded-xl border border-indigo-300 bg-white px-3 py-1.5 text-xs font-black text-indigo-900"
                  />
                  <input
                    type="text"
                    value={feeDraft.planCNote}
                    onChange={(e) => setFeeDraft({ ...feeDraft, planCNote: e.target.value })}
                    className="rounded-xl border border-indigo-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700"
                  />
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  {feeDraft.planCRows.map((r, idx) => (
                    <div key={idx} className="rounded-xl bg-white p-2.5 border border-indigo-200 space-y-1.5">
                      <p className="text-[11px] font-black text-indigo-900">{r.pkg}</p>
                      <input
                        type="text"
                        value={r.regularTotal}
                        onChange={(e) => {
                          const next = [...feeDraft.planCRows];
                          next[idx] = { ...r, regularTotal: e.target.value };
                          setFeeDraft({ ...feeDraft, planCRows: next });
                        }}
                        placeholder="Regular Total"
                        className="w-full rounded-lg border border-indigo-200 px-2 py-1 text-xs font-bold text-slate-800"
                      />
                      <input
                        type="text"
                        value={r.advanceTotal}
                        onChange={(e) => {
                          const next = [...feeDraft.planCRows];
                          next[idx] = { ...r, advanceTotal: e.target.value };
                          setFeeDraft({ ...feeDraft, planCRows: next });
                        }}
                        placeholder="Advance Total"
                        className="w-full rounded-lg border border-indigo-200 px-2 py-1 text-xs font-bold text-slate-800"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Important Notes Edit */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-black text-[#06214a] mb-1">
                    Important Notes (one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={feeDraft.importantNotes.join('\n')}
                    onChange={(e) =>
                      setFeeDraft({
                        ...feeDraft,
                        importantNotes: e.target.value.split('\n').filter((x) => x.trim()),
                      })
                    }
                    className="w-full rounded-xl border border-sky-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-[11px] font-black text-[#06214a]">
                    Monthly Package Footer Box
                  </label>
                  <input
                    type="text"
                    value={feeDraft.monthlyPackageTitle}
                    onChange={(e) => setFeeDraft({ ...feeDraft, monthlyPackageTitle: e.target.value })}
                    className="w-full rounded-xl border border-sky-300 bg-white px-3 py-1.5 text-xs font-black text-[#06214a]"
                  />
                  <textarea
                    rows={2}
                    value={feeDraft.monthlyPackageNote}
                    onChange={(e) => setFeeDraft({ ...feeDraft, monthlyPackageNote: e.target.value })}
                    className="w-full rounded-xl border border-sky-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2.5 text-xs font-black text-white cursor-pointer"
                >
                  💾 Save All Fee Plans & Sync
                </button>
                <button
                  type="button"
                  onClick={() => setFeeDraft(DEFAULT_FEE_PLANS)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 cursor-pointer"
                >
                  ↺ Reset Official Plans
                </button>
              </div>
            </form>
          ) : showFeePlans ? (
            <div className="space-y-6">
              {/* ── PLAN A – GROUP ── */}
              <div className="overflow-hidden rounded-2xl border-2 border-[#0b3b75] shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-[#06214a] to-[#0b4a8f] px-4 py-3 text-white">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">👥</span>
                    <h3 className="font-display text-base sm:text-lg font-black uppercase tracking-wide">
                      {feePlans.planATitle}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-cyan-200">{feePlans.planABatchNote}</span>
                    <a
                      href={whatsappEnquiry(feePlans.planATitle)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg bg-cyan-400 hover:bg-cyan-300 px-2.5 py-1 text-[10px] font-black text-[#06214a]"
                    >
                      💬 Enquire
                    </a>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-[#0a336e] text-white text-[10px] sm:text-[11px] uppercase tracking-wider">
                        <th className="px-3 py-2.5">Package</th>
                        <th className="px-3 py-2.5 text-center">Normal Classes / Month</th>
                        <th className="px-3 py-2.5 text-center">Fee / Student</th>
                        <th className="px-3 py-2.5 text-center">Compensation Classes</th>
                        <th className="px-3 py-2.5 text-center">Attendance Reward</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sky-100 font-bold text-[#06214a]">
                      {feePlans.planARows.map((row) => (
                        <tr key={row.pkg} className="odd:bg-white even:bg-sky-50/70">
                          <td className="px-3 py-2.5 font-black">{row.pkg}</td>
                          <td className="px-3 py-2.5 text-center">{row.classes}</td>
                          <td className="px-3 py-2.5 text-center font-black text-sky-700 text-sm">{row.fee}</td>
                          <td className="px-3 py-2.5 text-center">{row.comp}</td>
                          <td className="px-3 py-2.5 text-center text-emerald-700">{row.reward}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* ── PLAN B – SEMI-PRIVATE ── */}
              <div className="overflow-hidden rounded-2xl border-2 border-teal-600 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-teal-700 to-cyan-700 px-4 py-3 text-white">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">🧑‍🤝‍🧑</span>
                    <h3 className="font-display text-base sm:text-lg font-black uppercase tracking-wide">
                      {feePlans.planBTitle}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-cyan-100">{feePlans.planBSlotNote}</span>
                    <a
                      href={whatsappEnquiry(feePlans.planBTitle)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg bg-white hover:bg-cyan-50 px-2.5 py-1 text-[10px] font-black text-teal-800"
                    >
                      💬 Enquire
                    </a>
                  </div>
                </div>

                <div className="p-3 sm:p-4 bg-teal-50/40 space-y-3">
                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="overflow-hidden rounded-xl border border-teal-200 bg-white">
                      <div className="bg-teal-600 px-3 py-1.5 text-center text-xs font-black uppercase text-white">
                        8 Classes / Month
                      </div>
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="bg-teal-50 text-[10px] font-black uppercase text-teal-900">
                            <th className="px-3 py-2 text-left">Students in Slot</th>
                            <th className="px-3 py-2 text-right">Fee / Student</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-teal-100 font-bold text-[#06214a]">
                          {feePlans.planBRows.map((r) => (
                            <tr key={r.students}>
                              <td className="px-3 py-2">{r.students}</td>
                              <td className="px-3 py-2 text-right font-black text-teal-700 text-sm">{r.fee8}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="overflow-hidden rounded-xl border border-teal-200 bg-white">
                      <div className="bg-cyan-700 px-3 py-1.5 text-center text-xs font-black uppercase text-white">
                        12 Classes / Month
                      </div>
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="bg-cyan-50 text-[10px] font-black uppercase text-cyan-900">
                            <th className="px-3 py-2 text-left">Students in Slot</th>
                            <th className="px-3 py-2 text-right">Fee / Student</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-cyan-100 font-bold text-[#06214a]">
                          {feePlans.planBRows.map((r) => (
                            <tr key={r.students}>
                              <td className="px-3 py-2">{r.students}</td>
                              <td className="px-3 py-2 text-right font-black text-cyan-800 text-sm">{r.fee12}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2 rounded-xl bg-white border border-teal-200 p-3 text-xs font-bold text-[#06214a]">
                    <div>📅 <strong>Compensation Classes:</strong> 8 Classes = 2 · 12 Classes = 2</div>
                    <div>⭐ <strong>Attendance Reward:</strong> 70–99% = +1 · 100% = +2</div>
                  </div>
                </div>
              </div>

              {/* ── PLAN C – PRIVATE ONE-ON-ONE ── */}
              <div className="overflow-hidden rounded-2xl border-2 border-[#06214a] shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-[#06214a] via-[#1e3a8a] to-[#0284c7] px-4 py-3 text-white">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">👤</span>
                    <h3 className="font-display text-base sm:text-lg font-black uppercase tracking-wide">
                      {feePlans.planCTitle}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-cyan-200">{feePlans.planCNote}</span>
                    <a
                      href={whatsappEnquiry(feePlans.planCTitle)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg bg-cyan-400 hover:bg-cyan-300 px-2.5 py-1 text-[10px] font-black text-[#06214a]"
                    >
                      💬 Enquire
                    </a>
                  </div>
                </div>

                <div className="p-3 sm:p-4 bg-sky-50/40 grid gap-4 lg:grid-cols-2">
                  <div className="space-y-2.5">
                    <div className="rounded-xl bg-[#0a336e] px-3 py-1.5 text-center text-xs font-black uppercase text-white">
                      Regular Payment Plan
                    </div>
                    <div className="overflow-x-auto rounded-xl border border-sky-200 bg-white">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="bg-sky-50 text-[10px] font-black uppercase text-[#06214a]">
                            <th className="px-2.5 py-2 text-left">Package</th>
                            <th className="px-2.5 py-2 text-center">Classes</th>
                            <th className="px-2.5 py-2 text-center">Fee / Class</th>
                            <th className="px-2.5 py-2 text-right">Total Fee</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-sky-100 font-bold text-[#06214a]">
                          {feePlans.planCRows.map((r) => (
                            <tr key={r.pkg}>
                              <td className="px-2.5 py-2 font-black">{r.pkg}</td>
                              <td className="px-2.5 py-2 text-center">{r.classes}</td>
                              <td className="px-2.5 py-2 text-center text-slate-600">{r.perClass}</td>
                              <td className="px-2.5 py-2 text-right font-black text-sky-700 text-sm">{r.regularTotal}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px] font-bold text-[#06214a] bg-white rounded-xl border border-sky-200 p-2.5">
                      <div>
                        <p className="font-black text-sky-800">Compensation</p>
                        <p>4 Cls = 1 · 8 & 12 Cls = 2</p>
                      </div>
                      <div>
                        <p className="font-black text-emerald-700">Attendance Reward</p>
                        <p>4 Cls: 100% = +1 · 8/12: +1/+2</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="rounded-xl bg-gradient-to-r from-cyan-500 to-sky-600 px-3 py-1.5 text-center text-xs font-black uppercase text-white">
                      Private Advance Payment Plan
                    </div>
                    <div className="rounded-xl bg-amber-100 border border-amber-300 px-3 py-1.5 text-center text-[10px] font-black uppercase text-amber-950">
                      30% Discount + Up to 2 Additional Compensation Classes
                    </div>
                    <div className="overflow-x-auto rounded-xl border border-cyan-200 bg-white">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="bg-cyan-50 text-[10px] font-black uppercase text-[#06214a]">
                            <th className="px-2.5 py-2 text-left">Package</th>
                            <th className="px-2.5 py-2 text-center">Regular</th>
                            <th className="px-2.5 py-2 text-center">30% Off</th>
                            <th className="px-2.5 py-2 text-right">Advance Fee</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-cyan-100 font-bold text-[#06214a]">
                          {feePlans.planCRows.map((r) => (
                            <tr key={r.pkg}>
                              <td className="px-2.5 py-2 font-black">{r.pkg}</td>
                              <td className="px-2.5 py-2 text-center text-slate-400 line-through">{r.regularTotal}</td>
                              <td className="px-2.5 py-2 text-center text-emerald-700">-{r.discount}</td>
                              <td className="px-2.5 py-2 text-right font-black text-sky-800 text-sm">{r.advanceTotal}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>

              {/* ── IMPORTANT NOTES & MONTHLY PACKAGES FOOTER ── */}
              <div className="grid gap-3 md:grid-cols-3 text-xs">
                <div className="md:col-span-2 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-slate-700">
                  <p className="font-black uppercase text-[#06214a] mb-1.5">₹ Important Notes</p>
                  <ul className="space-y-1 font-semibold text-[11px]">
                    {feePlans.importantNotes.map((note) => (
                      <li key={note}>• {note}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl border border-cyan-300 bg-[#06214a] p-4 text-white flex flex-col justify-center">
                  <p className="font-black uppercase text-cyan-300 mb-1">{feePlans.monthlyPackageTitle}</p>
                  <p className="text-[11px] font-medium text-sky-100 leading-relaxed">
                    {feePlans.monthlyPackageNote}
                  </p>
                </div>
              </div>
            </div>
          ) : null}
        </section>

        {/* ═══════════════════════════════════════════════════════
            3. SWIMMING VIDEOS (Coach can upload own videos to show)
            ═══════════════════════════════════════════════════════ */}
        <section className="rounded-2xl sm:rounded-[28px] bg-white p-4 sm:p-7 shadow-xl ring-1 ring-sky-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 mb-4 sm:mb-5">
            <div className="flex items-center justify-between gap-2 w-full sm:w-auto">
              <div className="min-w-0">
                <p className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.2em] text-sky-600">
                  Pool Showcase & Drills
                </p>
                <h2 className="font-display text-lg sm:text-3xl font-bold text-[#06214a] leading-tight">
                  Swimming Videos
                </h2>
              </div>

              <button
                type="button"
                onClick={() => onNavigateTab('library')}
                className="sm:hidden shrink-0 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 px-3 py-2 text-[11px] font-extrabold text-[#06214a] cursor-pointer"
              >
                Library →
              </button>
            </div>

            <div className="flex items-center gap-2">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setShowUploadModal(true)}
                  className="w-full sm:w-auto rounded-xl bg-gradient-to-r from-cyan-500 to-sky-600 hover:brightness-105 px-4 py-2 text-xs font-black text-white shadow cursor-pointer"
                >
                  ➕ Upload My Video
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigateTab('library')}
                className="hidden sm:inline-flex rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 px-3.5 py-2 text-xs font-extrabold text-[#06214a] cursor-pointer"
              >
                All Library Videos →
              </button>
            </div>
          </div>

          {videos.length === 0 ? (
            <div className="rounded-xl sm:rounded-2xl border border-dashed border-sky-200 bg-sky-50/50 p-4 sm:p-7 text-center">
              <p className="text-xs sm:text-sm font-bold text-slate-600">
                No showcase videos yet. {isAdmin ? 'Tap "➕ Upload My Video" to add your first swimming video!' : 'Check Swim Library for technique videos.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {videos.slice(0, 6).map((vid) => (
                <div
                  key={vid.id}
                  className="group rounded-2xl border border-sky-100 bg-sky-50/60 overflow-hidden shadow-xs hover:shadow-md transition flex flex-col justify-between"
                >
                  <button
                    type="button"
                    onClick={() => setActiveVideo(vid)}
                    className="relative aspect-video w-full bg-gradient-to-br from-[#06214a] to-[#0b4a8f] flex items-center justify-center cursor-pointer overflow-hidden"
                  >
                    <div className="grid h-14 w-14 place-items-center rounded-full bg-cyan-400 text-[#06214a] text-xl font-black shadow-lg group-hover:scale-110 transition">
                      ▶
                    </div>
                    <span className="absolute bottom-2 right-2 rounded-lg bg-black/60 px-2 py-0.5 text-[10px] font-bold text-white">
                      {vid.swimmingLevel || 'All Levels'}
                    </span>
                  </button>

                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#06214a] line-clamp-1">
                        {vid.title}
                      </h3>
                      {vid.description && (
                        <p className="mt-1 text-xs text-slate-600 line-clamp-2">{vid.description}</p>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 pt-2 border-t border-sky-100">
                      <button
                        type="button"
                        onClick={() => setActiveVideo(vid)}
                        className="text-xs font-extrabold text-sky-700 hover:underline cursor-pointer"
                      >
                        Watch Video →
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={async () => {
                            if (window.confirm(`Delete "${vid.title}"?`)) {
                              await deleteMediaItem(vid.id);
                              await refreshVideos();
                            }
                          }}
                          className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                        >
                          🗑️ Delete
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="rounded-xl bg-white/80 backdrop-blur px-3.5 py-2.5 text-center text-[11px] sm:text-xs font-bold text-slate-600 shadow-xs ring-1 ring-sky-100">
          💡 Swipe left or right anywhere (or tap the top tabs) to switch between{' '}
          <strong className="text-[#06214a]">Home · Swim Book · Swim Library · Resources</strong>
        </div>
      </div>

      {/* ── INLINE VIDEO PLAYER MODAL ── */}
      {activeVideo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setActiveVideo(null)}
        >
          <div
            className="w-full max-w-3xl overflow-hidden rounded-3xl bg-[#06214a] border-2 border-cyan-400 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3 text-white border-b border-cyan-400/20">
              <h3 className="font-display text-lg font-bold truncate">{activeVideo.title}</h3>
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                className="rounded-full bg-white/10 hover:bg-white/20 px-3 py-1 text-xs font-black cursor-pointer"
              >
                ✕ Close
              </button>
            </div>
            <div className="aspect-video w-full bg-black">
              {(() => {
                const media = getPlayableEmbedUrl(activeVideo);
                return media.kind === 'video' ? (
                  <video src={media.src} controls autoPlay className="h-full w-full" />
                ) : (
                  <iframe
                    src={media.src}
                    title={activeVideo.title}
                    className="h-full w-full"
                    allow="autoplay; fullscreen"
                    allowFullScreen
                  />
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* ── ADMIN VIDEO UPLOAD MODAL ── */}
      {showUploadModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setShowUploadModal(false)}
        >
          <form
            onSubmit={handleUploadHomeVideo}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-[#06214a]">
                ➕ Upload Swimming Video
              </h3>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="text-sm font-black text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#06214a] mb-1">Video Title *</label>
              <input
                type="text"
                required
                value={videoTitle}
                onChange={(e) => setVideoTitle(e.target.value)}
                placeholder="e.g., Kids Freestyle Class Demo"
                className="w-full rounded-xl border border-sky-200 px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#06214a] mb-1">
                Upload Video File (from Phone / PC)
              </label>
              <input
                type="file"
                accept="video/*"
                onChange={handleVideoFileSelect}
                className="w-full rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-slate-700"
              />
              {videoFileName && (
                <p className="mt-1 text-[11px] font-bold text-emerald-700">✓ Selected: {videoFileName}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#06214a] mb-1">
                Or Paste Video Link (Google Drive / YouTube / MP4)
              </label>
              <input
                type="text"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://drive.google.com/file/d/..."
                className="w-full rounded-xl border border-sky-200 px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#06214a] mb-1">Description</label>
              <textarea
                rows={2}
                value={videoDesc}
                onChange={(e) => setVideoDesc(e.target.value)}
                placeholder="Short description for students & parents"
                className="w-full rounded-xl border border-sky-200 px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-cyan-500"
              />
            </div>

            <button
              type="submit"
              disabled={uploadingVideo || (!videoDataUrl && !videoUrl.trim())}
              className="w-full rounded-2xl bg-gradient-to-r from-[#06214a] to-sky-700 py-3 text-xs font-black text-white shadow-lg disabled:opacity-50 cursor-pointer"
            >
              {uploadingVideo ? '⏳ Uploading Video…' : '🚀 Upload & Show on Home'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
