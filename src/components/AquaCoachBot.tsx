import { useEffect, useRef, useState } from 'react';
import { GLASS_SKILLS } from '../data/glass';
import { SKILLS } from '../data/curriculum';
import { POND_SKILLS } from '../data/pondCurriculum';
import type { Student } from '../lib/api';
import { getCachedStudentAttendance } from '../lib/attendanceStorage';
import { getRegisteredFace } from '../lib/faceStorage';
import { loadGlass } from '../state/glassMachine';
import { loadPond } from '../state/pondMachine';
import { loadStudentState } from '../state/poolMachine';
import { cn } from '../utils/cn';
import type { Section } from './JourneyHome';

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  bullets?: string[];
  cues?: string[];
  action?: { label: string; section: Section };
}

const QUICK_PROMPTS = [
  '📊 My Progress & Levels',
  '🎯 Next Skill to Practice',
  '📅 My Attendance',
  '📸 Face ID Setup',
  '💨 Freestyle Breathing',
  '🐬 Dolphin Kick Tips',
  '🐸 Breaststroke Whip Kick',
  '🛟 Pool Safety Rules',
];

function countLevels(ids: number[]): number {
  return [1, 2, 3].filter((lv) => ids.filter((id) => id > (lv - 1) * 6 && id <= lv * 6).length === 6).length;
}

function buildBotReply(query: string, student: Student): Omit<ChatMessage, 'id' | 'sender'> {
  const q = query.trim().toLowerCase();
  const glass = loadGlass(student.studentId);
  const pool = loadStudentState(student.studentId);
  const pond = loadPond(student.studentId);

  const glassDone = glass.completed.length;
  const poolDone = pool.completedSkills.length;
  const pondDone = pond.completed.length;
  const totalDrops = glassDone + poolDone + pondDone;
  const totalLevels =
    countLevels(glass.completed) + countLevels(pool.completedSkills) + countLevels(pond.completed);

  // 1. Progress & Levels query
  if (q.includes('progress') || q.includes('level') || q.includes('drop') || q.includes('how much') || q.includes('status')) {
    return {
      text: `Here is your live Aqua Slash progress for ${student.studentName} (${student.studentId}):`,
      bullets: [
        `Total Completed: ${totalDrops} / 54 Drops (${totalLevels} / 9 Levels)`,
        `🥛 Glass Stage: ${glassDone} / 18 Drops (${countLevels(glass.completed)} / 3 Levels)`,
        `🏊 Pool Stage: ${poolDone} / 18 Drops (${countLevels(pool.completedSkills)} / 3 Levels)`,
        `🪷 Pond Stage: ${pondDone} / 18 Drops (${countLevels(pond.completed)} / 3 Levels)`,
      ],
      action: { label: 'Open My Profile →', section: 'profile' },
    };
  }

  // 2. Next skill recommendation
  if (q.includes('next') || q.includes('practice') || q.includes('what should i') || q.includes('recommend')) {
    if (glassDone < 18) {
      const next = GLASS_SKILLS.find((s) => !glass.completed.includes(s.id)) || GLASS_SKILLS[0];
      return {
        text: `Your next recommended skill is in 🥛 Glass Stage — Drop ${next.id}: ${next.name}.`,
        bullets: [next.short, ...next.steps.slice(0, 3)],
        cues: next.cues,
        action: { label: 'Go to Glass Stage →', section: 'glass' },
      };
    }
    if (poolDone < 18) {
      const next = SKILLS.find((s) => !pool.completedSkills.includes(s.id)) || SKILLS[0];
      return {
        text: `Your next recommended skill is in 🏊 Pool Stage — Drop ${next.id}: ${next.name}.`,
        bullets: [next.short, ...next.steps.slice(0, 3)],
        cues: next.cues,
        action: { label: 'Go to Pool Stage →', section: 'pool' },
      };
    }
    const next = POND_SKILLS.find((s) => !pond.completed.includes(s.id)) || POND_SKILLS[0];
    return {
      text: `Your next recommended skill is in 🪷 Pond Stage (practiced in the pool) — Drop ${next.id}: ${next.name}.`,
      bullets: [next.short, ...next.steps.slice(0, 3)],
      cues: next.cues,
      action: { label: 'Go to Pond Stage →', section: 'pond' },
    };
  }

  // 3. Attendance query
  if (q.includes('attend') || q.includes('present') || q.includes('absent') || q.includes('class')) {
    const att = getCachedStudentAttendance(student.studentId, student.studentName);
    return {
      text: `Attendance summary for ${student.studentName}:`,
      bullets: [
        `Attendance Rate: ${att.percentage}%`,
        `Present: ${att.presentClasses} classes`,
        `Absent: ${att.absentClasses} classes`,
        `Total Recorded: ${att.totalClasses} classes`,
      ],
      action: { label: 'View Attendance in Profile →', section: 'profile' },
    };
  }

  // 4. Face ID / Swim Check registration
  if (q.includes('face') || q.includes('photo') || q.includes('camera') || q.includes('swim check') || q.includes('register')) {
    const face = getRegisteredFace(student.studentId);
    return {
      text: face
        ? `Your Face ID is enrolled for ${student.studentName}! ${
            face.syncedToSwimCheck
              ? 'It is synced with Aqua Slash Swim Check for live attendance.'
              : 'Open My Profile and tap "Sync to Swim Check" to upload it to the attendance scanner.'
          }`
        : `You can enroll your Face ID directly inside Student Profile:`,
      bullets: [
        'Open Student Profile → Biometric Face ID Registration',
        'Tap "📸 Snap & Register Face ID" and look straight at the camera',
        'Your name, email, and mobile link automatically and upload to Swim Check!',
      ],
      action: { label: 'Open Face ID in Profile →', section: 'profile' },
    };
  }

  // 5. Swim videos query
  if (q.includes('video') || q.includes('drill') || q.includes('library') || q.includes('watch')) {
    return {
      text: `You can watch your private coach drills and public technique videos anytime:`,
      bullets: [
        'Private Videos: Go to Student Profile → "My Swim Videos" tab',
        'Public Swim Library: Tap "📚 Swim Library" in the top bar',
      ],
      action: { label: 'Open My Videos →', section: 'videos' },
    };
  }

  // 6. Safety rules
  if (q.includes('safety') || q.includes('safe') || q.includes('pond') || q.includes('rule')) {
    return {
      text: `Aqua Slash Safety Rules (Important!):`,
      bullets: [
        'Always swim in a standard swimming pool with a qualified coach or supervising adult.',
        '"Pond" is a curriculum stage name only — never practice Pond Stage drills in an actual pond.',
        'Exhale smoothly underwater and never hold your breath to force endurance.',
        'Stop and rest at the wall if you feel dizzy, cold, or overtired.',
      ],
    };
  }

  // 7. Search across all 54 curriculum skills (Pond, Pool, Glass)
  const keywords = q
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !['how', 'what', 'the', 'for', 'and', 'tips', 'with', 'can', 'you', 'explain'].includes(w));

  if (keywords.length > 0) {
    type AnySkill = {
      stage: 'Glass' | 'Pool' | 'Pond';
      section: Section;
      id: number;
      name: string;
      short: string;
      steps: string[];
      cues: string[];
      mistakes: { mistake: string; fix: string }[];
    };

    const allSkills: AnySkill[] = [
      ...POND_SKILLS.map((s) => ({ ...s, stage: 'Pond' as const, section: 'pond' as Section })),
      ...SKILLS.map((s) => ({ ...s, stage: 'Pool' as const, section: 'pool' as Section })),
      ...GLASS_SKILLS.map((s) => ({ ...s, stage: 'Glass' as const, section: 'glass' as Section })),
    ];

    let best: { skill: AnySkill; score: number } | null = null;
    for (const sk of allSkills) {
      const hay = `${sk.name} ${sk.short} ${sk.steps.join(' ')} ${sk.cues.join(' ')}`.toLowerCase();
      let score = 0;
      for (const kw of keywords) {
        if (sk.name.toLowerCase().includes(kw)) score += 3;
        else if (hay.includes(kw)) score += 1;
      }
      if (score > 0 && (!best || score > best.score)) {
        best = { skill: sk, score };
      }
    }

    if (best) {
      const sk = best.skill;
      return {
        text: `${sk.stage} Stage · Drop ${sk.id}: ${sk.name} — ${sk.short}`,
        bullets: [
          ...sk.steps.slice(0, 3).map((st, idx) => `Step ${idx + 1}: ${st}`),
          ...(sk.mistakes[0] ? [`Fix: ${sk.mistakes[0].mistake} → ${sk.mistakes[0].fix}`] : []),
        ],
        cues: sk.cues,
        action: { label: `Practice in ${sk.stage} Stage →`, section: sk.section },
      };
    }
  }

  // 8. Greeting / fallback
  return {
    text: `Hi ${student.studentName}! I'm Aqua AI, your personal swim coach assistant. Ask me about:`,
    bullets: [
      'Your progress & completed levels across Glass, Pool, and Pond',
      'Any swimming skill (e.g., "freestyle breathing", "dolphin kick", "whip kick", "backstroke")',
      'Your attendance, Face ID registration, or swim videos',
    ],
  };
}

export function AquaCoachBot({
  student,
  onNavigate,
}: {
  student: Student;
  onNavigate: (s: Section) => void;
}) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      sender: 'bot',
      text: `Hi ${student.studentName}! 🌊 I'm Aqua Coach AI. Ask me about your levels, attendance, Face ID, or any swimming technique!`,
    },
  ]);

  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, open]);

  const sendMessage = (text: string) => {
    const clean = text.trim();
    if (!clean) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: clean,
    };
    const reply = buildBotReply(clean, student);
    const botMsg: ChatMessage = {
      id: `b-${Date.now() + 1}`,
      sender: 'bot',
      ...reply,
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput('');
  };

  return (
    <>
      {/* Floating AI Coach Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close Aqua Coach AI' : 'Open Aqua Coach AI'}
        className={cn(
          'fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full px-4 py-3 text-xs sm:text-sm font-black shadow-2xl transition cursor-pointer border-2',
          open
            ? 'bg-[#06214a] text-white border-cyan-300'
            : 'bg-gradient-to-r from-[#06214a] via-sky-700 to-cyan-600 text-white border-cyan-300 hover:scale-105'
        )}
      >
        <span className="text-lg" aria-hidden>
          🤖
        </span>
        <span>{open ? 'Close AI' : 'Aqua AI Bot'}</span>
      </button>

      {/* AI Chat Drawer */}
      {open && (
        <div
          className="fixed bottom-20 right-4 sm:right-5 z-40 flex w-[92vw] max-w-sm flex-col overflow-hidden rounded-[28px] border-2 border-cyan-300 bg-white shadow-2xl"
          style={{ height: 'min(520px, 72vh)' }}
          role="dialog"
          aria-label="Aqua Coach AI Assistant"
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-[#06214a] to-sky-800 px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-2xl bg-cyan-400/20 text-xl border border-cyan-300/40">
                🤖
              </span>
              <div>
                <h3 className="font-display text-sm font-black uppercase tracking-wide">
                  Aqua Coach AI
                </h3>
                <p className="text-[10px] font-bold text-cyan-200">
                  Swim Book Guide · {student.studentName}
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
                    text: `Hi ${student.studentName}! 🌊 Ask me anything about your swim stages, drops, attendance, or stroke drills.`,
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
                    'max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs',
                    m.sender === 'user'
                      ? 'bg-[#06214a] text-white font-bold rounded-br-sm'
                      : 'bg-white text-slate-800 border border-sky-100 rounded-bl-sm'
                  )}
                >
                  <p className={m.sender === 'bot' ? 'font-bold text-[#06214a]' : ''}>{m.text}</p>

                  {m.bullets && m.bullets.length > 0 && (
                    <ul className="mt-2 space-y-1 text-[11px] font-semibold text-slate-700">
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
                        onNavigate(m.action!.section);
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
              sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-sky-100 bg-white p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about skills, levels, attendance…"
              className="min-h-10 flex-1 rounded-xl border border-sky-200 bg-sky-50/50 px-3 text-xs font-bold text-slate-800 outline-none focus:border-cyan-400"
            />
            <button
              type="submit"
              disabled={!input.trim()}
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
