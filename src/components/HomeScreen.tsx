import { useCallback, useEffect, useRef, useState } from 'react';
import { AntarcticFreezeOverlay } from './AntarcticFreezeOverlay';
import aquaSlashLogo from '../assets/aqua-slash-logo.png';
import onePiecePoolBg from '../assets/onepiece-pool-bg.jpg';
import shipCrewImg from '../assets/ship-crew.jpg';
import shipNavigatorImg from '../assets/ship-navigator.jpg';
import shipCaptainImg from '../assets/ship-captain.jpg';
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
  duration: string;
  fee: string;
}

interface PlanBRow {
  students: string;
  fee8: string;
  fee16: string;
  fee12: string;
  fee24: string;
}

interface PlanCRow {
  pkg: string;
  duration: string;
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

const HOME_CONFIG_STORAGE_KEY = 'aquaslash-home-config-v4';

const DEFAULT_BANNER: HomeBannerConfig = {
  badge: 'Aqua Slash Swimming Academy',
  title: 'Learn to Swim with Confidence & Safety',
  subtitle:
    'Structured 108 Drops curriculum from water confidence to multi-stroke mastery in a safe swimming pool.',
  ctaLabel: '🏊 Open Swim Book →',
  images: [],
};

const DEFAULT_FEE_PLANS: FeePlansConfig = {
  sectionTitle: 'Fee Plans',
  sectionSubtitle: 'All fees are per student · Monthly and 2-month packages',
  planATitle: 'Plan A – Group',
  planABatchNote: 'Batch Size: Minimum 4 students | Maximum 6 students',
  planARows: [
    { pkg: '8 CLASSES', duration: '1 MONTH', fee: '₹2,666' },
    { pkg: '16 CLASSES', duration: '2 MONTHS', fee: '₹4,555' },
    { pkg: '12 CLASSES', duration: '1 MONTH', fee: '₹3,444' },
    { pkg: '24 CLASSES', duration: '2 MONTHS', fee: '₹5,888' },
  ],
  planBTitle: 'Plan B – Semi-Private',
  planBSlotNote: '2 or 3 students per coaching slot',
  planBRows: [
    { students: '2 STUDENTS', fee8: '₹4,444', fee16: '₹7,555', fee12: '₹5,555', fee24: '₹9,444' },
    { students: '3 STUDENTS', fee8: '₹3,999', fee16: '₹6,777', fee12: '₹5,222', fee24: '₹8,888' },
  ],
  planCTitle: 'Plan C – Private One-on-One',
  planCNote: '1 Coach + 1 Student',
  planCRows: [
    { pkg: '8 CLASSES', duration: '1 MONTH', regularTotal: '₹10,000', discount: '₹3,000', advanceTotal: '₹7,000' },
    { pkg: '16 CLASSES', duration: '2 MONTHS', regularTotal: '₹17,000', discount: '₹5,100', advanceTotal: '₹11,900' },
    { pkg: '12 CLASSES', duration: '1 MONTH', regularTotal: '₹12,000', discount: '₹3,600', advanceTotal: '₹8,400' },
    { pkg: '24 CLASSES', duration: '2 MONTHS', regularTotal: '₹20,400', discount: '₹6,120', advanceTotal: '₹14,280' },
  ],
  importantNotes: [
    'All fees are Aqua Slash coaching fees only — pool / community / facility entry charges are separate and not included.',
    'Coaching fees are non-refundable and non-transferable once classes begin.',
    'Monthly (1-month) and 2-month packages must be completed within their package validity period.',
    'Advance payment is required to confirm your slot (30% advance discount applies to Plan C Private 1-on-1).',
    'Compensation classes (8 Classes = 1 · 12 / 16 / 24 Classes = 2) are provided only when an eligible normal class is missed with prior notice.',
    'Attendance reward (8 Classes = +1 · 12 / 16 / 24 Classes = +2) is earned per package cycle.',
  ],
  monthlyPackageTitle: '📅 Monthly and 2-Month Packages',
  monthlyPackageNote: 'Schedules and additional classes are subject to coach, pool, and operational availability.',
};

function loadLocalHomeConfig(): FullHomeConfig {
  try {
    const raw = localStorage.getItem(HOME_CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<FullHomeConfig>;
      const mergedFeePlans = { ...DEFAULT_FEE_PLANS, ...(parsed.feePlans || {}) };
      mergedFeePlans.sectionTitle = (mergedFeePlans.sectionTitle || 'Fee Plans').replace(/💦\s*/g, '').trim() || 'Fee Plans';
      mergedFeePlans.planBRows = (mergedFeePlans.planBRows || DEFAULT_FEE_PLANS.planBRows).filter(
        (r) => !/^1\s*STUDENT/i.test(r.students.trim()),
      );
      if (mergedFeePlans.planBRows.length === 0) {
        mergedFeePlans.planBRows = DEFAULT_FEE_PLANS.planBRows;
      }
      return {
        banner: { ...DEFAULT_BANNER, ...(parsed.banner || {}) },
        feePlans: mergedFeePlans,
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

function LuffyStrawHat({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 48" className={className} role="img" aria-label="Yellow straw hat with red band">
      {/* Wide curved golden-yellow brim */}
      <ellipse cx="32" cy="33" rx="29" ry="9.5" fill="#FACC15" stroke="#4A2E16" strokeWidth="3.2" />
      {/* Brim inner shadow */}
      <ellipse cx="32" cy="31" rx="21.5" ry="6" fill="#EAB308" />
      {/* Straw crown dome */}
      <path
        d="M14 31 C14 14, 21 6.5, 32 6.5 C43 6.5, 50 14, 50 31 Z"
        fill="#FDE047"
        stroke="#4A2E16"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      {/* Top shine */}
      <path d="M22 14 C25 10.8, 29 9.5, 33 9.5" stroke="#FEF9C3" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      {/* Woven straw texture lines */}
      <path d="M19.5 20.5 Q32 16.5 44.5 20.5" stroke="#CA8A04" strokeWidth="1.2" fill="none" opacity="0.7" />
      <path d="M23.5 14 Q32 11.5 40.5 14" stroke="#CA8A04" strokeWidth="1.1" fill="none" opacity="0.6" />
      {/* Iconic bold RED band / rope */}
      <path
        d="M14 25.5 Q32 32.5 50 25.5 L50.4 31.2 Q32 38.2 13.6 31.2 Z"
        fill="#DC2626"
        stroke="#4A2E16"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Red ribbon highlight */}
      <path d="M18 28 Q32 33 46 28" stroke="#FCA5A5" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.85" />
      {/* Red rope knot accent */}
      <circle cx="48" cy="28.7" r="2.1" fill="#B91C1C" stroke="#4A2E16" strokeWidth="1.2" />
    </svg>
  );
}

const WINTER_OFFER_DEADLINE_ISO = '2027-02-01T00:00:00+05:30';
const FEE_HIKE_MULTIPLIER = 1.2; // +20% fee hike starting Feb 2027

function parseInr(value: string): number | null {
  const num = Number(String(value).replace(/[^\d.]/g, ''));
  return Number.isFinite(num) && num > 0 ? num : null;
}

function formatInr(num: number): string {
  return `₹${Math.round(num).toLocaleString('en-IN')}`;
}

function calcHikedInr(value: string, multiplier = FEE_HIKE_MULTIPLIER): string {
  const parsed = parseInr(value);
  return parsed ? formatInr(parsed * multiplier) : value;
}

function useWinterOfferCountdown(deadlineIso = WINTER_OFFER_DEADLINE_ISO) {
  const compute = () => {
    const msLeft = Math.max(0, new Date(deadlineIso).getTime() - Date.now());
    const totalMins = Math.floor(msLeft / 60000);
    const days = Math.floor(totalMins / (60 * 24));
    const hours = Math.floor((totalMins % (60 * 24)) / 60);
    const mins = totalMins % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    return {
      expired: msLeft <= 0,
      days,
      hours,
      mins,
      bannerLabel: `${days}D : ${pad(hours)}H : ${pad(mins)}M`,
      pillLabel: `${days}D ${pad(hours)}H ${pad(mins)}M LEFT`,
    };
  };
  const [state, setState] = useState(compute);
  useEffect(() => {
    const id = window.setInterval(() => setState(compute()), 15000);
    return () => window.clearInterval(id);
  }, [deadlineIso]);
  return state;
}

function PriceBoxSnowTrim() {
  return (
    <svg
      viewBox="0 0 280 26"
      preserveAspectRatio="none"
      aria-hidden
      className="pointer-events-none absolute -top-2 -left-1 -right-1 w-[calc(100%+8px)] h-6 z-10"
    >
      <path
        d="M0,10 Q18,2 38,8 Q60,0 82,6 Q110,12 138,6 Q168,0 198,6 Q226,12 248,5 Q266,0 280,8 L280,14 Q264,18 256,24 Q248,14 234,12 Q212,18 190,10 Q162,15 138,10 Q108,16 84,10 Q56,16 34,12 Q20,16 14,25 Q8,14 0,14 Z"
        fill="#f0f9ff"
        stroke="#bae6fd"
        strokeWidth="1.2"
      />
      <path
        d="M4,8 Q24,2 44,7 Q72,1 98,6 Q140,11 182,5 Q220,1 252,7 Q268,3 276,7"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function HomeScreen({
  onNavigateTab,
}: {
  onNavigateTab: (tab: MainTab) => void;
  onOpenComics?: () => void;
}) {
  const { isAdmin } = useAdmin();
  const winterOffer = useWinterOfferCountdown();
  const showFee = (base: string) => (winterOffer.expired ? calcHikedInr(base) : base);

  const [homeConfig, setHomeConfig] = useState<FullHomeConfig>(loadLocalHomeConfig);
  const [slideIdx, setSlideIdx] = useState(0);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  // Banner Editor State
  const [editingBanner, setEditingBanner] = useState(false);
  const [bannerDraft, setBannerDraft] = useState<HomeBannerConfig>(homeConfig.banner);
  const [imageUrlInput, setImageUrlInput] = useState('');

  // Fee Plans Visibility & Editor State (hidden by default; tap any card or "See All Plans")
  const [selectedFeePlan, setSelectedFeePlan] = useState<'all' | 'A' | 'B' | 'C' | null>(null);
  const [activeShipSlide, setActiveShipSlide] = useState(0);
  const [editingPlans, setEditingPlans] = useState(false);
  const [feeDraft, setFeeDraft] = useState<FeePlansConfig>(homeConfig.feePlans);
  const shipCarouselRef = useRef<HTMLDivElement>(null);
  const planDetailsRef = useRef<HTMLDivElement>(null);
  const feePlansSectionRef = useRef<HTMLElement>(null);
  const [freezePhase, setFreezePhase] = useState<'clear' | 'whiteout' | 'morphing' | 'frozen'>('clear');
  const [freezeTaps, setFreezeTaps] = useState(0);

  const handleTriggerFreeze = useCallback(() => {
    window.dispatchEvent(new Event('aqua-trigger-freeze'));
  }, []);

  useEffect(() => {
    const scrollToFeePlans = () => {
      feePlansSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    window.addEventListener('aqua-open-fee-plans', scrollToFeePlans);
    return () => window.removeEventListener('aqua-open-fee-plans', scrollToFeePlans);
  }, []);

  const scrollToShip = useCallback((idx: number) => {
    const clamped = Math.max(0, Math.min(2, idx));
    setActiveShipSlide(clamped);
    const track = shipCarouselRef.current;
    if (!track) return;
    const card = track.children[clamped] as HTMLElement | undefined;
    if (!card) return;
    const targetLeft = card.offsetLeft - (track.clientWidth - card.clientWidth) / 2;
    track.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
  }, []);

  const handleShipCarouselScroll = useCallback(() => {
    const track = shipCarouselRef.current;
    if (!track) return;
    const center = track.scrollLeft + track.clientWidth / 2;
    let bestIdx = 0;
    let bestDist = Infinity;
    Array.from(track.children).forEach((child, idx) => {
      const el = child as HTMLElement;
      const elCenter = el.offsetLeft + el.clientWidth / 2;
      const d = Math.abs(elCenter - center);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = idx;
      }
    });
    setActiveShipSlide(bestIdx);
  }, []);

  const openFeePlan = useCallback((plan: 'all' | 'A' | 'B' | 'C', toggleSame = true) => {
    setSelectedFeePlan((prev) => {
      const next = toggleSame && prev === plan ? null : plan;
      if (next !== null) {
        setTimeout(() => {
          planDetailsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 90);
      }
      return next;
    });
  }, []);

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

  const snowflakes = [
    { left: '4%', delay: '0s', dur: '7s', size: '12px', char: '❄' },
    { left: '12%', delay: '1.8s', dur: '9s', size: '10px', char: '✦' },
    { left: '21%', delay: '0.7s', dur: '8s', size: '14px', char: '❄' },
    { left: '31%', delay: '3.2s', dur: '10s', size: '9px', char: '•' },
    { left: '42%', delay: '1.1s', dur: '7.5s', size: '13px', char: '❄' },
    { left: '53%', delay: '2.5s', dur: '9.5s', size: '11px', char: '✦' },
    { left: '64%', delay: '0.4s', dur: '8.5s', size: '15px', char: '❄' },
    { left: '74%', delay: '2.1s', dur: '7.2s', size: '10px', char: '•' },
    { left: '84%', delay: '1.4s', dur: '9.2s', size: '13px', char: '❄' },
    { left: '93%', delay: '3.0s', dur: '8.2s', size: '11px', char: '✦' },
  ];

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-b from-[#041838] via-[#0b3b75] to-[#e0f2fe] pb-20 sm:pb-24 font-modern">
      <AntarcticFreezeOverlay
        onPhaseChange={(nextPhase, nextTaps) => {
          setFreezePhase(nextPhase);
          setFreezeTaps(nextTaps);
        }}
      />
      <div className="mx-auto max-w-6xl px-3 sm:px-6 pt-3 sm:pt-5 space-y-4 sm:space-y-7">
        {saveMsg && (
          <div className="rounded-xl sm:rounded-2xl bg-emerald-500 text-white px-4 py-2.5 text-xs font-black text-center shadow-lg">
            {saveMsg}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════
            1. EDITABLE DISPLAY IMAGE(S) / HERO (Tap anywhere 10× for Antarctic Ice River!)
            ═══════════════════════════════════════════════════════ */}
        <section
          data-snow-surface="card"
          className="relative isolate overflow-hidden rounded-2xl sm:rounded-[28px] border border-cyan-200/55 bg-[#041838] text-white shadow-[0_0_45px_rgba(165,243,252,0.22)] select-none"
        >
          {/* Ambient drifting winter flakes */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
            {snowflakes.map((f, i) => (
              <span
                key={i}
                className="snowflake"
                style={{
                  left: f.left,
                  animationDelay: f.delay,
                  animationDuration: f.dur,
                  fontSize: f.size,
                }}
              >
                {f.char}
              </span>
            ))}
          </div>
          <div
            data-snow-ignore="true"
            className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 z-20 flex items-center gap-2"
          >
            {freezePhase === 'clear' && (
              <button
                type="button"
                onClick={handleTriggerFreeze}
                title="Trigger 100% snow whiteout -> 2s -> Antarctic ice river"
                className="rounded-xl border border-cyan-200/70 bg-cyan-950/75 hover:bg-cyan-900/90 backdrop-blur-sm px-2.5 py-1.5 sm:px-3 text-[11px] sm:text-xs font-black text-cyan-100 shadow-lg cursor-pointer active:scale-95 transition"
              >
                {freezeTaps > 0 ? `❄️ Snow ${freezeTaps * 10}%` : '❄️ Freeze'}
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setBannerDraft(banner);
                  setEditingBanner((v) => !v);
                }}
                className="rounded-xl bg-white/95 hover:bg-white px-2.5 py-1.5 sm:px-3 text-[11px] sm:text-xs font-black text-[#06214a] shadow-lg cursor-pointer"
              >
                {editingBanner ? '✕ Close Editor' : '✏️ Edit Display'}
              </button>
            )}
          </div>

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
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-block rounded-full bg-cyan-400/20 border border-cyan-300/40 px-2.5 py-0.5 sm:px-3 sm:py-1 text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-cyan-200">
                      {banner.badge}
                    </span>
                    <span className="inline-block rounded-full bg-amber-300 px-2.5 py-0.5 sm:py-1 text-[10px] font-black uppercase tracking-widest text-[#06214a] shadow">
                      ❄️ BETA VERSION
                    </span>
                  </div>
                  <h1 className="mt-1.5 sm:mt-2 ice-title-anim text-xl sm:text-4xl font-black tracking-tight leading-tight">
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
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        data-snow-surface="pill"
                        className="inline-block rounded-full bg-cyan-400/20 border border-cyan-300/40 px-2.5 py-1 text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-cyan-200"
                      >
                        {banner.badge}
                      </span>
                      <span
                        data-snow-surface="pill"
                        className="inline-block rounded-full bg-amber-300 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-[#06214a] shadow"
                      >
                        ❄️ BETA VERSION
                      </span>
                    </div>
                    <div
                      data-snow-surface="card"
                      className="md:hidden shrink-0 grid h-12 w-12 place-items-center rounded-xl bg-white p-1.5 shadow-lg"
                    >
                      <img src={aquaSlashLogo} alt="Aqua Slash" className="h-full w-full object-contain" />
                    </div>
                  </div>
                  <h1
                    data-snow-surface="text"
                    className="mt-2.5 sm:mt-3 ice-title-anim text-2xl sm:text-5xl font-black tracking-tight leading-tight"
                  >
                    {banner.title}
                  </h1>
                  <p className="mt-2 text-xs sm:text-base text-sky-100 leading-relaxed">
                    {banner.subtitle}
                  </p>
                  <div className="mt-4 sm:mt-5 grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 sm:gap-3">
                    <button
                      type="button"
                      data-snow-surface="button"
                      onClick={() => onNavigateTab('book')}
                      className="relative rounded-xl sm:rounded-2xl bg-gradient-to-r from-cyan-400 to-sky-400 px-3 py-2.5 sm:px-5 sm:py-3 text-xs sm:text-sm font-black text-[#06214a] shadow-lg hover:brightness-105 cursor-pointer text-center"
                    >
                      {banner.ctaLabel || '🏊 Open Swim Book →'}
                    </button>
                    <button
                      type="button"
                      data-snow-surface="button"
                      onClick={() => onNavigateTab('library')}
                      className="rounded-xl sm:rounded-2xl border border-white/30 bg-white/10 px-3 py-2.5 sm:px-5 sm:py-3 text-xs sm:text-sm font-extrabold text-white hover:bg-white/20 cursor-pointer text-center"
                    >
                      🎬 Swim Library
                    </button>
                  </div>
                </div>
                <div
                  data-snow-surface="card"
                  className="hidden md:grid relative shrink-0 h-36 w-36 place-items-center rounded-3xl bg-white p-3 shadow-2xl ring-2 ring-cyan-100/80"
                >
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
            2. OFFICIAL AQUA SLASH FEE PLANS (One Piece Floating Parchment Voyage UI)
            ═══════════════════════════════════════════════════════ */}
        <section
          id="fee-plans"
          data-snow-surface="card"
          ref={feePlansSectionRef}
          className="scroll-mt-20 relative overflow-hidden rounded-3xl sm:rounded-[32px] border-[3px] border-[#0b2545] shadow-2xl shadow-sky-950/35"
        >
          {/* Scenic One Piece Tropical Pool & Ocean Backdrop */}
          <div className="relative">
            <img
              src={onePiecePoolBg}
              alt="Aqua Slash Swim Academy Tropical Pool"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#041938]/55 via-sky-900/20 to-[#041938]/75" />

            <div className="relative z-10 p-3.5 sm:p-7 space-y-4 sm:space-y-6">
              {/* Top Nautical HUD Row */}
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-center justify-between gap-2.5 sm:gap-3">
                {/* Top-Left Swimmer Badge (Luffy Straw Hat SVG) */}
                <div className="flex w-full sm:w-auto items-center justify-between sm:justify-start gap-2.5">
                  <div
                    data-snow-surface="pill"
                    className="flex items-center gap-2 rounded-2xl border-2 border-[#4a2e16] bg-[#fdf6e3]/95 px-2.5 py-1 sm:px-3 sm:py-1.5 shadow-md"
                  >
                    <span className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#4a2e16] bg-gradient-to-b from-amber-100 to-amber-300 shadow-inner">
                      <LuffyStrawHat className="h-7 w-7 sm:h-8 sm:w-8" />
                    </span>
                    <div>
                      <div className="text-[10px] font-black uppercase tracking-wider text-[#4a2e16] whitespace-nowrap">
                        Aqua Slash · Fee Plans
                      </div>
                      <div className="h-2 w-24 sm:w-28 overflow-hidden rounded-full border border-[#4a2e16] bg-slate-200">
                        <div className="h-full w-4/5 bg-gradient-to-r from-cyan-400 to-sky-500" />
                      </div>
                    </div>
                  </div>

                  {/* Mobile Admin Edit + Compass */}
                  <div className="flex sm:hidden items-center gap-1.5">
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setFeeDraft(feePlans);
                          setEditingPlans((v) => !v);
                        }}
                        className="rounded-xl border-2 border-[#4a2e16] bg-[#fff7dc] hover:bg-amber-200 px-2.5 py-1.5 text-[11px] font-black text-[#4a2e16] shadow-md cursor-pointer transition"
                      >
                        {editingPlans ? '✕ Cancel' : '✏️ Edit'}
                      </button>
                    )}
                    <span className="compass-sway flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#4a2e16] bg-amber-200/95 text-lg shadow-md">
                      🧭
                    </span>
                  </div>
                </div>

                {/* Top-Center Wooden Scroll Banner */}
                <div
                  data-snow-surface="banner"
                  className="w-full sm:w-auto sm:mx-auto max-w-2xl rounded-2xl border-[3px] border-[#4a2e16] bg-gradient-to-b from-[#b87a3d] via-[#9c6129] to-[#7c4819] px-3.5 py-2 sm:px-5 sm:py-2.5 text-center shadow-lg"
                >
                  <div className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] sm:tracking-[0.2em] text-amber-200">
                    WELCOME TO AQUA WORLD · ONE WORLD. THREE SHIPS.
                  </div>
                  <h2 className="font-modern text-sm sm:text-xl font-black uppercase tracking-wider text-[#fff7dc] drop-shadow-[0_2px_0_#4a2e16]">
                    WHICH SHIP WILL YOU SAIL WITH?
                  </h2>
                  <p className="mt-0.5 text-[10px] sm:text-xs font-bold text-amber-100/95 leading-snug">
                    Find your crew, choose your ship &amp; begin your swimming adventure! ({feePlans.sectionSubtitle})
                  </p>
                </div>

                {/* Desktop Top-Right Compass + Admin Edit */}
                <div className="hidden sm:flex items-center gap-2">
                  <span className="compass-sway flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#4a2e16] bg-amber-200/95 text-xl shadow-md">
                    🧭
                  </span>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setFeeDraft(feePlans);
                        setEditingPlans((v) => !v);
                      }}
                      className="rounded-xl border-2 border-[#4a2e16] bg-[#fff7dc] hover:bg-amber-200 px-3 py-2 text-xs font-black text-[#4a2e16] shadow-md cursor-pointer transition"
                    >
                      {editingPlans ? '✕ Cancel' : '✏️ Edit Plans'}
                    </button>
                  )}
                </div>
              </div>

              {/* Frosted Ice Winter Offer Countdown Banner (20% Fee Hike Waived Until Feb 2027) */}
              <div
                data-snow-surface="banner"
                className="relative mx-auto max-w-4xl pt-1"
              >
                <div className="relative overflow-hidden rounded-2xl border-2 border-white/90 bg-gradient-to-r from-[#5ba8d8] via-[#8bd0f5] to-[#5ba8d8] px-3.5 sm:px-6 py-2.5 text-center shadow-[0_8px_24px_rgba(4,25,56,0.45),inset_0_2px_0_rgba(255,255,255,0.85)]">
                  <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11px] sm:text-sm font-black uppercase tracking-wide text-white drop-shadow-[0_1px_2px_rgba(4,24,56,0.85)]">
                    {winterOffer.expired ? (
                      <span>📈 NEW FEB 2027 FEES · +20% HIKE APPLIED</span>
                    ) : (
                      <>
                        <span>❄️ WINTER OFFER · 20% HIKE WAIVED</span>
                        <span className="hidden sm:inline opacity-80">|</span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#041838]/65 border border-white/55 px-2.5 py-0.5 text-[10px] sm:text-xs font-black tracking-wider text-cyan-100">
                          ENDS IN: {winterOffer.bannerLabel} (FEB 2027)
                        </span>
                        <span>❄️</span>
                      </>
                    )}
                  </div>
                </div>
                {/* Delicate Hanging Icicles Along Banner Bottom */}
                <svg
                  viewBox="0 0 900 22"
                  preserveAspectRatio="none"
                  aria-hidden
                  className="pointer-events-none absolute -bottom-3 inset-x-3 h-4 w-[calc(100%-24px)]"
                >
                  <g fill="#e0f2fe" opacity="0.92">
                    <polygon points="18,0 32,0 25,21" />
                    <polygon points="62,0 72,0 67,14" />
                    <polygon points="135,0 148,0 141.5,19" />
                    <polygon points="265,0 278,0 271.5,16" />
                    <polygon points="415,0 426,0 420.5,13" />
                    <polygon points="560,0 574,0 567,18" />
                    <polygon points="710,0 722,0 716,15" />
                    <polygon points="822,0 836,0 829,21" />
                    <polygon points="864,0 874,0 869,14" />
                  </g>
                </svg>
              </div>

              {/* 3 Floating Parchment Bounty Cards (Swipe Carousel on Mobile · 3-Col Grid on Desktop) */}
              <div
                ref={shipCarouselRef}
                onScroll={handleShipCarouselScroll}
                className="no-scrollbar -mx-3.5 px-5 pt-5 pb-3 flex overflow-x-auto snap-x snap-mandatory gap-4 scroll-smooth md:mx-0 md:px-0 md:pt-4 md:pb-2 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:items-stretch"
              >
                {/* LEFT CARD — PLAN A GROUP (MOST POPULAR) */}
                <div
                  onClick={() => openFeePlan('A')}
                  className="voyage-card-wrap voyage-float-left relative shrink-0 w-[84%] max-w-[330px] snap-center md:w-auto md:max-w-none flex flex-col justify-between cursor-pointer rounded-2xl border-[3px] border-[#6b3f16] bg-gradient-to-b from-[#fffaf0] via-[#faeacc] to-[#efd69e] p-4 sm:p-5 text-[#3e2611] shadow-[0_0_28px_rgba(251,191,36,0.5),0_14px_28px_rgba(4,25,56,0.45)]"
                >
                  {/* Most Popular Crown Badge */}
                  <div className="absolute -top-3.5 right-3 flex items-center gap-1 rounded-full border-2 border-[#4a2e16] bg-gradient-to-r from-amber-300 to-yellow-400 px-3 py-0.5 text-[10px] font-black uppercase text-[#4a2e16] shadow-md">
                    👑 Most Popular
                  </div>
                  <span className="absolute top-2 left-2 h-2.5 w-2.5 rounded-full border border-[#5c3a1b] bg-[#d49b4b]" />
                  <span className="absolute bottom-2 left-2 h-2.5 w-2.5 rounded-full border border-[#5c3a1b] bg-[#d49b4b]" />
                  <span className="absolute bottom-2 right-2 h-2.5 w-2.5 rounded-full border border-[#5c3a1b] bg-[#d49b4b]" />

                  <div className="text-center space-y-2">
                    <div className="text-2xl">⚓</div>
                    <h3 className="font-modern text-base sm:text-lg font-black uppercase tracking-wide text-[#4a2e16]">
                      CREW SHIP
                    </h3>
                    <div className="text-[10px] font-black uppercase tracking-widest text-[#06214a]/80">
                      GROUP SWIMMING
                    </div>
                    <p className="text-[10px] font-black uppercase tracking-wider text-[#0369a1]">
                      Many Swimmers. One Crew. One Adventure!
                    </p>

                    <div className="overflow-hidden rounded-xl border-2 border-[#4a2e16] bg-sky-900 shadow-inner">
                      <img src={shipCrewImg} alt="Crew Ship Group Swimming" className="aspect-[16/9] w-full object-cover object-[50%_62%] scale-[1.09]" />
                    </div>

                    {/* Aqua Crystal Price Box (24 Classes First + Winter Offer 20% Hike Waived) */}
                    <div className="relative rounded-xl border-2 border-[#0e7490] bg-gradient-to-b from-[#38bdf8] to-[#0284c7] px-3 pt-3 pb-2 text-white shadow-inner">
                      <PriceBoxSnowTrim />
                      {!winterOffer.expired && (
                        <div className="text-xs sm:text-sm font-extrabold text-cyan-100/90 line-through decoration-white/80 decoration-2 leading-none">
                          {calcHikedInr(feePlans.planARows[3]?.fee || '₹5,888')}
                        </div>
                      )}
                      <div className="text-2xl sm:text-3xl font-black tracking-tight drop-shadow-[0_2px_0_#06214a] leading-tight">
                        {showFee(feePlans.planARows[3]?.fee || '₹5,888')}
                      </div>
                      {!winterOffer.expired && (
                        <div className="mx-auto my-1 inline-flex items-center gap-1 rounded-full border border-white/80 bg-white/25 px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-white shadow-sm backdrop-blur-xs">
                          ❄️ Winter Offer: {winterOffer.pillLabel}
                        </div>
                      )}
                      <div className="text-[10px] font-black uppercase tracking-widest text-cyan-100">
                        {feePlans.planARows[3]?.pkg || '24 CLASSES'} · {feePlans.planARows[3]?.duration || '2 MONTHS'}
                      </div>
                      <div className="text-[9px] font-bold text-cyan-100/90 mt-0.5">
                        1-Month from {showFee(feePlans.planARows[0]?.fee || '₹2,666')} (8 Classes)
                      </div>
                    </div>

                    <p className="text-[11px] font-bold text-[#4a2e16] leading-snug px-1">
                      Learn together, make friends, build confidence and grow stronger as a team.
                    </p>
                    <ul className="space-y-0.5 text-left text-[11px] font-bold text-[#4a2e16]/90 px-1">
                      <li>• 4–6 Swimmers · Compensation &amp; Rewards</li>
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openFeePlan('A');
                    }}
                    className="mt-3 w-full rounded-xl border-2 border-[#06214a] bg-gradient-to-b from-[#38bdf8] to-[#0369a1] hover:from-[#7dd3fc] hover:to-[#0284c7] py-2.5 text-xs font-black uppercase tracking-wider text-white shadow-[0_4px_0_#06214a] active:translate-y-0.5 cursor-pointer transition"
                  >
                    {selectedFeePlan === 'A' ? '▲ Hide Plan' : '👁️ View Plan'}
                  </button>
                </div>

                {/* CENTER CARD — PLAN B SEMI-PRIVATE (2–3 STUDENTS ONLY) */}
                <div
                  onClick={() => openFeePlan('B')}
                  className="voyage-card-wrap voyage-float-center relative shrink-0 w-[84%] max-w-[330px] snap-center md:w-auto md:max-w-none flex flex-col justify-between cursor-pointer rounded-2xl border-[3px] border-[#5c3a1b] bg-gradient-to-b from-[#fdf6e2] via-[#f6e8c8] to-[#ebd4a4] p-4 sm:p-5 text-[#3e2611] shadow-[0_14px_28px_rgba(4,25,56,0.45)]"
                >
                  <span className="absolute top-2 left-2 h-2.5 w-2.5 rounded-full border border-[#5c3a1b] bg-[#d49b4b]" />
                  <span className="absolute top-2 right-2 h-2.5 w-2.5 rounded-full border border-[#5c3a1b] bg-[#d49b4b]" />
                  <span className="absolute bottom-2 left-2 h-2.5 w-2.5 rounded-full border border-[#5c3a1b] bg-[#d49b4b]" />
                  <span className="absolute bottom-2 right-2 h-2.5 w-2.5 rounded-full border border-[#5c3a1b] bg-[#d49b4b]" />

                  <div className="text-center space-y-2">
                    <div className="text-2xl">🧭</div>
                    <h3 className="font-modern text-base sm:text-lg font-black uppercase tracking-wide text-[#4a2e16]">
                      NAVIGATOR SHIP
                    </h3>
                    <div className="text-[10px] font-black uppercase tracking-widest text-[#06214a]/80">
                      SEMI-PRIVATE SWIMMING
                    </div>
                    <p className="text-[10px] font-black uppercase tracking-wider text-teal-800">
                      Smaller Crew. More Guidance. Your Own Pace!
                    </p>

                    <div className="overflow-hidden rounded-xl border-2 border-[#4a2e16] bg-sky-900 shadow-inner">
                      <img src={shipNavigatorImg} alt="Navigator Ship Semi-Private Swimming" className="aspect-[16/9] w-full object-cover" />
                    </div>

                    {/* Aqua Crystal Price Box (24 Classes First + Winter Offer 20% Hike Waived) */}
                    <div className="relative rounded-xl border-2 border-[#0e7490] bg-gradient-to-b from-[#38bdf8] to-[#0284c7] px-3 pt-3 pb-2 text-white shadow-inner">
                      <PriceBoxSnowTrim />
                      {!winterOffer.expired && (
                        <div className="text-xs sm:text-sm font-extrabold text-cyan-100/90 line-through decoration-white/80 decoration-2 leading-none">
                          {calcHikedInr('₹8,888')}
                        </div>
                      )}
                      <div className="text-2xl sm:text-3xl font-black tracking-tight drop-shadow-[0_2px_0_#06214a] leading-tight">
                        {showFee('₹8,888')}
                      </div>
                      {!winterOffer.expired && (
                        <div className="mx-auto my-1 inline-flex items-center gap-1 rounded-full border border-white/80 bg-white/25 px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-white shadow-sm backdrop-blur-xs">
                          ❄️ Winter Offer: {winterOffer.pillLabel}
                        </div>
                      )}
                      <div className="text-[10px] font-black uppercase tracking-widest text-cyan-100">
                        24 CLASSES · 2 MONTHS (3 STUDENTS)
                      </div>
                      <div className="text-[9px] font-bold text-cyan-100/90 mt-0.5">
                        2 Students {showFee('₹9,444')} · 8 Classes from {showFee('₹3,999')}
                      </div>
                    </div>

                    <p className="text-[11px] font-bold text-[#4a2e16] leading-snug px-1">
                      Enjoy a smaller learning group with more personal attention from your coach.
                    </p>
                    <ul className="space-y-0.5 text-left text-[11px] font-bold text-[#4a2e16]/90 px-1">
                      <li>• 2 or 3 Students Only · Compensation &amp; Rewards</li>
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openFeePlan('B');
                    }}
                    className="mt-3 w-full rounded-xl border-2 border-[#06214a] bg-gradient-to-b from-[#38bdf8] to-[#0369a1] hover:from-[#7dd3fc] hover:to-[#0284c7] py-2.5 text-xs font-black uppercase tracking-wider text-white shadow-[0_4px_0_#06214a] active:translate-y-0.5 cursor-pointer transition"
                  >
                    {selectedFeePlan === 'B' ? '▲ Hide Plan' : '👁️ View Plan'}
                  </button>
                </div>

                {/* RIGHT CARD — PLAN C PRIVATE 1-ON-1 CAPTAIN */}
                <div
                  onClick={() => openFeePlan('C')}
                  className="voyage-card-wrap voyage-float-right relative shrink-0 w-[84%] max-w-[330px] snap-center md:w-auto md:max-w-none flex flex-col justify-between cursor-pointer rounded-2xl border-[3px] border-[#5c3a1b] bg-gradient-to-b from-[#fdf6e2] via-[#f6e8c8] to-[#ebd4a4] p-4 sm:p-5 text-[#3e2611] shadow-[0_14px_28px_rgba(4,25,56,0.45)]"
                >
                  <span className="absolute top-2 left-2 h-2.5 w-2.5 rounded-full border border-[#5c3a1b] bg-[#d49b4b]" />
                  <span className="absolute top-2 right-2 h-2.5 w-2.5 rounded-full border border-[#5c3a1b] bg-[#d49b4b]" />
                  <span className="absolute bottom-2 left-2 h-2.5 w-2.5 rounded-full border border-[#5c3a1b] bg-[#d49b4b]" />
                  <span className="absolute bottom-2 right-2 h-2.5 w-2.5 rounded-full border border-[#5c3a1b] bg-[#d49b4b]" />

                  <div className="text-center space-y-2">
                    <div className="text-2xl">👑</div>
                    <h3 className="font-modern text-base sm:text-lg font-black uppercase tracking-wide text-[#4a2e16]">
                      CAPTAIN SHIP
                    </h3>
                    <div className="text-[10px] font-black uppercase tracking-widest text-[#06214a]/80">
                      PRIVATE 1-ON-1 COACHING
                    </div>
                    <p className="text-[10px] font-black uppercase tracking-wider text-indigo-800">
                      One Swimmer. One Coach. One Personal Journey!
                    </p>

                    <div className="overflow-hidden rounded-xl border-2 border-[#4a2e16] bg-sky-900 shadow-inner">
                      <img src={shipCaptainImg} alt="Captain Ship Private 1-on-1 Coaching" className="aspect-[16/9] w-full object-cover" />
                    </div>

                    {/* Aqua Crystal Price Box (+ Winter Offer 20% Hike Waived) */}
                    <div className="relative rounded-xl border-2 border-[#0e7490] bg-gradient-to-b from-[#38bdf8] to-[#0284c7] px-3 pt-3 pb-2 text-white shadow-inner">
                      <PriceBoxSnowTrim />
                      {!winterOffer.expired && (
                        <div className="text-xs sm:text-sm font-extrabold text-cyan-100/90 line-through decoration-white/80 decoration-2 leading-none">
                          {calcHikedInr(feePlans.planCRows[0]?.advanceTotal || '₹7,000')}
                        </div>
                      )}
                      <div className="text-2xl sm:text-3xl font-black tracking-tight drop-shadow-[0_2px_0_#06214a] leading-tight">
                        {showFee(feePlans.planCRows[0]?.advanceTotal || '₹7,000')}
                      </div>
                      {!winterOffer.expired && (
                        <div className="mx-auto my-1 inline-flex items-center gap-1 rounded-full border border-white/80 bg-white/25 px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-white shadow-sm backdrop-blur-xs">
                          ❄️ Winter Offer: {winterOffer.pillLabel}
                        </div>
                      )}
                      <div className="text-[10px] font-black uppercase tracking-widest text-cyan-100">
                        30% OFF ADVANCE · REGULAR {showFee(feePlans.planCRows[0]?.regularTotal || '₹10,000')}
                      </div>
                      <div className="text-[9px] font-bold text-cyan-100/90 mt-0.5">
                        8 Classes · 1 Month (up to 24 Classes)
                      </div>
                    </div>

                    <p className="text-[11px] font-bold text-[#4a2e16] leading-snug px-1">
                      Get dedicated coaching, individual guidance and a learning plan built around you.
                    </p>
                    <ul className="space-y-0.5 text-left text-[11px] font-bold text-[#4a2e16]/90 px-1">
                      <li>• 1 Coach + 1 Student · Save 30% Advance</li>
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openFeePlan('C');
                    }}
                    className="mt-3 w-full rounded-xl border-2 border-[#06214a] bg-gradient-to-b from-[#38bdf8] to-[#0369a1] hover:from-[#7dd3fc] hover:to-[#0284c7] py-2.5 text-xs font-black uppercase tracking-wider text-white shadow-[0_4px_0_#06214a] active:translate-y-0.5 cursor-pointer transition"
                  >
                    {selectedFeePlan === 'C' ? '▲ Hide Plan' : '👁️ View Plan'}
                  </button>
                </div>
              </div>

              {/* Mobile Swipe Controls & Ship Indicator Dots */}
              <div className="flex md:hidden flex-col items-center gap-1.5 -mt-1">
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    aria-label="Previous ship"
                    onClick={() => scrollToShip(activeShipSlide === 0 ? 2 : activeShipSlide - 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#4a2e16] bg-[#fff7dc]/95 text-base font-black text-[#4a2e16] shadow active:scale-95 cursor-pointer"
                  >
                    ‹
                  </button>
                  <div className="flex items-center gap-1.5 rounded-full border-2 border-[#4a2e16] bg-[#041938]/75 px-2 py-1 backdrop-blur-sm">
                    {[
                      { idx: 0, icon: '⚓', label: 'Crew' },
                      { idx: 1, icon: '🧭', label: 'Navigator' },
                      { idx: 2, icon: '👑', label: 'Captain' },
                    ].map((s) => {
                      const active = activeShipSlide === s.idx;
                      return (
                        <button
                          key={s.label}
                          type="button"
                          onClick={() => scrollToShip(s.idx)}
                          className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-black uppercase transition-all cursor-pointer ${
                            active
                              ? 'bg-gradient-to-r from-amber-300 to-yellow-400 text-[#4a2e16] shadow'
                              : 'bg-white/15 text-amber-100/90 hover:bg-white/25'
                          }`}
                        >
                          <span>{s.icon}</span>
                          {active && <span>{s.label}</span>}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    aria-label="Next ship"
                    onClick={() => scrollToShip(activeShipSlide === 2 ? 0 : activeShipSlide + 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#4a2e16] bg-[#fff7dc]/95 text-base font-black text-[#4a2e16] shadow active:scale-95 cursor-pointer"
                  >
                    ›
                  </button>
                </div>
                <p className="text-[10px] font-black uppercase tracking-wider text-amber-100 drop-shadow-[0_1px_2px_rgba(4,25,56,0.9)]">
                  👈 Swipe left / right to change ship 👉
                </p>
              </div>

              {/* Bottom Call-to-Action & See All Plans */}
              <div className="flex flex-col items-center gap-2 text-center">
                <p className="rounded-full bg-[#041938]/80 border border-amber-300/45 px-4 py-1 text-[10px] sm:text-xs font-black uppercase tracking-wider text-amber-200 shadow">
                  THE ADVENTURE BEGINS WITH AQUA SLASH!
                </p>
                <button
                  type="button"
                  onClick={() => openFeePlan('all')}
                  className="rounded-xl border-2 border-[#4a2e16] bg-[#fff7dc]/95 hover:bg-amber-200 px-5 py-2 text-xs font-black uppercase tracking-wider text-[#4a2e16] shadow-md cursor-pointer transition active:scale-95"
                >
                  {selectedFeePlan === 'all' ? '▲ Hide All Plans' : '📋 See All Plans & Fee Conditions'}
                </button>
              </div>
            </div>
          </div>

          {((isAdmin && editingPlans) || selectedFeePlan !== null) && (
            <div
              ref={planDetailsRef}
              className="plan-slide-in scroll-mt-20 bg-white/95 p-3.5 sm:p-6 space-y-4 sm:space-y-5"
            >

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
                        placeholder="Package"
                        className="w-full rounded-lg border border-sky-200 px-2 py-1 text-[11px] font-black text-[#06214a]"
                      />
                      <input
                        type="text"
                        value={r.duration}
                        onChange={(e) => {
                          const next = [...feeDraft.planARows];
                          next[idx] = { ...r, duration: e.target.value };
                          setFeeDraft({ ...feeDraft, planARows: next });
                        }}
                        placeholder="Duration"
                        className="w-full rounded-lg border border-sky-200 px-2 py-1 text-[11px] font-bold text-slate-600"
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
                <div className="grid gap-2 sm:grid-cols-2">
                  {feeDraft.planBRows
                    .filter((r) => !/^1\s*STUDENT/i.test(r.students.trim()))
                    .map((r, idx) => (
                    <div key={idx} className="rounded-xl bg-white p-2.5 border border-teal-200 space-y-1.5">
                      <p className="text-[11px] font-black text-teal-900">{r.students}</p>
                      <div className="grid grid-cols-2 gap-1.5">
                        <input
                          type="text"
                          value={r.fee8}
                          onChange={(e) => {
                            const next = [...feeDraft.planBRows];
                            next[idx] = { ...r, fee8: e.target.value };
                            setFeeDraft({ ...feeDraft, planBRows: next });
                          }}
                          placeholder="8 Cls (1 Mo)"
                          className="w-full rounded-lg border border-teal-200 px-2 py-1 text-[11px] font-bold text-slate-800"
                        />
                        <input
                          type="text"
                          value={r.fee16}
                          onChange={(e) => {
                            const next = [...feeDraft.planBRows];
                            next[idx] = { ...r, fee16: e.target.value };
                            setFeeDraft({ ...feeDraft, planBRows: next });
                          }}
                          placeholder="16 Cls (2 Mo)"
                          className="w-full rounded-lg border border-teal-200 px-2 py-1 text-[11px] font-bold text-slate-800"
                        />
                        <input
                          type="text"
                          value={r.fee12}
                          onChange={(e) => {
                            const next = [...feeDraft.planBRows];
                            next[idx] = { ...r, fee12: e.target.value };
                            setFeeDraft({ ...feeDraft, planBRows: next });
                          }}
                          placeholder="12 Cls (1 Mo)"
                          className="w-full rounded-lg border border-teal-200 px-2 py-1 text-[11px] font-bold text-slate-800"
                        />
                        <input
                          type="text"
                          value={r.fee24}
                          onChange={(e) => {
                            const next = [...feeDraft.planBRows];
                            next[idx] = { ...r, fee24: e.target.value };
                            setFeeDraft({ ...feeDraft, planBRows: next });
                          }}
                          placeholder="24 Cls (2 Mo)"
                          className="w-full rounded-lg border border-teal-200 px-2 py-1 text-[11px] font-bold text-slate-800"
                        />
                      </div>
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
                <div className="grid gap-2 sm:grid-cols-4">
                  {feeDraft.planCRows.map((r, idx) => (
                    <div key={idx} className="rounded-xl bg-white p-2.5 border border-indigo-200 space-y-1.5">
                      <p className="text-[11px] font-black text-indigo-900">{r.pkg} · {r.duration}</p>
                      <input
                        type="text"
                        value={r.regularTotal}
                        onChange={(e) => {
                          const next = [...feeDraft.planCRows];
                          next[idx] = { ...r, regularTotal: e.target.value };
                          setFeeDraft({ ...feeDraft, planCRows: next });
                        }}
                        placeholder="Regular Fee"
                        className="w-full rounded-lg border border-indigo-200 px-2 py-1 text-xs font-bold text-slate-800"
                      />
                      <input
                        type="text"
                        value={r.discount}
                        onChange={(e) => {
                          const next = [...feeDraft.planCRows];
                          next[idx] = { ...r, discount: e.target.value };
                          setFeeDraft({ ...feeDraft, planCRows: next });
                        }}
                        placeholder="30% Discount"
                        className="w-full rounded-lg border border-indigo-200 px-2 py-1 text-xs font-bold text-emerald-700"
                      />
                      <input
                        type="text"
                        value={r.advanceTotal}
                        onChange={(e) => {
                          const next = [...feeDraft.planCRows];
                          next[idx] = { ...r, advanceTotal: e.target.value };
                          setFeeDraft({ ...feeDraft, planCRows: next });
                        }}
                        placeholder="Advance Fee"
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
          ) : selectedFeePlan !== null ? (
            <div className="space-y-4 sm:space-y-6">
              {/* Top Quick Switcher + See All Plans Button (Mobile Scrollable) */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-sky-100">
                <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {(
                    [
                      { id: 'A', label: '⚓ Crew Ship' },
                      { id: 'B', label: '🧭 Navigator' },
                      { id: 'C', label: '👑 Captain' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedFeePlan(t.id)}
                      className={`shrink-0 rounded-xl px-3 py-2 text-xs font-black transition cursor-pointer active:scale-95 ${
                        selectedFeePlan === t.id
                          ? 'bg-[#06214a] text-cyan-200 shadow-sm'
                          : 'bg-sky-50 text-[#06214a] hover:bg-sky-100'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                  {selectedFeePlan !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setSelectedFeePlan('all')}
                      className="shrink-0 sm:hidden rounded-xl bg-gradient-to-r from-[#06214a] to-[#0b4a8f] px-3 py-2 text-xs font-black text-amber-300 shadow-sm cursor-pointer active:scale-95"
                    >
                      📋 All Plans
                    </button>
                  )}
                </div>
                <div className="flex items-center justify-end gap-2">
                  {selectedFeePlan !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setSelectedFeePlan('all')}
                      className="hidden sm:inline-flex rounded-xl bg-gradient-to-r from-[#06214a] to-[#0b4a8f] hover:from-[#0b3b75] hover:to-[#0d5db5] px-4 py-1.5 text-xs font-black text-amber-300 shadow-sm cursor-pointer transition"
                    >
                      📋 See All Plans
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedFeePlan(null)}
                    className="w-full sm:w-auto rounded-xl border border-slate-200 bg-slate-100 hover:bg-slate-200 px-3 py-2 sm:py-1.5 text-xs font-black text-slate-700 cursor-pointer transition active:scale-95"
                  >
                    ✕ Close Details
                  </button>
                </div>
              </div>

              {/* Winter Offer / +20% Feb 2027 Fee Hike Notice Strip */}
              <div className="rounded-xl border border-cyan-300 bg-gradient-to-r from-sky-50 via-cyan-50 to-sky-50 px-3.5 py-2.5 text-center text-[11px] sm:text-xs font-black text-[#06214a] shadow-sm">
                {winterOffer.expired ? (
                  <span>📈 Feb 2027 Fee Revision Active (+20% hike applied to all packages below).</span>
                ) : (
                  <span>
                    ❄️ <strong>Winter Offer:</strong> 20% fee hike (crossed out) is <strong>waived until Feb 1, 2027</strong> · Ends in{' '}
                    <span className="inline-block rounded-full bg-[#06214a] px-2 py-0.5 text-[10px] text-cyan-200">
                      {winterOffer.bannerLabel}
                    </span>
                  </span>
                )}
              </div>

              {/* ── PLAN A – GROUP (CREW SHIP) ── */}
              {(selectedFeePlan === 'all' || selectedFeePlan === 'A') && (
              <div className="overflow-hidden rounded-2xl border-2 border-[#0b3b75] shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-[#06214a] to-[#0b4a8f] px-3.5 sm:px-4 py-3 text-white">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-lg">⚓</span>
                    <div className="min-w-0">
                      <h3 className="font-display text-sm sm:text-lg font-black uppercase tracking-wide leading-tight">
                        Crew Ship · {feePlans.planATitle}
                      </h3>
                      <p className="text-[10px] sm:text-[11px] font-bold text-cyan-200">{feePlans.planABatchNote}</p>
                    </div>
                  </div>
                  <a
                    href={whatsappEnquiry(feePlans.planATitle)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden sm:inline-flex rounded-lg bg-cyan-400 hover:bg-cyan-300 px-3 py-1.5 text-[11px] font-black text-[#06214a]"
                  >
                    💬 Enquire
                  </a>
                </div>

                {/* Mobile-Friendly Card View */}
                <div className="md:hidden p-3 bg-sky-50/60 space-y-2.5">
                  {[...feePlans.planARows].reverse().map((row) => {
                    const isBest = /24/.test(row.pkg);
                    return (
                      <div
                        key={`${row.pkg}-${row.duration}-m`}
                        className={`flex items-center justify-between gap-3 rounded-xl border p-3 shadow-sm ${
                          isBest
                            ? 'border-amber-400 bg-gradient-to-r from-amber-50 to-white ring-1 ring-amber-300'
                            : 'border-sky-200 bg-white'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-black text-[#06214a]">{row.pkg}</span>
                            {isBest && (
                              <span className="rounded-full bg-amber-300 px-2 py-0.5 text-[9px] font-black uppercase text-[#4a2e16]">
                                Popular
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-[11px] font-bold text-slate-500">{row.duration} · Per Student</div>
                        </div>
                        <div className="text-right">
                          {!winterOffer.expired && (
                            <div className="text-[10px] font-bold text-slate-400 line-through">
                              {calcHikedInr(row.fee)}
                            </div>
                          )}
                          <div className="text-lg font-black text-sky-700 leading-none">{showFee(row.fee)}</div>
                        </div>
                      </div>
                    );
                  })}

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div className="rounded-xl border border-sky-200 bg-white p-2.5 text-center">
                      <p className="text-[10px] font-black uppercase text-[#06214a]">📅 Compensation</p>
                      <p className="mt-0.5 text-[11px] font-black text-sky-700">8 Cls = 1</p>
                      <p className="text-[11px] font-black text-sky-700">12+ Cls = 2</p>
                    </div>
                    <div className="rounded-xl border border-emerald-200 bg-white p-2.5 text-center">
                      <p className="text-[10px] font-black uppercase text-emerald-800">⭐ Reward</p>
                      <p className="mt-0.5 text-[11px] font-black text-emerald-700">8 Cls = +1</p>
                      <p className="text-[11px] font-black text-emerald-700">12+ Cls = +2</p>
                    </div>
                  </div>

                  <a
                    href={whatsappEnquiry(feePlans.planATitle)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#06214a] to-[#0284c7] py-3 text-xs font-black uppercase tracking-wider text-white shadow-md active:scale-95"
                  >
                    💬 Enquire Crew Ship on WhatsApp
                  </a>
                </div>

                {/* Desktop Table View */}
                <div className="hidden md:grid p-4 bg-sky-50/40 gap-3 lg:grid-cols-3">
                  <div className="lg:col-span-2 overflow-x-auto rounded-xl border border-sky-200 bg-white">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="bg-[#0a336e] text-white text-[11px] uppercase tracking-wider">
                          <th className="px-3 py-2.5">Package</th>
                          <th className="px-3 py-2.5 text-center">Duration</th>
                          {!winterOffer.expired && <th className="px-3 py-2.5 text-right">Feb 2027 (+20%)</th>}
                          <th className="px-3 py-2.5 text-right">{winterOffer.expired ? 'New Fee (₹)' : 'Winter Offer (₹)'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-sky-100 font-bold text-[#06214a]">
                        {feePlans.planARows.map((row) => (
                          <tr key={`${row.pkg}-${row.duration}`} className="odd:bg-white even:bg-sky-50/70">
                            <td className="px-3 py-2.5 font-black">{row.pkg}</td>
                            <td className="px-3 py-2.5 text-center text-slate-600">{row.duration}</td>
                            {!winterOffer.expired && (
                              <td className="px-3 py-2.5 text-right text-slate-400 line-through">{calcHikedInr(row.fee)}</td>
                            )}
                            <td className="px-3 py-2.5 text-right font-black text-sky-700 text-sm">{showFee(row.fee)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex flex-col justify-between gap-2.5">
                    <div className="rounded-xl border border-sky-200 bg-white p-3 text-center">
                      <p className="text-[10px] font-black uppercase text-[#06214a]">📅 Compensation Classes</p>
                      <p className="text-[10px] font-bold text-slate-500">(Only for missed classes)</p>
                      <p className="mt-1 text-xs font-black text-sky-700">8 Classes = 1 · 12+ Classes = 2</p>
                    </div>
                    <div className="rounded-xl border border-emerald-200 bg-white p-3 text-center">
                      <p className="text-[10px] font-black uppercase text-emerald-800">⭐ Attendance Reward</p>
                      <p className="text-[10px] font-bold text-slate-500">(Additional classes)</p>
                      <p className="mt-1 text-xs font-black text-emerald-700">8 Classes = +1 · 12+ Classes = +2</p>
                      <p className="mt-1 text-[10px] font-semibold text-slate-500">
                        Earned per package attendance cycle.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              )}

              {/* ── PLAN B – SEMI-PRIVATE (NAVIGATOR SHIP) ── */}
              {(selectedFeePlan === 'all' || selectedFeePlan === 'B') && (
              <div className="overflow-hidden rounded-2xl border-2 border-teal-600 shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-teal-700 to-cyan-700 px-3.5 sm:px-4 py-3 text-white">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-lg">🧭</span>
                    <div className="min-w-0">
                      <h3 className="font-display text-sm sm:text-lg font-black uppercase tracking-wide leading-tight">
                        Navigator Ship · {feePlans.planBTitle}
                      </h3>
                      <p className="text-[10px] sm:text-[11px] font-bold text-cyan-100">{feePlans.planBSlotNote}</p>
                    </div>
                  </div>
                  <a
                    href={whatsappEnquiry(feePlans.planBTitle)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden sm:inline-flex rounded-lg bg-white hover:bg-cyan-50 px-3 py-1.5 text-[11px] font-black text-teal-800"
                  >
                    💬 Enquire
                  </a>
                </div>

                {/* Mobile-Friendly Card View */}
                <div className="md:hidden p-3 bg-teal-50/60 space-y-3">
                  {feePlans.planBRows.map((r) => (
                    <div key={`${r.students}-m`} className="rounded-xl border border-teal-200 bg-white overflow-hidden shadow-sm">
                      <div className="bg-gradient-to-r from-teal-700 to-cyan-700 px-3 py-2 flex items-center justify-between text-white">
                        <span className="text-xs font-black uppercase tracking-wider">👥 {r.students}</span>
                        <span className="text-[10px] font-bold text-cyan-100">Fee / Student</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 p-2.5">
                        <div className="rounded-lg bg-cyan-50 border border-cyan-200 p-2 text-center ring-1 ring-cyan-300">
                          <div className="text-[10px] font-black uppercase text-cyan-800">24 Cls · 2 Mo</div>
                          {!winterOffer.expired && <div className="text-[10px] font-bold text-slate-400 line-through">{calcHikedInr(r.fee24)}</div>}
                          <div className="text-base font-black text-cyan-900">{showFee(r.fee24)}</div>
                        </div>
                        <div className="rounded-lg bg-teal-50 border border-teal-200 p-2 text-center">
                          <div className="text-[10px] font-black uppercase text-teal-800">16 Cls · 2 Mo</div>
                          {!winterOffer.expired && <div className="text-[10px] font-bold text-slate-400 line-through">{calcHikedInr(r.fee16)}</div>}
                          <div className="text-base font-black text-teal-900">{showFee(r.fee16)}</div>
                        </div>
                        <div className="rounded-lg bg-slate-50 border border-slate-200 p-2 text-center">
                          <div className="text-[10px] font-black uppercase text-slate-600">12 Cls · 1 Mo</div>
                          {!winterOffer.expired && <div className="text-[10px] font-bold text-slate-400 line-through">{calcHikedInr(r.fee12)}</div>}
                          <div className="text-sm font-black text-teal-800">{showFee(r.fee12)}</div>
                        </div>
                        <div className="rounded-lg bg-slate-50 border border-slate-200 p-2 text-center">
                          <div className="text-[10px] font-black uppercase text-slate-600">8 Cls · 1 Mo</div>
                          {!winterOffer.expired && <div className="text-[10px] font-bold text-slate-400 line-through">{calcHikedInr(r.fee8)}</div>}
                          <div className="text-sm font-black text-teal-800">{showFee(r.fee8)}</div>
                        </div>
                      </div>
                    </div>
                  ))}

                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-xl border border-teal-200 bg-white p-2.5 text-center">
                      <p className="text-[10px] font-black uppercase text-teal-900">📅 Compensation</p>
                      <p className="mt-0.5 text-[11px] font-black text-teal-700">8 Cls = 1</p>
                      <p className="text-[11px] font-black text-teal-700">12+ Cls = 2</p>
                    </div>
                    <div className="rounded-xl border border-emerald-200 bg-white p-2.5 text-center">
                      <p className="text-[10px] font-black uppercase text-emerald-800">⭐ Reward</p>
                      <p className="mt-0.5 text-[11px] font-black text-emerald-700">8 Cls = +1</p>
                      <p className="text-[11px] font-black text-emerald-700">12+ Cls = +2</p>
                    </div>
                  </div>

                  <a
                    href={whatsappEnquiry(feePlans.planBTitle)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-700 to-cyan-600 py-3 text-xs font-black uppercase tracking-wider text-white shadow-md active:scale-95"
                  >
                    💬 Enquire Navigator Ship on WhatsApp
                  </a>
                </div>

                {/* Desktop Table View */}
                <div className="hidden md:block p-4 bg-teal-50/40 space-y-3">
                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="overflow-x-auto rounded-xl border border-teal-200 bg-white">
                      <div className="bg-teal-600 px-3 py-1.5 text-center text-[11px] font-black uppercase text-white">
                        8 Classes / 1 Month · 16 Classes / 2 Months
                      </div>
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="bg-teal-50 text-[10px] font-black uppercase text-teal-900">
                            <th className="px-2.5 py-2 text-left">Students in Slot</th>
                            <th className="px-2.5 py-2 text-right">1 Month (8)</th>
                            <th className="px-2.5 py-2 text-right">2 Months (16)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-teal-100 font-bold text-[#06214a]">
                          {feePlans.planBRows.map((r) => (
                            <tr key={r.students}>
                              <td className="px-2.5 py-2 font-black">{r.students}</td>
                              <td className="px-2.5 py-2 text-right font-black text-teal-700 text-sm">
                                {!winterOffer.expired && <span className="block text-[9px] font-bold text-slate-400 line-through">{calcHikedInr(r.fee8)}</span>}
                                {showFee(r.fee8)}
                              </td>
                              <td className="px-2.5 py-2 text-right font-black text-teal-900 text-sm">
                                {!winterOffer.expired && <span className="block text-[9px] font-bold text-slate-400 line-through">{calcHikedInr(r.fee16)}</span>}
                                {showFee(r.fee16)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="overflow-x-auto rounded-xl border border-teal-200 bg-white">
                      <div className="bg-cyan-700 px-3 py-1.5 text-center text-[11px] font-black uppercase text-white">
                        12 Classes / 1 Month · 24 Classes / 2 Months
                      </div>
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="bg-cyan-50 text-[10px] font-black uppercase text-cyan-900">
                            <th className="px-2.5 py-2 text-left">Students in Slot</th>
                            <th className="px-2.5 py-2 text-right">1 Month (12)</th>
                            <th className="px-2.5 py-2 text-right">2 Months (24)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-cyan-100 font-bold text-[#06214a]">
                          {feePlans.planBRows.map((r) => (
                            <tr key={r.students}>
                              <td className="px-2.5 py-2 font-black">{r.students}</td>
                              <td className="px-2.5 py-2 text-right font-black text-cyan-700 text-sm">
                                {!winterOffer.expired && <span className="block text-[9px] font-bold text-slate-400 line-through">{calcHikedInr(r.fee12)}</span>}
                                {showFee(r.fee12)}
                              </td>
                              <td className="px-2.5 py-2 text-right font-black text-cyan-900 text-sm">
                                {!winterOffer.expired && <span className="block text-[9px] font-bold text-slate-400 line-through">{calcHikedInr(r.fee24)}</span>}
                                {showFee(r.fee24)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="rounded-xl bg-white border border-teal-200 p-3 text-xs font-bold text-[#06214a] space-y-1">
                    <div className="grid gap-1 sm:grid-cols-2">
                      <div>📅 <strong>Compensation Classes:</strong> 8 Classes = 1 · 12+ Classes = 2</div>
                      <div>⭐ <strong>Attendance Reward:</strong> 8 Classes = +1 · 12+ Classes = +2</div>
                    </div>
                    <p className="text-[10px] font-semibold text-slate-500">
                      Earned per package attendance cycle.
                    </p>
                  </div>
                </div>
              </div>
              )}

              {/* ── PLAN C – PRIVATE ONE-ON-ONE (CAPTAIN SHIP) ── */}
              {(selectedFeePlan === 'all' || selectedFeePlan === 'C') && (
              <div className="overflow-hidden rounded-2xl border-2 border-[#06214a] shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-[#06214a] via-[#1e3a8a] to-[#0284c7] px-3.5 sm:px-4 py-3 text-white">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-lg">👑</span>
                    <div className="min-w-0">
                      <h3 className="font-display text-sm sm:text-lg font-black uppercase tracking-wide leading-tight">
                        Captain Ship · {feePlans.planCTitle}
                      </h3>
                      <p className="text-[10px] sm:text-[11px] font-bold text-cyan-200">{feePlans.planCNote}</p>
                    </div>
                  </div>
                  <a
                    href={whatsappEnquiry(feePlans.planCTitle)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden sm:inline-flex rounded-lg bg-cyan-400 hover:bg-cyan-300 px-3 py-1.5 text-[11px] font-black text-[#06214a]"
                  >
                    💬 Enquire
                  </a>
                </div>

                {/* Mobile-Friendly Card View */}
                <div className="md:hidden p-3 bg-sky-50/60 space-y-2.5">
                  <div className="rounded-xl bg-amber-100 border border-amber-300 px-3 py-1.5 text-center text-[10px] font-black uppercase text-amber-950">
                    🔥 Save 30% with Advance Payment
                  </div>
                  {feePlans.planCRows.map((r) => (
                    <div
                      key={`${r.pkg}-${r.duration}-m`}
                      className="rounded-xl border border-cyan-200 bg-white p-3 shadow-sm space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs font-black text-[#06214a]">{r.pkg}</div>
                          <div className="text-[10px] font-bold text-slate-500">{r.duration}</div>
                        </div>
                        <span className="rounded-full bg-emerald-100 border border-emerald-300 px-2.5 py-0.5 text-[10px] font-black text-emerald-800">
                          Save {r.discount}
                        </span>
                      </div>
                      <div className="flex items-end justify-between rounded-lg bg-gradient-to-r from-cyan-50 to-sky-50 px-3 py-2 border border-sky-100">
                        <div>
                          <div className="text-[9px] font-bold uppercase text-slate-500">Regular</div>
                          <div className="text-xs font-bold text-slate-400 line-through">{showFee(r.regularTotal)}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-[9px] font-black uppercase text-sky-700">
                            Advance (30% Off){!winterOffer.expired ? ' · Winter Offer' : ''}
                          </div>
                          {!winterOffer.expired && (
                            <div className="text-[10px] font-bold text-slate-400 line-through">{calcHikedInr(r.advanceTotal)}</div>
                          )}
                          <div className="text-lg font-black text-[#06214a] leading-none">{showFee(r.advanceTotal)}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                  <a
                    href={whatsappEnquiry(feePlans.planCTitle)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#06214a] to-[#0284c7] py-3 text-xs font-black uppercase tracking-wider text-white shadow-md active:scale-95"
                  >
                    💬 Enquire Captain Ship on WhatsApp
                  </a>
                </div>

                {/* Desktop Table View */}
                <div className="hidden md:grid p-4 bg-sky-50/40 gap-4 lg:grid-cols-2">
                  <div className="space-y-2.5">
                    <div className="rounded-xl bg-[#0a336e] px-3 py-1.5 text-center text-xs font-black uppercase text-white">
                      Regular Payment Plan
                    </div>
                    <div className="overflow-x-auto rounded-xl border border-sky-200 bg-white">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="bg-sky-50 text-[10px] font-black uppercase text-[#06214a]">
                            <th className="px-2.5 py-2 text-left">Package</th>
                            <th className="px-2.5 py-2 text-center">Duration</th>
                            <th className="px-2.5 py-2 text-right">Total Fee</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-sky-100 font-bold text-[#06214a]">
                          {feePlans.planCRows.map((r) => (
                            <tr key={`${r.pkg}-${r.duration}`}>
                              <td className="px-2.5 py-2 font-black">{r.pkg}</td>
                              <td className="px-2.5 py-2 text-center text-slate-600">{r.duration}</td>
                              <td className="px-2.5 py-2 text-right font-black text-sky-700 text-sm">
                                {!winterOffer.expired && <span className="block text-[9px] font-bold text-slate-400 line-through">{calcHikedInr(r.regularTotal)}</span>}
                                {showFee(r.regularTotal)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="rounded-xl bg-amber-100 border border-amber-300 px-3 py-1.5 text-center text-[10px] font-black uppercase text-amber-950">
                      30% Discount with Advance Payment
                    </div>
                    <div className="rounded-xl bg-gradient-to-r from-cyan-500 to-sky-600 px-3 py-1.5 text-center text-xs font-black uppercase text-white">
                      Private Advance Payment Plan
                    </div>
                    <div className="overflow-x-auto rounded-xl border border-cyan-200 bg-white">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="bg-cyan-50 text-[10px] font-black uppercase text-[#06214a]">
                            <th className="px-2 py-2 text-left">Package</th>
                            <th className="px-2 py-2 text-center">Regular</th>
                            <th className="px-2 py-2 text-center">30% Off</th>
                            <th className="px-2 py-2 text-right">Advance</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-cyan-100 font-bold text-[#06214a]">
                          {feePlans.planCRows.map((r) => (
                            <tr key={`${r.pkg}-${r.duration}`}>
                              <td className="px-2 py-2 font-black">
                                {r.pkg}
                                <span className="block text-[9px] font-bold text-slate-500">{r.duration}</span>
                              </td>
                              <td className="px-2 py-2 text-center text-slate-400 line-through">{showFee(r.regularTotal)}</td>
                              <td className="px-2 py-2 text-center text-emerald-700">-{winterOffer.expired ? calcHikedInr(r.discount) : r.discount}</td>
                              <td className="px-2 py-2 text-right font-black text-sky-800 text-sm">
                                {!winterOffer.expired && <span className="block text-[9px] font-bold text-slate-400 line-through">{calcHikedInr(r.advanceTotal)}</span>}
                                {showFee(r.advanceTotal)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
              )}

              {/* ── FEE CONDITIONS & IMPORTANT NOTES FOOTER ── */}
              <div className="grid gap-3 md:grid-cols-3 text-xs">
                <div className="md:col-span-2 rounded-2xl border-2 border-cyan-300/40 bg-white/95 p-4 text-slate-800 shadow-lg">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <p className="font-black uppercase text-[#06214a] text-xs sm:text-sm">
                      📜 Fee Conditions &amp; Important Notes
                    </p>
                    <span className="rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-[10px] font-black text-amber-900">
                      Must Read
                    </span>
                  </div>
                  <ul className="space-y-1.5 font-semibold text-[11px] sm:text-xs">
                    {feePlans.importantNotes.map((note) => (
                      <li key={note} className="flex items-start gap-2">
                        <span className="text-sky-600 font-black">•</span>
                        <span>{note}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl border-2 border-cyan-300/50 bg-gradient-to-br from-[#06214a] to-[#0b4a8f] p-4 text-white flex flex-col justify-center shadow-lg">
                  <p className="font-black uppercase text-cyan-300 mb-1">{feePlans.monthlyPackageTitle}</p>
                  <p className="text-[11px] font-medium text-sky-100 leading-relaxed">
                    {feePlans.monthlyPackageNote}
                  </p>
                </div>
              </div>
            </div>
          ) : null}
            </div>
          )}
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
                <h2 className="font-modern text-lg sm:text-3xl font-black tracking-tight text-[#06214a] leading-tight">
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
