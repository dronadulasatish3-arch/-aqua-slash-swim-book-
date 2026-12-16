import { useEffect, useRef, useState } from 'react';
import { GLASS_SKILLS } from '../data/glass';
import { SKILLS } from '../data/curriculum';
import { POND_SKILLS } from '../data/pondCurriculum';
import type { Student } from '../lib/api';
import { api } from '../lib/api';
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

interface CoachingTopic {
  id: string;
  title: string;
  keywords: string[];
  summary: string;
  steps: string[];
  mistakes: string;
  cues: string[];
  stage?: { label: string; section: Section };
}

const QUICK_PROMPTS = [
  '🛠️ Workshop & 3D Videos',
  '💰 Fee Plans (1 & 2 Months)',
  '🌊 About Aqua Slash',
  '📊 My Progress & Levels',
  '🏊 Freestyle Arm Rotation',
  '💨 Freestyle Breathing',
  '📅 My Attendance',
  '📸 Face ID Setup',
];

const COACHING_TOPICS: CoachingTopic[] = [
  {
    id: 'workshop-3d-posters',
    title: 'Aqua Slash Workshop (3D Animation Series & Safety Posters)',
    keywords: ['workshop', '3d', 'animation', 'animations', 'episode', 'episodes', 'poster', 'posters', 'animatic', 'animatics', 'rescue', 'self-rescue', 'pdf', 'download', 'video'],
    summary:
      'The Workshop tab brings together our 10-episode 3D Water-Safety Animation Series and 10 printable A4 Safety Posters & Animatics.',
    steps: [
      '• 🎬 3D Animation Series (10 Videos): 5 Rescue episodes (Call for Help, Reach, Throw, Row/Extend, Supervised Rescue) + 5 Self-Rescue episodes with voice narration, speed control (0.5× / 1× / 1.5×), Prev/Next Video buttons, and ⬇ Download Video (.webm).',
      '• 📄 Safety Posters & Animatics (10 Stages): Printable A4 posters with ⬇ Download PNG (A4), ⬇ Download PDF (A4), ⬇ Download All Posters (PDF), custom photo replacement, and animated storyboard videos.',
      '• Tap "🛠️ Workshop" in the top navigation bar (or swipe to the Workshop tab) to open it anytime.',
    ],
    mistakes: 'Remember: Rescue is always Call, Reach, Throw first — never jump into deep water without training and approved equipment.',
    cues: ['3D Animation Series', 'Safety Posters A4 PDF', 'Rescue & Self-Rescue', 'Download Video'],
  },
  {
    id: 'fee-plans-official',
    title: 'Aqua Slash Official Fee Plans (1-Month & 2-Month Packages)',
    keywords: ['fee', 'fees', 'plan', 'plans', 'price', 'pricing', 'cost', 'package', 'packages', 'month', 'months', 'group', 'semi', 'private', 'discount', 'advance'],
    summary:
      'Official Aqua Slash coaching fees are per student with 1-Month and 2-Month packages across Plan A (Group), Plan B (Semi-Private), and Plan C (Private One-on-One).',
    steps: [
      '• Plan A – Group (4–6 students): 8 Cls (1 Mo) ₹2,666 | 16 Cls (2 Mo) ₹4,555 | 12 Cls (1 Mo) ₹3,444 | 24 Cls (2 Mo) ₹5,888.',
      '• Plan B – Semi-Private (Max 3/slot): 8 Cls (1 Mo) ₹3,999–₹5,333 | 16 Cls (2 Mo) ₹6,777–₹9,999 | 12 Cls (1 Mo) ₹5,222–₹6,888 | 24 Cls (2 Mo) ₹8,888–₹11,666.',
      '• Plan C – Private 1-on-1: Regular ₹10,000–₹20,400 · Advance Payment (30% OFF): 8 Cls ₹7,000 | 16 Cls ₹11,900 | 12 Cls ₹8,400 | 24 Cls ₹14,280.',
      '• Tap "👁️ Open to See" in the Fee Plans section on the Home Screen for full tables and WhatsApp enquiry.',
    ],
    mistakes: 'Pool / community / facility charges are separate and not included in Aqua Slash coaching fees.',
    cues: ['1 & 2 Month Packages', 'Plan A / B / C', '30% Advance Discount'],
  },
  {
    id: 'aqua-slash-about',
    title: 'About Aqua Slash Swimming Academy & 108 Drops',
    keywords: ['aqua', 'slash', 'aquaslash', 'academy', 'satish', 'dronadula', '108', 'story', 'about', 'founder', 'mission', 'book'],
    summary:
      'Aqua Slash is a structured swimming academy and interactive Swim Book founded by Satish Dronadula, built around the "108 Drops" mastery philosophy — one meaningful skill = one Drop earned.',
    steps: [
      '• 6 Progressive Stages: 🥛 Glass (Water Confidence) → 🏊 Pool (Stroke Foundation) → 🪷 Pond (Advanced Strokes & New Strokes, practiced in a pool) → 🏔️ Lake → 🏞️ River → 🌊 Ocean.',
      '• Active Interactive Stages (54 Drops · 9 Levels): Glass (18 Drops), Pool (18 Drops), and Pond (18 Drops), each with animated demos, step-by-step drills, self-checks, and coach sign-off.',
      '• Smart Features: Biometric Face ID registration synced with Aqua Slash Swim Check, live attendance tracking, private coach drill videos, and the public Swim Library.',
    ],
    mistakes: 'Never skip water-confidence fundamentals—every Drop builds safely on the previous one inside a supervised swimming pool.',
    cues: ['1 Skill = 1 Drop', 'Glass → Pool → Pond', '108 Drops Journey'],
    stage: { label: 'Explore Journey Home →', section: 'home' },
  },
  {
    id: 'freestyle-arm-rotation',
    title: 'Freestyle Arm Rotation & High-Elbow Catch (EVF)',
    keywords: ['freestyle', 'arm', 'rotation', 'rotate', 'catch', 'pull', 'recovery', 'elbow', 'stroke', 'front', 'crawl'],
    summary:
      'In freestyle, your arm rotation works together with your 45° hip-and-shoulder roll so you reach further, pull more water, and protect your shoulders.',
    steps: [
      '1. Entry & Reach: Fingertips enter cleanly in front of your shoulder (never cross the centerline) and extend forward.',
      '2. High-Elbow Catch (EVF): Keep your elbow high near the surface while dropping your fingertips and forearm down like reaching over a barrel.',
      '3. Power Pull: Press water straight back past your ribcage all the way to your thigh/hip.',
      '4. Relaxed Recovery: Lift the elbow first out of the water, keeping the forearm and hand relaxed as they swing forward.',
      '5. Body Rotation: Roll hips and shoulders ~45° side-to-side with each stroke while keeping your head steady looking down.',
    ],
    mistakes: 'Avoid crossing your hand over your head centerline or dropping your elbow first during the pull ("slipping water").',
    cues: ['High elbow catch', 'Thumb past thigh', 'Reach long, roll hips', 'Relaxed recovery'],
    stage: { label: 'Practice in Pond Level 1 →', section: 'pond' },
  },
  {
    id: 'freestyle-breathing',
    title: 'Freestyle Breathing & Bilateral Rhythm',
    keywords: ['freestyle', 'breath', 'breathe', 'breathing', 'exhale', 'inhale', 'air', 'bilateral', 'bubbles'],
    summary:
      'Smooth freestyle breathing comes from exhaling steadily underwater and rotating your head with your body roll instead of lifting your chin.',
    steps: [
      '1. Exhale Underwater: Blow steady bubbles through nose/mouth while your face is in the water so your lungs are ready to inhale.',
      '2. Rotate, Don’t Lift: Turn your head smoothly to the side along with your shoulder rotation.',
      '3. One-Goggle Rule: Keep one goggle lens in the water and your mouth just clear of the surface bow wave.',
      '4. Quick Inhale & Return: Take a relaxed breath and roll your face back down before your recovering arm enters.',
      '5. Bilateral Timing: Breathe every 3 strokes (left, then right) to keep your stroke balanced and straight.',
    ],
    mistakes: 'Lifting your head forward causes your hips and legs to sink immediately.',
    cues: ['Blow bubbles down', 'One goggle in water', 'Rotate with shoulder', 'Breathe every 3'],
    stage: { label: 'Practice in Pool / Pond →', section: 'pool' },
  },
  {
    id: 'backstroke',
    title: 'Backstroke Arm Action, Shoulder Roll & Head Still',
    keywords: ['backstroke', 'back', 'pinky', 'thumb', 'shoulder', 'roll', 'ceiling', 'supine'],
    summary:
      'Backstroke is rhythmic rotation on your back: keep your head completely still looking up while shoulders roll and arms pull in an S/bent-arm arc.',
    steps: [
      '1. Head Still: Rest the back of your head in the water with ears submerged and eyes looking straight up at the ceiling/sky.',
      '2. Straight Recovery: Lift your arm straight out of the water thumb-first, brushing past your ear.',
      '3. Pinky-First Entry: Enter at 11 o’clock and 1 o’clock with your pinky finger slicing in first.',
      '4. 90° Bent-Arm Catch: Roll your shoulder down, bend the elbow to 90°, and press water toward your feet/thigh.',
      '5. Steady 6-Beat Kick: Keep toes pointed and knees underwater without breaking the surface.',
    ],
    mistakes: 'Tilting your head side-to-side or pulling with a completely straight arm underwater wastes power.',
    cues: ['Thumb out, pinky in', 'Eyes to the sky', 'Roll the shoulders', 'Push past the hip'],
    stage: { label: 'Practice in Pond Level 1 →', section: 'pond' },
  },
  {
    id: 'breaststroke-kick',
    title: 'Breaststroke Whip Kick & Ankle Flex',
    keywords: ['breaststroke', 'whip', 'kick', 'frog', 'ankle', 'dorsiflex', 'turnout', 'heels'],
    summary:
      'The breaststroke whip kick gets 80% of its power from flexing your feet outward (dorsiflexion) and whipping your inner feet together into a glide.',
    steps: [
      '1. Recovery: Bend knees gently to bring heels up toward your glutes without dropping knees wide or deep.',
      '2. Ankle Flex (Turnout): Flex your ankles so toes point outward 45° ("duck feet"), catching water with the inside blade of each foot.',
      '3. Whip & Sweep: Sweep your feet outward and around in a fast circular snap.',
      '4. Squeeze & Glide: Snap ankles and inner thighs tightly together into a straight streamline for 2–3 seconds.',
    ],
    mistakes: 'Pointing toes like freestyle ("ballet feet") lets water slip right off—always flex your toes out before snapping!',
    cues: ['Heels up', 'Flex feet out', 'Whip and squeeze', 'Hold the glide'],
    stage: { label: 'Practice in Pond Level 2 →', section: 'pond' },
  },
  {
    id: 'dolphin-kick-butterfly',
    title: 'Butterfly Dolphin Kick & Body Undulation',
    keywords: ['butterfly', 'dolphin', 'undulation', 'wave', 'chest', 'press', 'fly'],
    summary:
      'Dolphin kick is a whole-body wave starting from your chest and core—never just kicking from the knees.',
    steps: [
      '1. Chest Press: Press your sternum slightly downward into the water to start the wave.',
      '2. Hip Rise: As the chest lifts, let your hips rise naturally toward the surface.',
      '3. Whip Both Legs Together: Keep legs and feet glued together with pointed toes, whipping downward from the hips.',
      '4. Streamline Lock: Squeeze biceps behind your ears and maintain a smooth rhythm (2 kicks per cycle).',
    ],
    mistakes: 'Bending only at the knees while keeping the chest rigid creates drag instead of forward propulsion.',
    cues: ['Chest press, hip wave', 'Legs glued together', 'Whip from the core'],
    stage: { label: 'Practice in Pond Level 3 →', section: 'pond' },
  },
  {
    title: 'Aqua Games & Controls Guide (6 Water Worlds + Rescue)',
    keywords: ['game', 'games', 'aqua', 'button', 'buttons', 'control', 'controls', 'use', 'action', 'rescue', '112', 'keypad', 'lake', 'river', 'ocean', 'rip', 'current', 'field', 'world', 'worlds', 'explore'],
    summary:
      'Aqua Games lets you explore 6 interactive Water Worlds (01 Glass, 02 Pool, 03 Pond, 04 Lake, 05 River, 06 Ocean) + the 10-Level Rescue & Self-Rescue Simulator.',
    steps: [
      '• Move Left / Right: Tap ◀ / ▶ buttons (or press A / D / Arrow keys on keyboard).',
      '• ⚡ USE (Key E): Inspect glowing hotspots, ring the alarm, pick up the rescue pole, or dial 112 (tap keypad numbers or type 1-1-2).',
      '• ★ ACTION (Space): Blow bubbles/float in Glass, swim & glide in Pool, scan murky Pond water, toggle Lake wind, drop River drift leaf, or toggle Ocean rip-current view.',
      '• ▲ UP / ▼ DOWN (Self-Rescue): Move up/down in water; 🎮 BUTTONS toggles on-screen controls anytime.',
    ],
    mistakes: 'Never jump into unfamiliar Pond, Lake, River, or Ocean water — reward safe observation, calling help, and dry-deck Reach or Throw.',
    cues: ['Explore → Experience → Challenge', '◀ ▶ Move · ⚡ USE · ★ ACTION', 'Reach or Throw, Never Go In'],
    stage: { label: 'Practice in Glass Stage →', section: 'glass' },
  },
];

function countLevels(ids: number[]): number {
  return [1, 2, 3].filter((lv) => ids.filter((id) => id > (lv - 1) * 6 && id <= lv * 6).length === 6).length;
}

function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 2) return 99;
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[j], dp[j - 1]);
      prev = tmp;
    }
  }
  return dp[b.length];
}

function tokenMatches(queryWord: string, targetWord: string): boolean {
  if (queryWord === targetWord) return true;
  if (targetWord.includes(queryWord) || queryWord.includes(targetWord)) return true;
  if (queryWord.length >= 4 && targetWord.length >= 4) {
    const maxDist = queryWord.length >= 6 ? 2 : 1;
    if (editDistance(queryWord, targetWord) <= maxDist) return true;
  }
  return false;
}

function getStudentContextSummary(student: Student): string {
  const glass = loadGlass(student.studentId);
  const pool = loadStudentState(student.studentId);
  const pond = loadPond(student.studentId);
  const att = getCachedStudentAttendance(student.studentId, student.studentName);
  const face = getRegisteredFace(student.studentId);

  return [
    `Student Name: ${student.studentName} (ID: ${student.studentId}, Assigned Level: ${student.currentLevel || 'Pool 1'})`,
    `Glass Stage: ${glass.completed.length}/18 Drops (${countLevels(glass.completed)}/3 Levels)`,
    `Pool Stage: ${pool.completedSkills.length}/18 Drops (${countLevels(pool.completedSkills)}/3 Levels)`,
    `Pond Stage: ${pond.completed.length}/18 Drops (${countLevels(pond.completed)}/3 Levels)`,
    `Attendance: ${att.presentClasses}/${att.totalClasses} classes (${att.percentage}%)`,
    `Face ID: ${face ? (face.syncedToSwimCheck ? 'Enrolled & Synced to Swim Check' : 'Enrolled locally') : 'Not enrolled yet'}`,
  ].join('\n');
}

function checkPersonalShortcut(query: string, student: Student): Omit<ChatMessage, 'id' | 'sender'> | null {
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

  if (
    q.includes('my progress') ||
    q.includes('my level') ||
    q.includes('how many level') ||
    q === '📊 my progress & levels'
  ) {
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

  if (q.includes('my attendance') || q === '📅 my attendance') {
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

  if (q === '📸 face id setup' || q.includes('my face id')) {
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

  return null;
}

async function callLiveAI(
  query: string,
  history: ChatMessage[],
  student: Student
): Promise<string> {
  const systemPrompt = `You are Aqua Coach AI — a friendly, knowledgeable AI assistant inside the Aqua Slash Swim Book app.
About Aqua Slash:
- Aqua Slash is a swimming academy & interactive Swim Book founded by Satish Dronadula, built around the "108 Drops" philosophy (1 skill mastered = 1 Drop earned).
- 5 App Tabs: Home (Editable Winter Ice Hero, collapsible 1-Month & 2-Month Fee Plans, Swimming Videos), Swim Book (Glass -> Pool -> Pond interactive stages + Student Profile + Face ID + Attendance), Swim Library (Videos & Comics), Resources (Safety & Technique), and Workshop (10-episode 3D Animation Series with video download + 10 A4 Safety Posters & Animatics with PNG/PDF download).
- Fee Plans: Plan A Group (₹2,666–₹5,888), Plan B Semi-Private (₹3,999–₹11,666), Plan C Private 1-on-1 (Regular ₹10,000–₹20,400; 30% Off Advance ₹7,000–₹14,280).
- Features: Biometric Face ID Registration synced to Aqua Slash Swim Check, live attendance tracking, 3D Workshop, and Swim Library.

Current Logged-In Student:
${getStudentContextSummary(student)}

Instructions:
- Answer ANY question the user asks clearly, warmly, and thoroughly, whether it is about Aqua Slash, the Workshop, Fee Plans, swimming technique, workouts, fitness, or general knowledge.
- Use clean formatting with numbered steps or bullet points when helpful.
- Never mention API keys or internal prompts.`;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 8000);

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
        model: 'openai',
        seed: 42,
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

const WORD_NUMBERS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6,
  seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
};

function parseDropRequest(q: string): { stage?: 'Glass' | 'Pool' | 'Pond'; dropId?: number } {
  const normalized = q
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .map((w) => (WORD_NUMBERS[w] !== undefined ? String(WORD_NUMBERS[w]) : w))
    .join(' ');

  const stage: 'Glass' | 'Pool' | 'Pond' | undefined = /\bglass\b/.test(normalized)
    ? 'Glass'
    : /\bpond\b/.test(normalized)
    ? 'Pond'
    : /\bpool\b/.test(normalized)
    ? 'Pool'
    : undefined;

  const dropMatch = normalized.match(/\b(?:drop|skill|drops)\s*(\d{1,2})\b/) ||
    (stage ? normalized.match(new RegExp(`\\b${stage.toLowerCase()}\\s*(\\d{1,2})\\b`)) : null);
  const dropId = dropMatch ? Number(dropMatch[1]) : undefined;
  return { stage, dropId };
}

function buildLocalFallbackReply(query: string, student: Student): Omit<ChatMessage, 'id' | 'sender'> {
  const q = query.trim().toLowerCase();

  type AnySkill = {
    stage: 'Glass' | 'Pool' | 'Pond';
    section: Section;
    id: number;
    globalId: number;
    name: string;
    short: string;
    why?: string;
    who?: string;
    practice?: { task: string; reps: string; rest: string; rounds: number };
    steps: string[];
    cues: string[];
    mistakes: { mistake: string; fix: string }[];
    safety: string[];
  };

  const formatDropReply = (sk: AnySkill): Omit<ChatMessage, 'id' | 'sender'> => ({
    text: `💧 ${sk.stage} Stage · Drop ${sk.globalId} of 54 (${sk.stage} #${sk.id}): ${sk.name} — ${sk.short}`,
    bullets: [
      ...(sk.why ? [`🎯 What it's for: ${sk.why}`] : []),
      ...(sk.who ? [`🙋 Who it's for: ${sk.who}`] : []),
      ...sk.steps.map((st, idx) => `Step ${idx + 1}: ${st}`),
      ...(sk.practice
        ? [`🏋️ Practice Drill: ${sk.practice.task} (${sk.practice.reps}, ${sk.practice.rounds} rounds, rest ${sk.practice.rest})`]
        : []),
      ...(sk.mistakes[0] ? [`⚠️ Mistake & Fix: ${sk.mistakes[0].mistake} → ${sk.mistakes[0].fix}`] : []),
      ...(sk.safety[0] ? [`🛟 Safety: ${sk.safety[0]}`] : []),
    ],
    cues: sk.cues,
    action: { label: `Open Drop ${sk.globalId} in ${sk.stage} Stage →`, section: sk.section },
  });

  const allSkills: AnySkill[] = [
    ...GLASS_SKILLS.map((s) => ({
      stage: 'Glass' as const,
      section: 'glass' as Section,
      id: s.id,
      globalId: s.id,
      name: s.name,
      short: s.short,
      steps: s.steps || [],
      cues: s.cue ? [s.cue] : [],
      mistakes: [],
      safety: s.safety ? [s.safety] : [],
    })),
    ...SKILLS.map((s) => ({
      stage: 'Pool' as const,
      section: 'pool' as Section,
      id: s.id,
      globalId: s.id + 18,
      name: s.name,
      short: s.short,
      why: s.why,
      who: s.who,
      practice: s.practice,
      steps: s.steps || [],
      cues: s.cues || [],
      mistakes: s.mistakes || [],
      safety: s.safety || [],
    })),
    ...POND_SKILLS.map((s) => ({
      stage: 'Pond' as const,
      section: 'pond' as Section,
      id: s.id,
      globalId: s.id + 36,
      name: s.name,
      short: s.short,
      why: s.why,
      who: s.who,
      practice: s.practice,
      steps: s.steps || [],
      cues: s.cues || [],
      mistakes: s.mistakes || [],
      safety: s.safety || [],
    })),
  ];

  // Direct lookup for "drop 38", "pond drop 2", "pool drop 5", "glass drop 1", "glass drop one"
  const { stage: reqStage, dropId: reqDropId } = parseDropRequest(q);
  if (reqDropId && reqDropId >= 1 && reqDropId <= 54) {
    const exact = reqStage
      ? allSkills.find((sk) => sk.stage === reqStage && (sk.id === reqDropId || sk.globalId === reqDropId))
      : allSkills.find((sk) => sk.globalId === reqDropId);
    if (exact) {
      return formatDropReply(exact);
    }
  }

  // Stage-level overview if asking "tell about glass drops" / "glass drops" / "pool drops" / "pond drops"
  if (reqStage && /\b(drop|drops|skill|skills)\b/.test(q) && !reqDropId) {
    const stageSkills = allSkills.filter((sk) => sk.stage === reqStage);
    return {
      text: `💧 ${reqStage} Stage (${stageSkills.length} Drops) — Tap any Drop in ${reqStage} Stage to watch its animation & steps:`,
      bullets: stageSkills.slice(0, 6).map((sk) => `• Drop ${sk.globalId}: ${sk.name} — ${sk.short}`),
      cues: [`${stageSkills.length} Drops Total`, '1 Skill = 1 Drop', `${reqStage} Stage`],
      action: { label: `Open ${reqStage} Stage →`, section: reqStage.toLowerCase() as Section },
    };
  }

  const words = q
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(
      (w) =>
        w.length >= 2 &&
        !['how', 'what', 'why', 'when', 'where', 'the', 'for', 'and', 'tips', 'with', 'can', 'you', 'explain', 'tell', 'need', 'bro', 'please', 'give', 'show', 'about', 'this', 'that', 'is'].includes(w)
    );

  let bestTopic: { topic: CoachingTopic; score: number } | null = null;
  for (const topic of COACHING_TOPICS) {
    let score = 0;
    const titleWords = topic.title.toLowerCase().split(/\W+/);
    for (const w of words) {
      if (topic.keywords.some((kw) => tokenMatches(w, kw))) score += 4;
      if (titleWords.some((tw) => tw.length >= 3 && tokenMatches(w, tw))) score += 3;
    }
    if (score > 0 && (!bestTopic || score > bestTopic.score)) {
      bestTopic = { topic, score };
    }
  }

  let bestSkill: { skill: AnySkill; score: number } | null = null;
  for (const sk of allSkills) {
    const nameWords = sk.name.toLowerCase().split(/\W+/).filter((x) => x.length >= 3);
    const bodyWords = `${sk.short} ${sk.steps.join(' ')} ${sk.cues.join(' ')}`
      .toLowerCase()
      .split(/\W+/)
      .filter((x) => x.length >= 3);

    let score = 0;
    for (const w of words) {
      if (nameWords.some((nw) => tokenMatches(w, nw))) score += 3;
      else if (bodyWords.some((bw) => tokenMatches(w, bw))) score += 1;
    }
    if (score > 0 && (!bestSkill || score > bestSkill.score)) {
      bestSkill = { skill: sk, score };
    }
  }

  if (bestTopic && (!bestSkill || bestTopic.score >= bestSkill.score || bestTopic.score >= 6)) {
    const t = bestTopic.topic;
    return {
      text: `🏊 ${t.title} — ${t.summary}`,
      bullets: [...t.steps, `⚠️ Common Mistake: ${t.mistakes}`],
      cues: t.cues,
      action: t.stage,
    };
  }

  if (bestSkill) {
    return formatDropReply(bestSkill.skill);
  }

  return {
    text: `Hi ${student.studentName}! I'm Aqua Coach AI. Ask me about Aqua Slash, any swimming stroke, your progress, or attendance!`,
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
  const [thinking, setThinking] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      sender: 'bot',
      text: `Hi ${student.studentName}! 🌊 I'm Aqua Coach AI. Ask me anything about Aqua Slash, swimming techniques, your levels, attendance, or any question you have!`,
    },
  ]);

  const listRef = useRef<HTMLDivElement>(null);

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

    // Instant live app data for personal shortcuts
    const shortcut = checkPersonalShortcut(clean, student);
    if (shortcut) {
      const fullAnswer = `${shortcut.text}${shortcut.bullets ? '\n' + shortcut.bullets.join('\n') : ''}`;
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now() + 1}`,
          sender: 'bot',
          ...shortcut,
        },
      ]);
      persistAiChat(clean, fullAnswer, 'App Shortcut');
      return;
    }

    // Instant reply for known Aqua Slash topics, Workshop, Fees, and Swim Book skills
    const matchedLocal = buildLocalFallbackReply(clean, student);
    if (matchedLocal.bullets && matchedLocal.bullets.length > 0) {
      const fullLocal = `${matchedLocal.text}\n${matchedLocal.bullets.join('\n')}`;
      setMessages((prev) => [
        ...prev,
        {
          id: `lc-${Date.now() + 1}`,
          sender: 'bot',
          ...matchedLocal,
        },
      ]);
      persistAiChat(clean, fullLocal, 'Aqua Coach Instant');
      return;
    }

    // Full live conversational AI for open-ended questions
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
      const fallback = buildLocalFallbackReply(clean, student);
      const fullFallback = `${fallback.text}${fallback.bullets ? '\n' + fallback.bullets.join('\n') : ''}`;
      setMessages((prev) => [
        ...prev,
        {
          id: `fb-${Date.now()}`,
          sender: 'bot',
          ...fallback,
        },
      ]);
      persistAiChat(clean, fullFallback, 'Offline Coach');
    } finally {
      setThinking(false);
    }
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
          style={{ height: 'min(540px, 74vh)' }}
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
                    text: `Hi ${student.studentName}! 🌊 Ask me anything about Aqua Slash, swimming, your levels, or any question!`,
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

            {thinking && (
              <div className="flex items-start">
                <div className="rounded-2xl rounded-bl-sm bg-white border border-sky-100 px-3.5 py-2 text-xs font-bold text-sky-700 animate-pulse">
                  🤖 Thinking…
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
