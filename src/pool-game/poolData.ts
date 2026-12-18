// ───────────────────────────────────────────────────────────
// Aqua Slash — POOL WORLD (18-Drop Swimming Adventure: Drops 19–36)
// Covers Pool 1 (Water Controller), Pool 2 (Movement Master), Pool 3 (Stroke Creator)
// ───────────────────────────────────────────────────────────

export type PoolChapterId = 1 | 2 | 3;

export interface PoolChapter {
  id: PoolChapterId;
  title: string;
  subtitle: string;
  emoji: string;
  badgeName: string;
  storyIntro: string;
}

export interface PoolDropMeta {
  id: number; // 19..36
  chapter: PoolChapterId;
  name: string;
  icon: string;
  blurb: string;
  coachStory: string;
}

export const POOL_CHAPTERS: PoolChapter[] = [
  {
    id: 1,
    title: 'POOL 1 — WATER CONTROLLER',
    subtitle: 'Drops 19–24 · Entry, Bubbles, Floats & Glides',
    emoji: '🏊',
    badgeName: 'Water Controller Badge',
    storyIntro:
      'Welcome to the Olympic Pool! Coach Maya will guide you through calm entries, rhythmic bubbles, front & back floats, and wall glides.',
  },
  {
    id: 2,
    title: 'POOL 2 — MOVEMENT MASTER',
    subtitle: 'Drops 25–30 · Streamline, Flutter Kick & Breathing',
    emoji: '⚡',
    badgeName: 'Movement Master Badge',
    storyIntro:
      'Time to move! Lock in your arrow streamline, power up front & back flutter kicks, and breathe smoothly while swimming.',
  },
  {
    id: 3,
    title: 'POOL 3 — STROKE CREATOR',
    subtitle: 'Drops 31–36 · Freestyle & Backstroke Coordination',
    emoji: '🏅',
    badgeName: 'Stroke Creator Badge',
    storyIntro:
      'Final Pool chapter! Master freestyle arm pulls, side breathing, and full backstroke coordination down the lane.',
  },
];

export const POOL_DROPS: PoolDropMeta[] = [
  // POOL 1 — WATER CONTROLLER (Drops 19–24)
  {
    id: 19,
    chapter: 1,
    name: 'Water Entry & Confidence',
    icon: '🚪',
    blurb: 'Enter the pool calmly using a safe entry method, stand comfortably in the water and maintain balance.',
    coachStory: 'Coach: "Check the 1.2m depth sign, wait for READY, enter safely, and stand balanced in the lane!"',
  },
  {
    id: 20,
    chapter: 1,
    name: 'Breath Control & Bubbles',
    icon: '🫧',
    blurb: 'Breathe in above water, put the mouth in water and blow calm, continuous bubbles.',
    coachStory: 'Coach: "Inhale up top, dip your mouth into the water, and blow calm continuous bubbles!"',
  },
  {
    id: 21,
    chapter: 1,
    name: 'Submersion & Face Control',
    icon: '🤿',
    blurb: 'Put the whole face under water, release gentle bubbles and return to the surface calmly.',
    coachStory: 'Coach: "Submerge your whole face calmly, release gentle bubbles, and rise smoothly!"',
  },
  {
    id: 22,
    chapter: 1,
    name: 'Front Float & Recovery',
    icon: '🌊',
    blurb: 'Stretch the body forward, float face-down in a relaxed position and recover safely to standing.',
    coachStory: 'Coach: "Stretch forward into a relaxed front float, stay balanced, then tuck knees and stand!"',
  },
  {
    id: 23,
    chapter: 1,
    name: 'Back Float & Recovery',
    icon: '🌙',
    blurb: 'Float on the back with ears in the water, tummy up and body relaxed, then recover safely.',
    coachStory: 'Coach: "Ears in the water, tummy up! Relax on your back, then tuck your chin to stand safely."',
  },
  {
    id: 24,
    chapter: 1,
    name: 'Front & Back Glide',
    icon: '➡️',
    blurb: 'Push gently from the wall, maintain a long streamlined body position and glide on both front and back.',
    coachStory: 'Coach: "Push off the wall in a long line! Glide on your front first, then glide on your back!"',
  },

  // POOL 2 — MOVEMENT MASTER (Drops 25–30)
  {
    id: 25,
    chapter: 2,
    name: 'Streamline Position',
    icon: '⚡',
    blurb: 'Extend both arms overhead, lock hands together, squeeze the body into a straight streamlined position.',
    coachStory: 'Coach: "Lock your hands overhead, squeeze ears with your arms, and glide through the rings like an arrow!"',
  },
  {
    id: 26,
    chapter: 2,
    name: 'Front Flutter Kick',
    icon: '🦵',
    blurb: 'Maintain a horizontal front position and perform alternating flutter kicks with relaxed ankles.',
    coachStory: 'Coach: "Keep your body flat on your front and flutter kick with loose, fast ankles!"',
  },
  {
    id: 27,
    chapter: 2,
    name: 'Back Flutter Kick',
    icon: '🔄',
    blurb: 'Float on the back, maintain a straight body position and perform continuous alternating flutter kicks.',
    coachStory: 'Coach: "Tummy up, chin neutral! Kick continuously on your back without letting your knees pop out!"',
  },
  {
    id: 28,
    chapter: 2,
    name: 'Kick + Glide',
    icon: '🚀',
    blurb: 'Push from the wall, glide in streamline position and introduce flutter kicks to maintain forward movement.',
    coachStory: 'Coach: "Push off and GLIDE silently first — then add smooth flutter kicks to keep moving!"',
  },
  {
    id: 29,
    chapter: 2,
    name: 'Breathing While Moving',
    icon: '🌬️',
    blurb: 'Maintain kicking movement, rotate to breathe when required and exhale smoothly into the water.',
    coachStory: 'Coach: "Never stop kicking! Rotate to inhale when prompted, then exhale bubbles into the water!"',
  },
  {
    id: 30,
    chapter: 2,
    name: 'Body Coordination',
    icon: '🎯',
    blurb: 'Combine correct body position, flutter kicking, breathing and forward movement into one coordinated swimming action.',
    coachStory: 'Coach: "Put it all together! Streamline, kick, breathe, and glide smoothly to the 15m wall!"',
  },

  // POOL 3 — STROKE CREATOR (Drops 31–36)
  {
    id: 31,
    chapter: 3,
    name: 'Freestyle Arm Action',
    icon: '💪',
    blurb: 'Practice freestyle arm movement with hand entry, forward extension, underwater pull and recovery.',
    coachStory: 'Coach: "Entry, extend forward, pull underwater past your hip, and recover high over the water!"',
  },
  {
    id: 32,
    chapter: 3,
    name: 'Freestyle Kick + Arms',
    icon: '🏊',
    blurb: 'Combine alternating freestyle arm movements with continuous flutter kicking.',
    coachStory: 'Coach: "Keep those flutter kicks humming while your arms alternate in smooth freestyle strokes!"',
  },
  {
    id: 33,
    chapter: 3,
    name: 'Freestyle Breathing',
    icon: '🌬️',
    blurb: 'Rotate the head sideways to breathe while maintaining body alignment, then return the face to the water.',
    coachStory: 'Coach: "Turn your head to the side — keep one goggle in the water — breathe, and return face down!"',
  },
  {
    id: 34,
    chapter: 3,
    name: 'Freestyle Coordination',
    icon: '🌊',
    blurb: 'Combine freestyle arms, flutter kick, body position and side breathing into basic continuous freestyle swimming.',
    coachStory: 'Coach: "Full freestyle! Arms, kick, flat body line, and rhythmic side breaths all the way to the wall!"',
  },
  {
    id: 35,
    chapter: 3,
    name: 'Backstroke Arm Action',
    icon: '🙌',
    blurb: 'Practice alternating straight-arm recovery above water and controlled underwater pulling.',
    coachStory: 'Coach: "Thumb out, straight arm up past your ear, pinky-first entry, and strong underwater pull!"',
  },
  {
    id: 36,
    chapter: 3,
    name: 'Backstroke Coordination',
    icon: '⭐',
    blurb: 'Combine backstroke arm movements, flutter kicking, body position and rhythmic coordination.',
    coachStory: 'Coach: "Final Pool Drop! Combine steady backstroke arms, continuous kicks, and calm rhythm to graduate!"',
  },
];

export function getPoolDropMeta(id: number): PoolDropMeta {
  return POOL_DROPS.find((d) => d.id === id) || POOL_DROPS[0];
}
