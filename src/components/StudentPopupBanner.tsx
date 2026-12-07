import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useAdmin } from '../context/AdminContext';

export interface StudentPopupConfig {
  id: string;
  enabled: boolean;
  badge: string;
  title: string;
  message: string;
  ctaLabel?: string;
  ctaUrl?: string;
  updatedAt: string;
}

const POPUP_STORAGE_KEY = 'aquaslash-student-popup-v1';
const DISMISSED_KEY = 'aquaslash-dismissed-popups-v1';
const HOME_CONFIG_STORAGE_KEY = 'aquaslash-home-config-v4';

export const OPEN_POPUP_COMPOSER_EVENT = 'aquaslash-open-popup-composer';

const DEFAULT_POPUP: StudentPopupConfig = {
  id: '',
  enabled: false,
  badge: '📢 Coach Announcement',
  title: '',
  message: '',
  ctaLabel: '',
  ctaUrl: '',
  updatedAt: '',
};

function loadLocalPopup(): StudentPopupConfig {
  try {
    const raw = localStorage.getItem(POPUP_STORAGE_KEY);
    if (raw) return { ...DEFAULT_POPUP, ...(JSON.parse(raw) as Partial<StudentPopupConfig>) };
  } catch {
    /* ignore */
  }
  return DEFAULT_POPUP;
}

function getDismissedIds(): string[] {
  try {
    const raw = localStorage.getItem(DISMISSED_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function StudentPopupBanner() {
  const { isAdmin } = useAdmin();
  const [popup, setPopup] = useState<StudentPopupConfig>(loadLocalPopup);
  const [dismissedIds, setDismissedIds] = useState<string[]>(getDismissedIds);
  const [previewOpen, setPreviewOpen] = useState(false);

  // Admin Composer State
  const [composerOpen, setComposerOpen] = useState(false);
  const [draft, setDraft] = useState<StudentPopupConfig>(loadLocalPopup);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Sync popup from Google Sheets Home Config on mount
  useEffect(() => {
    api
      .getHomeConfig()
      .then((res) => {
        if (res && res.success && res.config && typeof res.config === 'object') {
          const remote = res.config as { popup?: Partial<StudentPopupConfig> };
          if (remote.popup && typeof remote.popup === 'object') {
            const merged = { ...DEFAULT_POPUP, ...remote.popup };
            setPopup(merged);
            setDraft(merged);
            try {
              localStorage.setItem(POPUP_STORAGE_KEY, JSON.stringify(merged));
            } catch {
              /* ignore */
            }
          }
        }
      })
      .catch(() => {});
  }, []);

  // Listen for AdminTopBar "📢 Student Pop-Up" click
  useEffect(() => {
    const handler = () => {
      setDraft(popup);
      setStatusMsg(null);
      setComposerOpen(true);
    };
    window.addEventListener(OPEN_POPUP_COMPOSER_EVENT, handler);
    return () => window.removeEventListener(OPEN_POPUP_COMPOSER_EVENT, handler);
  }, [popup]);

  const dismissPopup = (id: string) => {
    setPreviewOpen(false);
    if (!id) return;
    const next = Array.from(new Set([...dismissedIds, id])).slice(-25);
    setDismissedIds(next);
    try {
      localStorage.setItem(DISMISSED_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const syncPopupToCloud = async (nextPopup: StudentPopupConfig) => {
    setSaving(true);
    setStatusMsg(null);
    setPopup(nextPopup);
    setDraft(nextPopup);
    try {
      localStorage.setItem(POPUP_STORAGE_KEY, JSON.stringify(nextPopup));
    } catch {
      /* ignore */
    }

    // Merge with current Home Config (banner + feePlans) so we don't overwrite them
    let baseHome: Record<string, unknown> = {};
    try {
      const localHome = localStorage.getItem(HOME_CONFIG_STORAGE_KEY);
      if (localHome) baseHome = JSON.parse(localHome) as Record<string, unknown>;
    } catch {
      /* ignore */
    }
    try {
      const res = await api.getHomeConfig();
      if (res && res.success && res.config && typeof res.config === 'object') {
        baseHome = { ...(res.config as Record<string, unknown>), ...baseHome };
      }
    } catch {
      /* ignore */
    }

    const res = await api.saveHomeConfig({ ...baseHome, popup: nextPopup }).catch(() => ({ success: false }));
    setSaving(false);
    if (res && res.success) {
      setStatusMsg(nextPopup.enabled ? '✅ Pop-up sent & synced to all students!' : '🔕 Student pop-up turned off!');
    } else {
      setStatusMsg(
        nextPopup.enabled
          ? '✅ Saved locally! (Update Code.gs in Google Sheet to sync to all students’ phones.)'
          : '🔕 Turned off locally.'
      );
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim() || !draft.message.trim()) return;
    const nextPopup: StudentPopupConfig = {
      ...draft,
      id: `pop-${Date.now()}`,
      enabled: true,
      badge: draft.badge.trim() || '📢 Coach Announcement',
      title: draft.title.trim(),
      message: draft.message.trim(),
      ctaLabel: draft.ctaLabel?.trim() || '',
      ctaUrl: draft.ctaUrl?.trim() || '',
      updatedAt: new Date().toISOString(),
    };
    await syncPopupToCloud(nextPopup);
  };

  const handleDisable = async () => {
    const offPopup: StudentPopupConfig = {
      ...popup,
      enabled: false,
      updatedAt: new Date().toISOString(),
    };
    await syncPopupToCloud(offPopup);
  };

  const showToStudent =
    previewOpen || (popup.enabled && Boolean(popup.title.trim()) && !dismissedIds.includes(popup.id));
  const activeDisplay = previewOpen ? draft : popup;

  return (
    <>
      {/* ── STUDENT POP-UP MODAL ── */}
      {showToStudent && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => dismissPopup(activeDisplay.id)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-3xl border-2 border-cyan-300/60 bg-gradient-to-b from-[#06214a] via-[#0a336e] to-[#041838] text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-cyan-300/20 px-5 py-3.5">
              <span className="inline-block rounded-full bg-cyan-400/20 border border-cyan-300/40 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-cyan-200">
                {activeDisplay.badge || '📢 Coach Announcement'}
              </span>
              <button
                type="button"
                onClick={() => dismissPopup(activeDisplay.id)}
                className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 text-xs font-black text-white cursor-pointer"
                aria-label="Close announcement"
              >
                ✕
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-3">
              <h3 className="font-modern text-xl sm:text-2xl font-black text-white leading-tight">
                {activeDisplay.title}
              </h3>
              <p className="text-sm text-sky-100 whitespace-pre-line leading-relaxed">
                {activeDisplay.message}
              </p>

              <div className="pt-3 flex flex-wrap gap-2.5">
                {activeDisplay.ctaUrl && (
                  <a
                    href={activeDisplay.ctaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 text-center rounded-xl bg-amber-300 hover:bg-amber-200 px-4 py-2.5 text-xs sm:text-sm font-black text-[#06214a] shadow"
                  >
                    {activeDisplay.ctaLabel || 'Open Link →'}
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => dismissPopup(activeDisplay.id)}
                  className="flex-1 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 hover:brightness-105 px-4 py-2.5 text-xs sm:text-sm font-black text-[#06214a] shadow cursor-pointer"
                >
                  ✓ Got It
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── ADMIN POP-UP COMPOSER MODAL ── */}
      {isAdmin && composerOpen && (
        <div
          className="fixed inset-0 z-[65] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setComposerOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-3xl border-2 border-cyan-400/50 bg-[#06214a] text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/15 px-5 py-3.5">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-300">
                  Admin Broadcast
                </p>
                <h3 className="font-modern text-lg font-black">📢 Send Pop-Up Message to Students</h3>
              </div>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 text-xs font-black cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSend} className="p-5 space-y-3.5 max-h-[82vh] overflow-y-auto">
              {statusMsg && (
                <div className="rounded-xl bg-emerald-500/20 border border-emerald-400/50 px-3 py-2 text-xs font-bold text-emerald-200">
                  {statusMsg}
                </div>
              )}

              <div className="flex items-center justify-between rounded-xl bg-white/10 px-3.5 py-2 text-xs">
                <span className="font-bold text-sky-100">
                  Status:{' '}
                  <strong className={popup.enabled ? 'text-emerald-300' : 'text-slate-300'}>
                    {popup.enabled ? '🟢 Active for Students' : '⚫ Off'}
                  </strong>
                </span>
                {popup.enabled && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleDisable}
                    className="rounded-lg bg-rose-500 hover:bg-rose-400 px-2.5 py-1 text-[11px] font-black text-white cursor-pointer"
                  >
                    🔕 Turn Off
                  </button>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-sky-200 mb-1">Top Badge</label>
                <input
                  type="text"
                  value={draft.badge}
                  onChange={(e) => setDraft({ ...draft, badge: e.target.value })}
                  placeholder="📢 Coach Announcement"
                  className="w-full rounded-xl border border-cyan-400/35 bg-[#041838] px-3 py-2 text-xs font-semibold text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-sky-200 mb-1">Pop-Up Title *</label>
                <input
                  type="text"
                  required
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="e.g., Sunday Pool Timing Update / Winter Camp!"
                  className="w-full rounded-xl border border-cyan-400/35 bg-[#041838] px-3 py-2 text-xs font-bold text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-sky-200 mb-1">Message for Students *</label>
                <textarea
                  required
                  rows={4}
                  value={draft.message}
                  onChange={(e) => setDraft({ ...draft, message: e.target.value })}
                  placeholder="Write your announcement clearly for students & parents..."
                  className="w-full rounded-xl border border-cyan-400/35 bg-[#041838] px-3 py-2 text-xs text-white outline-none"
                />
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-bold text-sky-200 mb-1">Optional Button Label</label>
                  <input
                    type="text"
                    value={draft.ctaLabel || ''}
                    onChange={(e) => setDraft({ ...draft, ctaLabel: e.target.value })}
                    placeholder="e.g., Message Coach"
                    className="w-full rounded-xl border border-cyan-400/35 bg-[#041838] px-3 py-2 text-xs text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-sky-200 mb-1">Optional Link / WhatsApp URL</label>
                  <input
                    type="url"
                    value={draft.ctaUrl || ''}
                    onChange={(e) => setDraft({ ...draft, ctaUrl: e.target.value })}
                    placeholder="https://wa.me/..."
                    className="w-full rounded-xl border border-cyan-400/35 bg-[#041838] px-3 py-2 text-xs text-white outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 hover:brightness-105 px-4 py-2.5 text-xs sm:text-sm font-black text-[#06214a] shadow cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Sending…' : '📢 Send Pop-Up to All Students'}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 px-3.5 py-2.5 text-xs font-bold text-white cursor-pointer"
                >
                  👁️ Preview
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
