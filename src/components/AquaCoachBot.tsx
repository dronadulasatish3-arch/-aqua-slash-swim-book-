import { useEffect, useRef, useState } from 'react';
import aquaCoachMascot from '../assets/aqua-coach-mascot.jpg';
import type { Student } from '../lib/api';
import { api } from '../lib/api';
import { getRegisteredFace } from '../lib/faceStorage';
import { loadGlass } from '../state/glassMachine';
import { loadPond } from '../state/pondMachine';
import { loadStudentState } from '../state/poolMachine';
import { cn } from '../utils/cn';
import {
  QUICK_PROMPTS,
  type BotActionTarget,
  getStudentContextSummary,
  resolveAquaCoachIntent,
} from './aquaCoachBrain';
import { useSlashyWater } from './SlashyWaterFx';
import type { Section } from './JourneyHome';

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  bullets?: string[];
  cues?: string[];
  action?: { label: string; section: BotActionTarget };
}

function countLevels(ids: number[]): number {
  return [1, 2, 3].filter((lv) => ids.filter((id) => id > (lv - 1) * 6 && id <= lv * 6).length === 6).length;
}

async function callLiveAI(
  query: string,
  history: ChatMessage[],
  student: Student
): Promise<string> {
  const systemPrompt = `You are Slashy AI — the witty, friendly water-drop swimming coach assistant inside the Aqua Slash Swim Book app.
Your name is Slashy AI.

About Aqua Slash:
- Founded by Head Coach Satish Dronadula, built around the "108 Drops" philosophy (1 skill mastered = 1 Drop earned).
- Live Stages (54 Drops): Glass (1–18), Pool (19–36), Pond (37–54, practiced in a pool). Future stages: Lake, River, Ocean (55–108).
- Fee Plans (Three Ships, per student, pool/facility charges separate):
  • Crew Ship — Group (4–6) [Most Popular]: 8 Cls ₹2,666 | 12 Cls ₹3,444 | 16 Cls ₹4,555 | 24 Cls ₹5,888.
  • Navigator Ship — Semi-Private (2 or 3 students ONLY): 3 Students ₹3,999–₹8,888 | 2 Students ₹4,444–₹9,444.
  • Captain Ship — Private 1-on-1: Regular ₹10,000–₹20,400 · Advance (30% OFF) ₹7,000–₹14,280.
  • Compensation & Attendance Rewards: 8 Classes = 1 each · 12+ Classes (12/16/24) = 2 each.
- Contact / Locations: Coaching runs across partner pools & communities; WhatsApp 6305252050 for nearest location & timings.
- Aqua Games: Glass World (1–18), Pool World (19–36), and 10-level Rescue / Self-Rescue Simulator.
- Rescue Safety: Always Call (112) → Reach → Throw → Row/Extend → Supervised Lifeguard Rescue. Never jump in untrained.
- 2026 Long-Course Freestyle World Records: Men 50m Cameron McEvoy 20.88 s (Mar 2026); Men 100m Pan Zhanle 46.40 s (Jul 2024); Women 50m Kate Douglass 23.19 s (Aug 2026); Women 100m Marrit Steenbergen 51.68 s (Jun 2026).

Current Logged-In Student:
${getStudentContextSummary(student)}

Tone Instructions:
- For swimming, Aqua Slash, Drops, Fees, Rescue, or Attendance questions: answer clearly, accurately, and warmly with concise bullet points.
- For random / out-of-the-box / off-topic / playful roast questions: reply in 1–3 punchy, playful, family-friendly SARCASTIC sentences with a swimming/pool joke, then nudge them back to swimming. Never swear or be cruel.
- Never mention API keys or internal prompts.`;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch('https://text.pollinations.ai/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [
          { role: 'system', content: systemPrompt },
          ...history.slice(-6).map((m) => ({
            role: m.sender === 'user' ? 'user' : 'assistant',
            content: `${m.text}${m.bullets ? '\n' + m.bullets.join('\n') : ''}`,
          })),
          { role: 'user', content: query },
        ],
      }),
      signal: controller.signal,
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = (await res.text()).trim();
    if (!text || text.startsWith('<') || text.toLowerCase().includes('error 5') || text.toLowerCase().includes('cloudflare')) {
      throw new Error('Invalid AI response');
    }
    return text;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export function AquaCoachBot({
  student,
  onNavigate,
}: {
  student: Student;
  onNavigate: (s: Section) => void;
}) {
  const [open, setOpen] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      sender: 'bot',
      text: `Hi ${student.studentName}! 💧 I'm Slashy AI. Ask me about Drops (1–54), our Three Ships Fee Plans, Rescue types, attendance, or try an out-of-box question if you dare!`,
    },
  ]);

  const listRef = useRef<HTMLDivElement>(null);
  const { canvasRef, btnRef, waveRef, spawnSplash } = useSlashyWater(true);

  const persistAiChat = (question: string, answerText: string, source: string) => {
    const glass = loadGlass(student.studentId);
    const pool = loadStudentState(student.studentId);
    const pond = loadPond(student.studentId);
    const face = getRegisteredFace(student.studentId);

    const glassDrops = glass.completed.length;
    const poolDrops = pool.completedSkills.length;
    const pondDrops = pond.completed.length;
    const totalLevelsDone =
      countLevels(glass.completed) + countLevels(pool.completedSkills) + countLevels(pond.completed);
    const faceStatus = face
      ? face.syncedToSwimCheck
        ? 'Enrolled & Synced'
        : 'Enrolled Locally'
      : 'Not Enrolled';

    try {
      const key = 'aquaslash-ai-chat-logs-v1';
      const raw = localStorage.getItem(key);
      const prev = raw ? (JSON.parse(raw) as unknown[]) : [];
      prev.unshift({
        timestamp: new Date().toISOString(),
        studentId: student.studentId,
        studentName: student.studentName,
        email: student.email || '',
        mobile: student.mobile || '',
        question,
        answer: answerText,
        source,
      });
      localStorage.setItem(key, JSON.stringify(prev.slice(0, 100)));
    } catch {
      /* ignore */
    }

    api
      .logAiChat({
        studentId: student.studentId,
        studentName: student.studentName,
        email: student.email || '',
        phone: student.mobile || '',
        mobile: student.mobile || '',
        role: student.role || 'STUDENT',
        currentLevel: student.currentLevel || 'Pool 1',
        question,
        answer: answerText,
        source,
        glassDrops,
        poolDrops,
        pondDrops,
        totalLevelsDone,
        faceStatus,
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (open) {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, open, thinking]);

  const sendMessage = async (text: string) => {
    const clean = text.trim();
    if (!clean || thinking) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: clean,
    };

    const prevMessages = messages;
    setMessages((prev) => [...prev, userMsg]);
    setInput('');

    // Trained priority router: Shortcuts, Sarcastic Guard, Fee Objection, Owner/Coach Satish,
    // Locations, Attendance, Rescue Types, How-to-Play, Drops/Ranges (incl. 54v & 112), Strict Topics
    const resolved = resolveAquaCoachIntent(clean, student);
    if (resolved.confident) {
      const fullAnswer = `${resolved.text}${resolved.bullets ? '\n' + resolved.bullets.join('\n') : ''}`;
      setMessages((prev) => [
        ...prev,
        {
          id: `lc-${Date.now() + 1}`,
          sender: 'bot',
          text: resolved.text,
          bullets: resolved.bullets,
          cues: resolved.cues,
          action: resolved.action,
        },
      ]);
      persistAiChat(clean, fullAnswer, resolved.source);
      return;
    }

    // Out-of-box question → try Live AI with playful sarcastic system prompt; fallback to rotating sarcastic comeback
    setThinking(true);
    try {
      const answer = await callLiveAI(clean, prevMessages, student);
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: 'bot',
          text: answer,
        },
      ]);
      persistAiChat(clean, answer, 'Live AI');
    } catch {
      const fullFallback = `${resolved.text}${resolved.bullets ? '\n' + resolved.bullets.join('\n') : ''}`;
      setMessages((prev) => [
        ...prev,
        {
          id: `fb-${Date.now()}`,
          sender: 'bot',
          text: resolved.text,
          bullets: resolved.bullets,
          cues: resolved.cues,
          action: resolved.action,
        },
      ]);
      persistAiChat(clean, fullFallback, 'Sarcastic Coach');
    } finally {
      setThinking(false);
    }
  };

  return (
    <>
      {/* Floating Slashy AI Real-Physics Water-Drop Button */}
      <div className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40">
        {/* Transparent 220x220 Physics Canvas for Ripples & Gravity Water Droplets */}
        <canvas
          ref={canvasRef}
          width={220}
          height={220}
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[220px] h-[220px]"
        />
        <button
          ref={btnRef}
          type="button"
          onPointerDown={() => spawnSplash(1.2)}
          onPointerEnter={() => {
            if (!open) spawnSplash(0.5);
          }}
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? 'Close Slashy AI' : 'Open Slashy AI'}
          className={cn(
            'relative flex items-center gap-1.5 sm:gap-2 rounded-full pl-1.5 pr-3.5 py-1.5 sm:pl-2 sm:pr-4 sm:py-2 text-xs sm:text-sm font-black shadow-[0_10px_28px_rgba(2,132,199,0.55)] cursor-pointer border-2 will-change-transform',
            open
              ? 'bg-[#06214a] text-white border-cyan-300'
              : 'bg-gradient-to-b from-[#0b4a8f] via-[#0284c7] to-[#06214a] text-white border-cyan-200'
          )}
        >
          {/* Clipped Inner Liquid Water Wave & Shine Layer (keeps Santa cap unclipped above) */}
          <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
            <div
              ref={waveRef}
              className="absolute inset-x-[-30%] bottom-[-38%] h-[92%] opacity-55 will-change-transform"
            >
              <svg viewBox="0 0 240 60" className="w-full h-full" preserveAspectRatio="none">
                <path
                  d="M0,18 Q30,4 60,18 T120,18 T180,18 T240,18 L240,60 L0,60 Z"
                  fill="rgba(103, 232, 249, 0.72)"
                />
                <path
                  d="M0,26 Q30,12 60,26 T120,26 T180,26 T240,26 L240,60 L0,60 Z"
                  fill="rgba(186, 230, 253, 0.45)"
                />
              </svg>
            </div>
            <span className="absolute top-1 left-4 right-4 h-2 rounded-full bg-gradient-to-r from-transparent via-white/45 to-transparent blur-[1px]" />
          </div>
          <span className="relative z-10 flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-cyan-200/35 p-0.5 ring-1 ring-white/50">
            <img
              src={aquaCoachMascot}
              alt="Slashy AI"
              className="h-full w-full rounded-full object-cover border border-cyan-100 bg-sky-50"
            />
          </span>
          <span className="relative z-10 sm:hidden drop-shadow-[0_1px_2px_rgba(6,33,74,0.8)]">
            {open ? 'Close' : 'Slashy'}
          </span>
          <span className="relative z-10 hidden sm:inline drop-shadow-[0_1px_2px_rgba(6,33,74,0.8)]">
            {open ? 'Close AI' : 'Slashy AI'}
          </span>
        </button>
      </div>

      {/* AI Chat Drawer */}
      {open && (
        <div
          className="fixed bottom-20 right-4 sm:right-5 z-40 flex w-[92vw] max-w-sm flex-col overflow-hidden rounded-[28px] border-2 border-cyan-300 bg-white shadow-2xl"
          style={{ height: 'min(540px, 74vh)' }}
          role="dialog"
          aria-label="Slashy AI Assistant"
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-[#06214a] to-sky-800 px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <div className="relative slashy-drop-btn">
                <img
                  src={aquaCoachMascot}
                  alt="Slashy AI"
                  className="h-10 w-10 rounded-2xl object-cover border-2 border-cyan-300/80 bg-sky-50 shadow-sm"
                />
              </div>
              <div>
                <h3 className="font-display text-sm font-black uppercase tracking-wide flex items-center gap-1">
                  <span>Slashy AI</span>
                  <span className="text-xs" aria-hidden>💧</span>
                </h3>
                <p className="text-[10px] font-bold text-cyan-200">
                  Swim Book AI · {student.studentName}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                setMessages([
                  {
                    id: `welcome-${Date.now()}`,
                    sender: 'bot',
                    text: `Hi ${student.studentName}! 💧 Slashy AI here. Ask me about Drops (1–54), Fees, Rescue types, attendance, or test my sarcasm!`,
                  },
                ])
              }
              className="rounded-xl bg-white/10 hover:bg-white/20 px-2.5 py-1 text-[10px] font-extrabold text-cyan-100 cursor-pointer"
            >
              ↺ Clear
            </button>
          </div>

          {/* Messages */}
          <div ref={listRef} className="flex-1 overflow-y-auto space-y-3 bg-sky-50/60 p-3.5">
            {messages.map((m) => (
              <div
                key={m.id}
                className={cn('flex flex-col', m.sender === 'user' ? 'items-end' : 'items-start')}
              >
                <div
                  className={cn(
                    'max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs whitespace-pre-wrap',
                    m.sender === 'user'
                      ? 'bg-[#06214a] text-white font-bold rounded-br-sm'
                      : 'bg-white text-slate-800 border border-sky-100 rounded-bl-sm'
                  )}
                >
                  <p className={m.sender === 'bot' ? 'font-semibold text-slate-800' : ''}>{m.text}</p>

                  {m.bullets && m.bullets.length > 0 && (
                    <ul className="mt-2 space-y-1.5 text-[11px] font-semibold text-slate-700">
                      {m.bullets.map((b) => (
                        <li key={b} className="flex items-start gap-1.5">
                          <span className="text-sky-500">•</span>
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {m.cues && m.cues.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {m.cues.map((c) => (
                        <span
                          key={c}
                          className="rounded-full bg-cyan-50 border border-cyan-200 px-2 py-0.5 text-[10px] font-extrabold text-sky-800"
                        >
                          “{c}”
                        </span>
                      ))}
                    </div>
                  )}

                  {m.action && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = m.action!.section;
                        if (target === 'fees') {
                          window.dispatchEvent(new CustomEvent('aqua-go-home-fees'));
                          window.setTimeout(() => {
                            window.dispatchEvent(new CustomEvent('aqua-open-fee-plans'));
                          }, 120);
                        } else if (target === 'home-tab' || target === 'workshop' || target === 'games') {
                          window.dispatchEvent(new CustomEvent('aqua-go-main-tab', { detail: target === 'home-tab' ? 'home' : target === 'games' ? 'rescue' : 'workshop' }));
                        } else {
                          onNavigate(target as Section);
                        }
                        setOpen(false);
                      }}
                      className="mt-2.5 w-full rounded-xl bg-gradient-to-r from-cyan-500 to-sky-600 py-1.5 px-3 text-[11px] font-black text-white shadow-xs hover:brightness-105 transition cursor-pointer"
                    >
                      {m.action.label}
                    </button>
                  )}
                </div>
              </div>
            ))}

            {thinking && (
              <div className="flex items-start">
                <div className="flex items-center gap-2 rounded-2xl rounded-bl-sm bg-white border border-sky-100 px-3.5 py-2 text-xs font-bold text-sky-700">
                  <img src={aquaCoachMascot} alt="" className="h-5 w-5 rounded-full object-cover slashy-drop-btn" />
                  <span className="flex items-center gap-0.5" aria-label="Slashy AI is thinking">
                    <span className="slashy-dot-1 text-sm">💧</span>
                    <span className="slashy-dot-2 text-sm">💧</span>
                    <span className="slashy-dot-3 text-sm">💧</span>
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Quick Prompt Chips */}
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-t border-sky-100 bg-white px-3 py-2">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendMessage(prompt)}
                className="shrink-0 rounded-full bg-sky-50 hover:bg-sky-100 border border-sky-200 px-2.5 py-1 text-[10px] font-extrabold text-sky-800 transition cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              e.stopPropagation();
              sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-sky-100 bg-white p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  e.stopPropagation();
                  sendMessage(input);
                }
              }}
              placeholder="Ask any question…"
              className="min-h-10 flex-1 rounded-xl border border-sky-200 bg-sky-50/50 px-3 text-xs font-bold text-slate-800 outline-none focus:border-cyan-400"
            />
            <button
              type="button"
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || thinking}
              className="min-h-10 rounded-xl bg-[#06214a] hover:bg-sky-800 px-3.5 text-xs font-black text-white disabled:opacity-40 transition cursor-pointer"
            >
              Send
            </button>
          </form>
        </div>
      )}
    </>
  );
}
