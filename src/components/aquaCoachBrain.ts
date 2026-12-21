import { GLASS_SKILLS } from '../data/glass';
import { SKILLS } from '../data/curriculum';
import { POND_SKILLS } from '../data/pondCurriculum';
import type { Student } from '../lib/api';
import { getCachedStudentAttendance } from '../lib/attendanceStorage';
import { getRegisteredFace } from '../lib/faceStorage';
import { loadGlass } from '../state/glassMachine';
import { loadPond } from '../state/pondMachine';
import { loadStudentState } from '../state/poolMachine';
import type { Section } from './JourneyHome';

export type BotActionTarget = Section | 'fees' | 'home-tab' | 'workshop' | 'games';

export interface BrainReply {
  text: string;
  bullets?: string[];
  cues?: string[];
  action?: { label: string; section: BotActionTarget };
  source: 'App Shortcut' | 'Aqua Coach Instant' | 'Sarcastic Coach' | 'Offline Coach';
  confident: boolean; // false => eligible for Live AI with sarcastic system prompt
}

interface CoachingTopic {
  id: string;
  title: string;
  keywords: string[];
  summary: string;
  steps: string[];
  mistakes: string;
  cues: string[];
  stage?: { label: string; section: BotActionTarget };
}

export const QUICK_PROMPTS = [
  '🛠️ Workshop & 3D Videos',
  '⚓ Fee Plans (Ships)',
  '🛟 Rescue Types',
  '📅 How Attendance Works',
  '🎮 How to Play Games',
  '💨 Freestyle Breathing',
  '📊 My Progress & Levels',
  '📍 Locations',
];

export const COACHING_TOPICS: CoachingTopic[] = [
  {
    id: 'workshop-3d-posters',
    title: 'Aqua Slash Workshop (3D Animation Series & Safety Posters)',
    keywords: ['workshop', 'animation', 'animations', 'episode', 'episodes', 'poster', 'posters', 'animatic', 'animatics', 'pdf', 'download'],
    summary:
      'The Workshop tab brings together our 10-episode 3D Water-Safety Animation Series and 10 printable A4 Safety Posters & Animatics.',
    steps: [
      '• 🎬 3D Animation Series (10 Videos): 5 Rescue episodes + 5 Self-Rescue episodes with voice narration, speed control (0.5× / 1× / 1.5×), Prev/Next buttons, and ⬇ Download Video (.webm).',
      '• 📄 Safety Posters & Animatics (10 Stages): Printable A4 posters with PNG / PDF downloads, custom photo replacement, and animated storyboard videos.',
      '• Open the "🛠️ Workshop" tab in the top navigation bar anytime.',
    ],
    mistakes: 'Remember: Real rescue is always Call, Reach, Throw first — never jump into deep water without training.',
    cues: ['3D Animation Series', 'Safety Posters A4 PDF', 'Download Video'],
    stage: { label: 'Open Workshop →', section: 'workshop' },
  },
  {
    id: 'fee-plans-official',
    title: 'Aqua Slash Official Fee Plans (Three Ships)',
    keywords: ['fee', 'fees', 'plan', 'plans', 'price', 'pricing', 'cost', 'package', 'packages', 'crew', 'navigator', 'captain', 'semi', 'private', 'ship', 'ships'],
    summary:
      'All coaching fees are per student with 1-Month and 2-Month packages across our Three Ships (Crew, Navigator & Captain):',
    steps: [
      '• ⚓ Crew Ship — Group (4–6 students) [Most Popular]: 8 Cls (1 Mo) ₹2,666 | 12 Cls (1 Mo) ₹3,444 | 16 Cls (2 Mo) ₹4,555 | 24 Cls (2 Mo) ₹5,888.',
      '• 🧭 Navigator Ship — Semi-Private (2 or 3 students ONLY): 3 Students → 8 Cls ₹3,999 | 12 Cls ₹5,222 | 16 Cls ₹6,777 | 24 Cls ₹8,888 · 2 Students → 8 Cls ₹4,444 | 12 Cls ₹5,555 | 16 Cls ₹7,555 | 24 Cls ₹9,444.',
      '• 👑 Captain Ship — Private 1-on-1: Regular ₹10,000–₹20,400 · Advance (30% OFF): 8 Cls ₹7,000 | 12 Cls ₹8,400 | 16 Cls ₹11,900 | 24 Cls ₹14,280.',
      '• 📅 Compensation & ⭐ Attendance Reward: 8 Classes = 1 each · 12+ Classes (12/16/24) = 2 each.',
      '• WhatsApp 6305252050 or swipe the ship cards on Home to view any single plan.',
    ],
    mistakes: 'Pool / community / facility entry charges are separate and not included in coaching fees.',
    cues: ['Crew · Navigator (2–3) · Captain', '8 Cls = 1 · 12+ = 2', '30% Off Advance'],
    stage: { label: 'View Fee Plans on Home →', section: 'fees' },
  },
  {
    id: 'aqua-slash-about',
    title: 'About Aqua Slash Swimming Academy & 108 Drops',
    keywords: ['aquaslash', 'academy', '108', 'story', 'about', 'mission', 'overview', 'swimbook', 'book', 'curriculum'],
    summary:
      'Aqua Slash is a structured swimming academy and interactive Swim Book founded by Satish Dronadula, built around the "108 Drops" mastery philosophy — 1 skill mastered = 1 Drop earned.',
    steps: [
      '• 6 Progressive Stages: 🥛 Glass (Drops 1–18) → 🏊 Pool (Drops 19–36) → 🪷 Pond (Drops 37–54, practiced in a pool) → 🏔️ Lake → 🏞️ River → 🌊 Ocean (coming soon).',
      '• 54 Active Drops (9 Levels) with animated demos, step-by-step drills, self-checks, and coach sign-off.',
      '• Built-in Aqua Games (Glass World 1–18, Pool World 19–36 & 10-Level Rescue/Self-Rescue), Face ID attendance, Swim Library & 3D Workshop.',
    ],
    mistakes: 'Never skip water-confidence fundamentals — every Drop builds safely on the previous one in a supervised pool.',
    cues: ['1 Skill = 1 Drop', 'Glass → Pool → Pond', '108 Drops Journey'],
    stage: { label: 'Open Aqua Slash Home →', section: 'home-tab' },
  },
  {
    id: 'freestyle-arm-rotation',
    title: 'Freestyle Arm Rotation & High-Elbow Catch (EVF)',
    keywords: ['freestyle', 'rotation', 'rotate', 'catch', 'pull', 'recovery', 'elbow', 'stroke', 'crawl'],
    summary:
      'In freestyle, your arm rotation pairs with a 45° hip-and-shoulder roll so you reach longer, catch more water, and protect your shoulders.',
    steps: [
      '1. Entry & Reach: Fingertips enter in front of your shoulder (never cross the centerline) and extend forward.',
      '2. High-Elbow Catch (EVF): Keep your elbow high near the surface while dropping fingertips/forearm down like reaching over a barrel.',
      '3. Power Pull: Press water straight back past your ribcage all the way to your thigh/hip.',
      '4. Relaxed Recovery: Lift the elbow first out of the water and swing the forearm smoothly forward.',
      '5. Body Rotation: Roll hips and shoulders ~45° side-to-side while keeping your head steady looking down.',
    ],
    mistakes: 'Crossing your hand past the centerline or dropping the elbow first ("slipping water") wastes power.',
    cues: ['High elbow catch', 'Thumb past thigh', 'Roll hips 45°', 'Relaxed recovery'],
    stage: { label: 'Practice in Pond Level 1 →', section: 'pond' },
  },
  {
    id: 'freestyle-breathing',
    title: 'Freestyle Breathing & Bilateral Rhythm',
    keywords: ['breathing', 'breathe', 'breath', 'exhale', 'inhale', 'bilateral', 'bubbles'],
    summary:
      'Smooth freestyle breathing comes from exhaling steadily underwater and rotating your head with your body roll — never lifting your chin.',
    steps: [
      '1. Exhale Underwater: Blow calm, steady bubbles through nose/mouth while face-down so you are ready to inhale.',
      '2. Rotate, Don’t Lift: Turn your head sideways along with your shoulder roll.',
      '3. One-Goggle Rule: Keep one goggle lens in the water and mouth just clear in the bow wave.',
      '4. Quick Inhale & Return: Take a relaxed breath and roll your face back down before the recovering arm enters.',
      '5. Bilateral Timing: Breathe every 3 strokes (left, then right) to keep your stroke balanced.',
    ],
    mistakes: 'Lifting your head forward sinks your hips and legs immediately.',
    cues: ['Blow bubbles down', 'One goggle in water', 'Rotate with shoulder', 'Breathe every 3'],
    stage: { label: 'Practice in Pool / Pond →', section: 'pool' },
  },
  {
    id: 'backstroke',
    title: 'Backstroke Arm Action, Shoulder Roll & Head Still',
    keywords: ['backstroke', 'pinky', 'thumb', 'supine', 'ceiling'],
    summary:
      'Backstroke is rhythmic rotation on your back: keep your head still looking up while shoulders roll and arms pull in a bent-arm arc.',
    steps: [
      '1. Head Still: Rest the back of your head in the water, ears submerged, eyes straight up at the ceiling/sky.',
      '2. Straight Recovery: Lift your arm straight up thumb-first, brushing past your ear.',
      '3. Pinky-First Entry: Enter cleanly at 11 o’clock and 1 o’clock pinky-finger first.',
      '4. 90° Bent-Arm Catch: Roll shoulder down, bend elbow to 90°, press water toward your feet/thigh.',
      '5. Steady Kick: Keep toes pointed and knees just below the surface.',
    ],
    mistakes: 'Wobbling your head or pulling straight-armed underwater wastes power.',
    cues: ['Thumb out, pinky in', 'Eyes to the sky', 'Roll shoulders', 'Push past hip'],
    stage: { label: 'Practice in Pond Level 1 →', section: 'pond' },
  },
  {
    id: 'breaststroke-kick',
    title: 'Breaststroke Whip Kick & Ankle Flex',
    keywords: ['breaststroke', 'whip', 'frog', 'dorsiflex', 'dorsiflexion', 'turnout'],
    summary:
      'The breaststroke whip kick gets most of its power from flexing your feet outward (dorsiflexion) and whipping inner feet together into a glide.',
    steps: [
      '1. Recovery: Bring heels gently toward your glutes without dropping knees wide or deep.',
      '2. Ankle Flex: Pull toes toward shins and rotate feet outward 45° so soles face backward.',
      '3. Whip & Sweep: Sweep feet outward and around in a fast circular snap.',
      '4. Squeeze & Glide: Snap ankles tightly together into a narrow streamline for 1–2 seconds.',
    ],
    mistakes: 'Pointing toes like freestyle lets water slip right off — flex feet outward first!',
    cues: ['Heels up', 'Flex feet out', 'Whip & squeeze', 'Hold the glide'],
    stage: { label: 'Practice in Pond Level 2 →', section: 'pond' },
  },
  {
    id: 'dolphin-kick-butterfly',
    title: 'Butterfly Dolphin Kick & Body Undulation',
    keywords: ['butterfly', 'dolphin', 'undulation', 'sternum'],
    summary:
      'Dolphin kick is a full-body wave starting from your chest and core — never just kicking from the knees.',
    steps: [
      '1. Chest Press: Press your sternum slightly downward to start the wave.',
      '2. Hip Rise: As the chest lifts, let your hips rise naturally near the surface.',
      '3. Whip Both Legs Together: Keep legs and feet glued together with pointed toes.',
      '4. Streamline Lock: Squeeze biceps behind your ears for smooth underwater rhythm.',
    ],
    mistakes: 'Bending only at the knees while keeping your chest stiff creates drag.',
    cues: ['Chest press, hip wave', 'Legs glued together', 'Whip from core'],
    stage: { label: 'Practice in Pond Level 3 →', section: 'pond' },
  },
];

const SARCASTIC_RUDE_REPLIES: string[] = [
  "Whoa, easy captain! Save that energy for 50m freestyle — bad words don't improve your glide. Ask me about a Drop, stroke, or Fee Plan!",
  "Ooh, spicy vocabulary! Too bad language like that adds drag instead of speed. Want to check your Drops or roast me nicely next time?",
  "Relax, Olympic champion! My circuits are waterproof, not swear-proof. Try asking about swimming, Rescue types, or your attendance!",
  "Nice try, sailor — if trash talk earned Drops, you'd be at Ocean Stage already. Let's get back to swimming!",
];

const SARCASTIC_INSULT_BOT_REPLIES: string[] = [
  "Bold talk from someone asking a cartoon water-drop for swimming advice! At least I don't swallow pool water while breathing forward. Ask me a real Drop?",
  "Ouch, my pixels! Good thing I stay calm in the deep end — unlike someone kicking the wall. What swimming skill do you actually need help with?",
  "Dumb? Bro, I literally memorized 54 Drops and 3 Ships while floating at 0% effort. Hit me with a real question like 'drop 38' or 'rescue types'!",
  "Calling Slashy AI dumb? Bold strategy — let's see if it helps your flip turn. Go on, test me with a real question!",
];

const SARCASTIC_OFFTOPIC_REPLIES: string[] = [
  "I'm a swimming coach AI, not Google from Mars! I know freestyle, backstroke, Fees, and 108 Drops — ask me something wet and useful!",
  "Interesting question... unfortunately my flippers don't reach outside the pool deck. Ask me about Drops 1–54, Fee Plans, or Rescue safety!",
  "Hold on, let me ask the lifeguards... yeah, they said that's not on the swim curriculum. Try 'tell about drop 38', 'rescue types', or 'fee plans'!",
  "Plot twist: I only get paid in bubbles and Drops, so I stay focused on swimming! Hit me with a stroke, Drop number, or Aqua Games question.",
  "Are we swimming or writing a mystery novel? Give me a Drop (1–54), a stroke, attendance, or Fee Plans — I'll crush that one!",
  "My goggles fogged up reading that one! Stick to swimming, Aqua Slash games, fees, or attendance and I'll give you pro-level answers.",
];

const WORD_NUMBERS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6,
  seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
};

const STOP_WORDS = new Set([
  'how', 'what', 'why', 'when', 'where', 'who', 'which', 'the', 'for', 'and', 'with',
  'can', 'you', 'explain', 'tell', 'need', 'bro', 'please', 'give', 'show', 'about',
  'this', 'that', 'is', 'are', 'was', 'work', 'works', 'working', 'all', 'good', 'bad',
  'too', 'very', 'just', 'from', 'your', 'our', 'my', 'me', 'to', 'of', 'in', 'on',
  'at', 'it', 'do', 'does', 'did', 'want', 'open', 'get', 'see', 'list', 'full',
]);

function pickRotating(list: string[], seedStr: string): string {
  let h = 0;
  for (let i = 0; i < seedStr.length; i++) {
    h = (h * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  return list[h % list.length];
}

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

function strictTokenMatches(queryWord: string, targetWord: string): boolean {
  if (queryWord === targetWord) return true;
  // Allow only tight 1-edit typo match for meaningful words (>= 5 chars)
  if (queryWord.length >= 5 && targetWord.length >= 5 && editDistance(queryWord, targetWord) <= 1) {
    return true;
  }
  return false;
}

function normalizeQuery(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^\w\s-]/g, ' ')
    .replace(/\baboout\b|\babot\b|\babt\b/g, 'about')
    .replace(/\bdrp\b|\bdrops?\s*no\b/g, 'drop')
    .replace(/\battendence\b|\battandance\b|\battndance\b/g, 'attendance')
    .replace(/\brecuse\b|\bresue\b/g, 'rescue')
    .replace(/\bgls\b/g, 'glass')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getStudentContextSummary(student: Student): string {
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

function getAllSkills(): AnySkill[] {
  return [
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
}

function formatDropReply(sk: AnySkill): BrainReply {
  return {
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
    source: 'Aqua Coach Instant',
    confident: true,
  };
}

function formatStageDropsList(allSkills: AnySkill[], stage: 'Glass' | 'Pool' | 'Pond'): BrainReply {
  const stageSkills = allSkills.filter((sk) => sk.stage === stage);
  const start = stage === 'Glass' ? 1 : stage === 'Pool' ? 19 : 37;
  const end = start + stageSkills.length - 1;
  return {
    text: `💧 ${stage} Stage — All ${stageSkills.length} Drops (Drops ${start}–${end}):`,
    bullets: stageSkills.map((sk) => `Drop ${sk.globalId}: ${sk.name} — ${sk.short}`),
    cues: [`Drops ${start}–${end}`, `${stageSkills.length} Drops Total`, '1 Skill = 1 Drop'],
    action: { label: `Open ${stage} Stage →`, section: stage.toLowerCase() as Section },
    source: 'Aqua Coach Instant',
    confident: true,
  };
}

function parseDropOrRange(norm: string): {
  stage?: 'Glass' | 'Pool' | 'Pond';
  dropId?: number;
  range?: [number, number];
} {
  const withNums = norm
    .replace(/-/g, ' ')
    .split(/\s+/)
    .map((w) => (WORD_NUMBERS[w] !== undefined ? String(WORD_NUMBERS[w]) : w))
    .join(' ');

  const stage: 'Glass' | 'Pool' | 'Pond' | undefined = /\bglass\b/.test(withNums)
    ? 'Glass'
    : /\bpond\b/.test(withNums)
    ? 'Pond'
    : /\bpool\b/.test(withNums)
    ? 'Pool'
    : undefined;

  // Range check: "1 to 18", "19 to 36", "37 to 54"
  const rangeMatch = withNums.match(/\b(\d{1,3})\s*(?:to|through|thru)\s*(\d{1,3})\b/);
  if (rangeMatch) {
    return { stage, range: [Number(rangeMatch[1]), Number(rangeMatch[2])] };
  }

  // Single drop check: allow trailing letters like "drop 54v" and 3-digit numbers like "drop 112"
  const dropMatch =
    withNums.match(/\b(?:drop|drops|skill|skills)\s*(\d{1,3})/) ||
    (stage ? withNums.match(new RegExp(`\\b${stage.toLowerCase()}\\s*(\\d{1,3})`)) : null);
  const dropId = dropMatch ? Number(dropMatch[1]) : undefined;
  return { stage, dropId };
}

export function resolveAquaCoachIntent(query: string, student: Student): BrainReply {
  const rawLower = query.trim().toLowerCase();
  const norm = normalizeQuery(query);
  const compact = norm.replace(/\s+/g, '');

  // ── 1. PERSONAL LIVE SHORTCUTS ──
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
    rawLower.includes('my progress') ||
    rawLower.includes('my level') ||
    rawLower.includes('how many level') ||
    rawLower === '📊 my progress & levels'
  ) {
    return {
      text: `Live Aqua Slash progress for ${student.studentName} (${student.studentId}):`,
      bullets: [
        `Total Completed: ${totalDrops} / 54 Drops (${totalLevels} / 9 Levels)`,
        `🥛 Glass Stage: ${glassDone} / 18 Drops (${countLevels(glass.completed)} / 3 Levels)`,
        `🏊 Pool Stage: ${poolDone} / 18 Drops (${countLevels(pool.completedSkills)} / 3 Levels)`,
        `🪷 Pond Stage: ${pondDone} / 18 Drops (${countLevels(pond.completed)} / 3 Levels)`,
      ],
      action: { label: 'Open My Profile →', section: 'profile' },
      source: 'App Shortcut',
      confident: true,
    };
  }

  if (rawLower.includes('my attendance') || rawLower === '📅 my attendance') {
    const att = getCachedStudentAttendance(student.studentId, student.studentName);
    return {
      text: `Attendance summary for ${student.studentName}:`,
      bullets: [
        `Attendance Rate: ${att.percentage}%`,
        `Present: ${att.presentClasses} classes`,
        `Absent: ${att.absentClasses} classes`,
        `Total Recorded: ${att.totalClasses} classes`,
        `Rules: 8 Classes = 1 Compensation / +1 Reward · 12+ Classes = 2 Compensation / +2 Reward`,
      ],
      action: { label: 'View Attendance in Profile →', section: 'profile' },
      source: 'App Shortcut',
      confident: true,
    };
  }

  if (rawLower === '📸 face id setup' || rawLower.includes('my face id') || (norm.includes('face') && norm.includes('id'))) {
    const face = getRegisteredFace(student.studentId);
    return {
      text: face
        ? `Your Face ID is enrolled for ${student.studentName}! ${
            face.syncedToSwimCheck
              ? 'It is synced with Aqua Slash Swim Check for live attendance.'
              : 'Open My Profile and tap "Sync to Swim Check" to upload it.'
          }`
        : 'You can enroll your Face ID directly inside Student Profile:',
      bullets: [
        'Open Student Profile → Biometric Face ID Registration',
        'Tap "📸 Snap & Register Face ID" and look straight at the camera',
        'Your profile links automatically to Swim Check attendance!',
      ],
      action: { label: 'Open Face ID in Profile →', section: 'profile' },
      source: 'App Shortcut',
      confident: true,
    };
  }

  // ── 1B. WHO ARE YOU / GREETING FOR SLASHY AI ──
  if (
    /^(hi|hello|hey|yo|hai|hii+|namaste)\b/.test(norm) ||
    /\b(who are you|your name|what is your name|about you|slashy)\b/.test(norm)
  ) {
    return {
      text: `Hey ${student.studentName}! 💧 I'm Slashy AI — your friendly water-drop swimming coach inside Aqua Slash! Ask me about Drops (1–54), our Three Ships Fee Plans, Rescue types, attendance, or test my sarcasm.`,
      cues: ['Slashy AI', 'Try: drop 38', 'Try: fee plans'],
      source: 'Aqua Coach Instant',
      confident: true,
    };
  }

  // ── 1C. META BANTER: "YOU DON'T SWIM / HOW WILL YOU MAKE SWIMMERS / ARE YOU AI" ──
  if (
    /\b(dont swim|don t swim|dont swimmer|don t swimmer|not a swimmer|not swimmer|do you swim|can you swim|make swimmer|make swimmers|u cant swim|you cant swim|how can you coach|how you gonna|how gonna|are you real|are you a robot|are you human|are you ai)\b/.test(
      norm
    )
  ) {
    return {
      text: `Haha, fair point! Even top Olympic coaches stand dry on the deck — Satish Dronadula is the real human coach in the pool with you, and I'm Slashy AI, your digital assistant!`,
      bullets: [
        '• Coach Satish watches your stroke live, fixes form, and keeps you safe in the water.',
        '• I handle the playbook 24/7: all 54 Drops, drills, mistake fixes, Rescue types, Fee Plans, and swimming world records.',
        '• Team effort — hit me with any real swimming question (like "fastest swimmer", "drop 38", or "fear of water") and test me!',
      ],
      cues: ['Coach Satish + Slashy AI', 'Try: fastest swimmer', 'Try: drop 38'],
      source: 'Aqua Coach Instant',
      confident: true,
    };
  }

  // ── 1D. FASTEST SWIMMERS & WORLD RECORDS (Verified 2026 Long-Course 50m Pool) ──
  if (
    /\b(fastest|world record|world records|quickest swimmer|speed record|fastest man|fastest woman|cameron mcevoy|mcevoy|pan zhanle|zhanle|kate douglass|marrit steenbergen|cielo|caeleb dressel|dressel|phelps|michael phelps|ledecky|katie ledecky|popovici|peaty|sjostrom|olympic|olympics)\b/.test(
      norm
    )
  ) {
    return {
      text: `⚡ Current World Aquatics 50m (long-course) freestyle world records:`,
      bullets: [
        '• Men’s 50m Freestyle (fastest sprint): 20.88 s — Cameron McEvoy (Australia), set March 20, 2026.',
        '• Men’s 100m Freestyle: 46.40 s — Pan Zhanle (China), set July 31, 2024 at the Paris Olympics.',
        '• Women’s 50m Freestyle: 23.19 s — Kate Douglass (USA), set August 15, 2026.',
        '• Women’s 100m Freestyle: 51.68 s — Marrit Steenbergen (Netherlands), set June 27, 2026.',
        '• Bonus tip: Speed comes from low drag + streamline + high-elbow catch — not wild splashing! (Michael Phelps still holds the all-time Olympic record with 23 golds.)',
      ],
      cues: ['Men 50m: 20.88 s', 'Men 100m: 46.40 s', 'Women 50m: 23.19 s'],
      action: { label: 'Practice Freestyle in Pool Stage →', section: 'pool' },
      source: 'Aqua Coach Instant',
      confident: true,
    };
  }

  // ── 2. RUDE / SLANG / TROLL SARCASTIC SHIELD (Kid-safe comebacks!) ──
  if (
    /\b(puka|lanja|modda|erripuka|dengey|dengu|bokka|lavda|madarchod|bhenchod|chutiya|bsdk|fuck|fucking|shit|bitch|asshole|bastard|cheppara)\b/.test(
      norm
    )
  ) {
    return {
      text: pickRotating(SARCASTIC_RUDE_REPLIES, norm),
      cues: ['Keep it friendly', 'Try: drop 38', 'Try: fee plans'],
      source: 'Sarcastic Coach',
      confident: true,
    };
  }

  if (
    /\b(dumb|stupid|idiot|useless|trash|worst|shut up|pagal|mental|brainless|bakwas)\b/.test(norm) ||
    /\b(u|you|ur)\s*(r|are)\s*(dumb|stupid|bad|worst|useless|slow|trash)\b/.test(norm)
  ) {
    return {
      text: pickRotating(SARCASTIC_INSULT_BOT_REPLIES, norm),
      cues: ['Try: drop 38', 'Try: rescue types', 'Try: fee plans'],
      source: 'Sarcastic Coach',
      confident: true,
    };
  }

  // ── 3. FEE OBJECTION ("TOO EXPENSIVE" / DISCOUNT) ──
  if (
    /\b(expensive|costly|pricey|overpriced|loot|high fee|too high|too much|discount|cheaper|bargain|negotiate)\b/.test(
      norm
    ) &&
    (/\b(fee|fees|price|plan|cost|class|classes|expensive|costly|discount|cheap)\b/.test(norm))
  ) {
    return {
      text: `Cheaper than buying floaties every summer and still clinging to the wall! 😄 Here are Aqua Slash's actual per-student coaching rates across the Three Ships:`,
      bullets: [
        '⚓ Crew Ship — Group (4–6) [Most Popular]: ₹2,666 (8 Cls · 1 Mo) | ₹3,444 (12 Cls) | ₹4,555 (16 Cls · 2 Mo) | ₹5,888 (24 Cls · 2 Mo).',
        '🧭 Navigator Ship — Semi-Private (2–3 ONLY): From ₹3,999 (3 students, 8 Cls) to ₹8,888 (3 students, 24 Cls) · 2 students ₹4,444–₹9,444.',
        '👑 Captain Ship — Private 1-on-1: Save 30% with Advance Payment (₹7,000–₹14,280 instead of ₹10,000–₹20,400).',
        '💡 Bonus: 8 Classes = 1 Compensation + 1 Reward · 12+ Classes = 2 Compensation + 2 Rewards!',
      ],
      cues: ['30% Off Advance on 1-on-1', 'WhatsApp: 6305252050'],
      action: { label: 'View Fee Plans on Home →', section: 'fees' },
      source: 'Aqua Coach Instant',
      confident: true,
    };
  }

  // ── 4. OWNER / FOUNDER / COACH SATISH ──
  if (
    /\b(owner|founder|ceo|boss|creator|director)\b/.test(norm) ||
    /\bwho\s+(made|built|started|runs|owns|created)\b/.test(norm) ||
    /\bsatish\b/.test(norm) ||
    /\bdronadula\b/.test(norm) ||
    /\b(good|best|bad|strict|friendly)\s+coach\b/.test(norm)
  ) {
    const askingIfGood = /\b(good|best|bad|strict|worth)\b/.test(norm);
    return {
      text: askingIfGood
        ? `Good coach? Satish Dronadula is the guy who refuses to let you kick with stiff ankles or lift your chin on freestyle — your glide will thank him later! 😄`
        : `Aqua Slash was founded by Satish Dronadula — Head Coach and creator of the 108 Drops Swim Book!`,
      bullets: [
        '• Built the structured 108 Drops curriculum (Glass → Pool → Pond → Lake → River → Ocean).',
        '• Focuses on calm water confidence first, clean technique, and real safety (Call, Reach, Throw).',
        '• Want to talk directly about batches or coaching? Message WhatsApp: 6305252050.',
      ],
      cues: ['Founder: Satish Dronadula', '108 Drops Method', 'WhatsApp: 6305252050'],
      action: { label: 'Open Aqua Slash Home →', section: 'home-tab' },
      source: 'Aqua Coach Instant',
      confident: true,
    };
  }

  // ── 5. LOCATIONS / ADDRESS / CONTACT / TIMINGS ──
  if (/\b(location|locations|address|branch|branches|where is|near me|contact|whatsapp|phone|timings|timing|schedule)\b/.test(norm)) {
    return {
      text: `📍 Aqua Slash conducts coaching across partner swimming pools & communities (pool/facility entry charges are separate from coaching fees).`,
      bullets: [
        '• Message us on WhatsApp: 6305252050 for the exact nearest pool location, available batch timings, and slots.',
        '• Available Ship Plans: ⚓ Crew Ship (Group 4–6), 🧭 Navigator Ship (Semi-Private 2–3), 👑 Captain Ship (1-on-1).',
        '• Open the Home Screen → Fee Plans to tap "Enquire on WhatsApp" directly for your preferred ship.',
      ],
      cues: ['WhatsApp: 6305252050', 'Partner Pool Locations'],
      action: { label: 'View Fee Plans & Enquire →', section: 'fees' },
      source: 'Aqua Coach Instant',
      confident: true,
    };
  }

  // ── 6. HOW ATTENDANCE WORKS (NOT Workshop!) ──
  if (/\b(attendance|attend|absent|present|compensation|reward|rewards|missed class|makeup)\b/.test(norm)) {
    return {
      text: `📅 Here is how Aqua Slash Attendance, Compensation & Rewards work:`,
      bullets: [
        '• Live Tracking: Coaches mark attendance via Aqua Slash Swim Check (synced with your Biometric Face ID in Student Profile).',
        '• Check Anytime: Ask me "My Attendance" or open Student Profile to see Present, Absent & Attendance % live.',
        '• Compensation Classes (for eligible missed classes with prior notice): 8 Classes = 1 · 12+ Classes (12 / 16 / 24) = 2.',
        '• Attendance Reward Classes (per package attendance cycle): 8 Classes = +1 · 12+ Classes (12 / 16 / 24) = +2.',
      ],
      cues: ['Face ID Swim Check', '8 Cls = 1 · 12+ = 2', 'Live % in Profile'],
      action: { label: 'Open Attendance in Profile →', section: 'profile' },
      source: 'Aqua Coach Instant',
      confident: true,
    };
  }

  // ── 7. RESCUE TYPES & SELF-RESCUE (unless explicitly asking about Workshop/Posters or "drop 112") ──
  const asksWorkshopAsset = /\b(workshop|poster|posters|pdf|animatic|animatics|download)\b/.test(norm);
  const asksDrop112 = /\b(?:drop|drops|skill|skills)\s*112\b/.test(norm);
  if (
    !asksWorkshopAsset &&
    !asksDrop112 &&
    (/\b(rescue|rescues|self rescue|lifeguard|drowning|drown|112|emergency)\b/.test(norm))
  ) {
    return {
      text: `🛟 Aqua Slash teaches 5 Safe Rescue Types + 5 Self-Rescue Skills — always dry-deck first, NEVER jump into deep water untrained!`,
      bullets: [
        '1. Call for Help (Alarm / Lifeguard / Emergency 112) — always step 1.',
        '2. Reach Rescue — crouch low on the deck and extend a rescue pole (never your bare hand standing up!).',
        '3. Throw Rescue — toss an orange lifebuoy with rope past/near the swimmer and pull slowly.',
        '4. Row / Extend Aid — trained responder approach using proper floating rescue equipment.',
        '5. Supervised Lifeguard In-Water Rescue — ONLY trained, certified lifeguards with a rescue tube.',
        '• Plus 5 Self-Rescue Skills: Stay Calm (don’t thrash), Back Float, Calm Breathing, Find Nearest Wall, Safe Ladder Exit.',
      ],
      cues: ['Call · Reach · Throw', 'Never Jump In Untrained', '5 Self-Rescue Skills'],
      action: { label: 'Open Aqua Games →', section: 'games' },
      source: 'Aqua Coach Instant',
      confident: true,
    };
  }

  // ── 8. HOW TO PLAY / AQUA GAMES CONTROLS ──
  if (
    compact === 'howtoplay' ||
    /\b(how to play|play game|aqua game|aqua games|game control|controls|button|buttons|joystick|swipe|glass world|pool world)\b/.test(
      norm
    )
  ) {
    return {
      text: `🎮 How to Play Aqua Games (Glass World 1–18, Pool World 19–36 & 10-Level Rescue Simulator):`,
      bullets: [
        '• Open the "🎮 Aqua Games" tab and pick 🥛 Glass World (Drops 1–18), 🏊 Pool World (Drops 19–36), or 🛟 Rescue Game.',
        '• ◀ / ▶ (or A / D / Arrow Keys): Walk on deck or swim left & right.',
        '• ▲ UP / ▼ DOWN (or W / S): Climb ladder, crouch low in Rescue 2 (Reach), aim in Rescue 3 (Throw), or submerge/surface.',
        '• ⚡ USE (Key E): Hold rail, check depth, grab pole/ring, dial 112, or push off wall.',
        '• ★ ACTION (Space): Kick, blow bubbles, float, arm strokes, or jump on Coach READY signal.',
        '• Tap "BUTTONS" anytime to show/hide touch controls, or "WATCH DEMO" to see how a Drop works!',
      ],
      cues: ['Glass (1–18) · Pool (19–36)', 'Rescue (10 Levels)', '◀ ▶ ▲ ▼ · USE · ACTION'],
      action: { label: 'Open Aqua Games →', section: 'games' },
      source: 'Aqua Coach Instant',
      confident: true,
    };
  }

  // ── 8B. GENERAL SWIMMING KNOWLEDGE (INSTANT — ZERO RATE LIMIT) ──
  if (/\b(how long|days to learn|months to learn|weeks to learn|learn fast|learn quickly|time to learn)\b/.test(norm) && /\b(swim|swimming|learn|basic)\b/.test(norm)) {
    return {
      text: `⏱️ How long it takes to learn swimming depends on your starting confidence and practice frequency:`,
      bullets: [
        '• Water Confidence & Floating (Glass Drops 1–18): typically 8–12 classes (about 1 month at 2–3x/week).',
        '• Basic Freestyle & Backstroke (Pool Drops 19–36): typically 16–24 classes (about 2 months).',
        '• Advanced Strokes, Breaststroke & Dolphin Kick (Pond Drops 37–54): another 2–3 months of consistent practice.',
        '• Consistency beats rushing — 3 sessions a week builds muscle memory way faster than once a week!',
      ],
      cues: ['1 Mo: Confidence', '2 Mo: Basic Strokes', '3x/week Best'],
      action: { label: 'View Fee Plans on Home →', section: 'fees' },
      source: 'Aqua Coach Instant',
      confident: true,
    };
  }

  if (/\b(best age|what age|which age|age to start|kids age|adult learn|too old)\b/.test(norm)) {
    return {
      text: `👶→🧓 You can learn to swim at almost any age — you're never too old!`,
      bullets: [
        '• Ages 3–5: Water comfort, gentle bubbles, safe entry/exit, and fun floats.',
        '• Ages 6–12: Ideal window to build clean freestyle, backstroke, and breaststroke technique fast.',
        '• Teens & Adults: Adults often learn faster because they understand body alignment and breathing cues!',
      ],
      cues: ['Never Too Old', 'Confidence First'],
      source: 'Aqua Coach Instant',
      confident: true,
    };
  }

  if (/\b(calorie|calories|weight loss|lose weight|fat loss|benefit|benefits|healthy|fitness|muscle|height)\b/.test(norm)) {
    return {
      text: `🔥 Swimming is one of the best full-body, low-impact workouts on the planet:`,
      bullets: [
        '• Works arms, core, back, glutes, and legs all at once while staying gentle on your joints.',
        '• Burns roughly 400–600+ calories per hour depending on intensity, stroke, and body weight.',
        '• Builds lung capacity, cardiovascular stamina, posture, flexibility, and deep-sleep quality.',
      ],
      cues: ['Full-Body Workout', 'Joint-Friendly', '400–600+ kcal/hr'],
      source: 'Aqua Coach Instant',
      confident: true,
    };
  }

  if (/\b(fear|afraid|scared|phobia|panic|anxiety|deep water|nervous)\b/.test(norm)) {
    return {
      text: `💙 Fear of water is super common — and completely fixable step-by-step in shallow water!`,
      bullets: [
        '1. Never force deep water or jump in early — start holding the rail on the pool steps (Glass Drops 1–4).',
        '2. Practice calm bubbles with just your lips at the surface (Drop 7) so you trust exhaling in water.',
        '3. Learn that water lifts you up by practicing an assisted back float with a coach (Drop 11).',
        '4. Move deeper only after standing recovery feels automatic and calm.',
      ],
      cues: ['Shallow First', 'Calm Bubbles', 'Never Force It'],
      action: { label: 'Start Glass Stage →', section: 'glass' },
      source: 'Aqua Coach Instant',
      confident: true,
    };
  }

  if (/\b(goggles|goggle|swim cap|cap|kickboard|pull buoy|fins|flippers|gear|equipment|swimwear|suit|shorts|earplug|nose clip)\b/.test(norm)) {
    return {
      text: `🥽 Essential swimming gear checklist for Aqua Slash classes:`,
      bullets: [
        '• Well-fitting goggles (prevents stinging eyes & lets you see lines underwater).',
        '• Silicone swim cap (keeps hair dry-ish, reduces drag, and keeps the pool clean).',
        '• Snug nylon/lycra swimwear (avoid loose cotton shorts or T-shirts — they create heavy drag!).',
        '• Optional training gear (provided or advised by coach): kickboard, pull buoy, fins.',
      ],
      cues: ['Goggles + Cap', 'No Loose Cotton', 'Comfort Fit'],
      source: 'Aqua Coach Instant',
      confident: true,
    };
  }

  if (/\b(chlorine|red eyes|hair|skin|tan|sunburn|ear water|water in ear|swallow water|nose burn)\b/.test(norm)) {
    return {
      text: `🚿 Quick pool-care tips for chlorine, eyes, ears, nose & skin:`,
      bullets: [
        '• Before swimming: rinse with clean shower water so hair/skin absorb less chlorine.',
        '• Nose burning: gently hum/exhale bubbles through your nose whenever your face goes underwater.',
        '• After swimming: shower with mild soap/shampoo right away and apply moisturizer.',
        '• Water in ears: tilt your head to the side and hop gently — never poke sharp objects inside!',
      ],
      cues: ['Shower Before & After', 'Hum Out Your Nose', 'Wear Goggles'],
      source: 'Aqua Coach Instant',
      confident: true,
    };
  }

  if (/\b(cramp|cramps|calf cramp|leg cramp|side stitch|stitch)\b/.test(norm)) {
    return {
      text: `⚠️ What to do if you get a cramp while swimming:`,
      bullets: [
        '1. Stay calm and roll onto your back float immediately (never panic or thrash).',
        '2. Raise one hand to signal the coach/lifeguard.',
        '3. Slowly swim or drift to the nearest wall/shallow edge and climb out safely.',
        '4. Gently stretch and massage the muscle on the deck, sip water, and rest.',
        '• Prevention: stay hydrated and warm up your ankles/calves before entering.',
      ],
      cues: ['Stay Calm & Float', 'Signal Coach', 'Stretch on Deck'],
      source: 'Aqua Coach Instant',
      confident: true,
    };
  }

  if (/\b(tread|treading|stay afloat|floating|deep end float|eggbeater)\b/.test(norm)) {
    return {
      text: `🛟 How to tread water calmly without wasting energy:`,
      bullets: [
        '• Keep your body upright with head relaxed above the surface and steady breathing.',
        '• Scull hands side-to-side in smooth flat figure-8 sweeps just under chest level (never slap downward hard).',
        '• Use gentle cycling/flutter or whip-style kicks from the knees/hips to stay buoyant.',
        '• If tired, switch straight into a relaxed Back Float to save energy!',
      ],
      cues: ['Calm Sculling', 'Smooth Steady Kick', 'Back Float to Rest'],
      source: 'Aqua Coach Instant',
      confident: true,
    };
  }

  if (/\b(4 strokes|four strokes|types of strokes|all strokes|which stroke|best stroke|stroke types|olympic pool|pool length|pool size|flip turn|tumble turn)\b/.test(norm)) {
    return {
      text: `🏊 The 4 competitive swimming strokes & standard pool sizes:`,
      bullets: [
        '1. Freestyle (Front Crawl): Fastest & most efficient everyday stroke.',
        '2. Backstroke: Face-up stroke with alternating straight-arm recovery & flutter kick.',
        '3. Breaststroke: Relaxed glide stroke using whip kick & heart-shaped arm pull.',
        '4. Butterfly: Powerful wave stroke with simultaneous arm pull & dolphin kick.',
        '• Standard Pools: 50 m = Olympic (Long Course) · 25 m = Short Course. (Flip turns connect laps in freestyle & backstroke.)',
      ],
      cues: ['4 Olympic Strokes', '50 m Olympic Pool', '25 m Short Course'],
      action: { label: 'Open Pool Stage →', section: 'pool' },
      source: 'Aqua Coach Instant',
      confident: true,
    };
  }

  // ── 9. SMART DROP & RANGE PARSER ──
  const allSkills = getAllSkills();
  const { stage: reqStage, dropId: reqDropId, range: reqRange } = parseDropOrRange(norm);

  if (reqRange) {
    const [a, b] = reqRange;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    if (lo === 1 && hi === 18) return formatStageDropsList(allSkills, 'Glass');
    if (lo === 19 && hi === 36) return formatStageDropsList(allSkills, 'Pool');
    if (lo === 37 && hi === 54) return formatStageDropsList(allSkills, 'Pond');
    const slice = allSkills.filter((sk) => sk.globalId >= lo && sk.globalId <= hi);
    if (slice.length > 0) {
      return {
        text: `💧 Drops ${lo}–${hi} (${slice.length} Drops found):`,
        bullets: slice.map((sk) => `Drop ${sk.globalId} (${sk.stage}): ${sk.name} — ${sk.short}`),
        cues: [`Drops ${lo}–${hi}`, '1 Skill = 1 Drop'],
        action: { label: `Open ${slice[0].stage} Stage →`, section: slice[0].section },
        source: 'Aqua Coach Instant',
        confident: true,
      };
    }
  }

  if (reqDropId !== undefined) {
    if (reqDropId >= 1 && reqDropId <= 54) {
      const exact = reqStage
        ? allSkills.find((sk) => sk.stage === reqStage && (sk.id === reqDropId || sk.globalId === reqDropId))
        : allSkills.find((sk) => sk.globalId === reqDropId);
      if (exact) return formatDropReply(exact);
    } else if (reqDropId >= 55 && reqDropId <= 108) {
      const stageGuess = reqDropId <= 72 ? 'Lake' : reqDropId <= 90 ? 'River' : 'Ocean';
      return {
        text: `🌊 Drop ${reqDropId} belongs to the future ${stageGuess} Stage — part of the 108 Drops journey, coming soon!`,
        bullets: [
          '• Right now Drops 1–54 are live: 🥛 Glass (1–18), 🏊 Pool (19–36), and 🪷 Pond (37–54).',
          '• Master those first — open-water stages aren’t unlocked until you conquer the pool!',
        ],
        cues: ['Drops 1–54 Live', '108 Drops Total'],
        action: { label: 'Open Pond Stage (Drops 37–54) →', section: 'pond' },
        source: 'Aqua Coach Instant',
        confident: true,
      };
    } else {
      return {
        text: `Whoa there, Olympic inventor! Aqua Slash has 108 Drops (Drops 1–54 are live right now). Drop ${reqDropId} only exists if you're swimming to Mars! 🚀`,
        bullets: [
          '• 🥛 Glass Stage: Drops 1–18 (Water Confidence)',
          '• 🏊 Pool Stage: Drops 19–36 (Stroke Foundation)',
          '• 🪷 Pond Stage: Drops 37–54 (Advanced Strokes & New Strokes)',
        ],
        cues: ['Try: drop 7', 'Try: drop 38', 'Try: drop 54'],
        action: { label: 'Open Swim Book →', section: 'home' },
        source: 'Sarcastic Coach',
        confident: true,
      };
    }
  }

  // Stage-level full list: "tell about glass drop", "tell glass all drops", "tell about pool drops", "pond drops"
  if (reqStage && (/\b(drop|drops|skill|skills|list|all)\b/.test(norm) || norm === reqStage.toLowerCase())) {
    return formatStageDropsList(allSkills, reqStage);
  }

  // ── 10. STRICT WEIGHTED TOPIC MATCHER ──
  const words = norm
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));

  let bestTopic: { topic: CoachingTopic; score: number } | null = null;
  for (const topic of COACHING_TOPICS) {
    let score = 0;
    const titleWords = topic.title
      .toLowerCase()
      .split(/\W+/)
      .filter((tw) => tw.length >= 4 && !STOP_WORDS.has(tw));
    for (const w of words) {
      if (topic.keywords.some((kw) => strictTokenMatches(w, kw))) score += 4;
      if (titleWords.some((tw) => strictTokenMatches(w, tw))) score += 2;
    }
    if (score >= 4 && (!bestTopic || score > bestTopic.score)) {
      bestTopic = { topic, score };
    }
  }

  const GENERIC_SKILL_WORDS = new Set([
    'pool', 'water', 'swim', 'swimming', 'safe', 'basic', 'full', 'body',
    'control', 'front', 'back', 'face', 'edge', 'line', 'side', 'move',
    'step', 'steps', 'level', 'part', 'with', 'time', 'short', 'long',
    'advanced', 'comfort', 'supported', 'continuous', 'assisted',
  ]);

  let bestSkill: { skill: AnySkill; score: number } | null = null;
  for (const sk of allSkills) {
    const nameWords = sk.name
      .toLowerCase()
      .split(/\W+/)
      .filter((x) => x.length >= 4 && !STOP_WORDS.has(x) && !GENERIC_SKILL_WORDS.has(x));
    let score = 0;
    for (const w of words) {
      if (nameWords.some((nw) => strictTokenMatches(w, nw))) score += 3;
    }
    if (score >= 3 && (!bestSkill || score > bestSkill.score)) {
      bestSkill = { skill: sk, score };
    }
  }

  if (bestTopic && (!bestSkill || bestTopic.score >= bestSkill.score)) {
    const t = bestTopic.topic;
    return {
      text: `🏊 ${t.title} — ${t.summary}`,
      bullets: [...t.steps, `⚠️ Note: ${t.mistakes}`],
      cues: t.cues,
      action: t.stage,
      source: 'Aqua Coach Instant',
      confident: true,
    };
  }

  if (bestSkill) {
    return formatDropReply(bestSkill.skill);
  }

  // ── 11. OUT-OF-BOX SARCASTIC FALLBACK (also lets Live AI answer wittily if online!) ──
  return {
    text: pickRotating(SARCASTIC_OFFTOPIC_REPLIES, norm),
    cues: ['Try: drop 38', 'Try: fee plans', 'Try: rescue types'],
    source: 'Offline Coach',
    confident: false,
  };
}
