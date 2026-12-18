// ───────────────────────────────────────────────────────────
// Aqua Slash — GLASS WORLD (18-Drop Swimming Adventure)
// Preserves all 18 official Glass curriculum skill names & safety principles.
// ───────────────────────────────────────────────────────────

export type GlassChapterId = 1 | 2 | 3;

export interface GlassChapter {
  id: GlassChapterId;
  title: string;
  subtitle: string;
  emoji: string;
  badgeName: string;
  storyIntro: string;
}

export interface GlassDropMeta {
  id: number; // 1..18
  chapter: GlassChapterId;
  name: string;
  icon: string;
  blurb: string;
  coachStory: string;
}

export const GLASS_CHAPTERS: GlassChapter[] = [
  {
    id: 1,
    title: 'WORLD 1 — FIRST SPLASH',
    subtitle: 'Drops 1–6 · Water Confidence & Safe Entry/Exit',
    emoji: '💦',
    badgeName: 'First Splash Badge',
    storyIntro: 'Welcome to Aqua Slash Swim Center! Coach Maya will guide you on the deck, steps, and shallow water.',
  },
  {
    id: 2,
    title: 'WORLD 2 — BUBBLE MAKER',
    subtitle: 'Drops 7–12 · Breath Control, Floating & Wall Kicks',
    emoji: '🫧',
    badgeName: 'Bubble Maker Badge',
    storyIntro: 'Great job in shallow water! Now learn calm bubble breathing, relaxed back floats, and wall kicks.',
  },
  {
    id: 3,
    title: 'WORLD 3 — FEARLESS JUMPER',
    subtitle: 'Drops 13–18 · Submersion, Eyes Open & Short Travel',
    emoji: '🤸',
    badgeName: 'Fearless Jumper Badge',
    storyIntro: 'Final Glass chapter! Discover underwater toys, practice calm returns, supervised entries, and kicking across.',
  },
];

export const GLASS_DROPS: GlassDropMeta[] = [
  // WORLD 1 — FIRST SPLASH (Drops 1–6)
  {
    id: 1,
    chapter: 1,
    name: 'Pool Deck Comfort & Edge Observation',
    icon: '👀',
    blurb: 'Walk slowly on the wet deck, stop at the yellow edge line, and spot the shallow end & steps.',
    coachStory: 'Coach: "Welcome! Walk calmly on the deck — never run. Check the shallow sign and steps first!"',
  },
  {
    id: 2,
    chapter: 1,
    name: 'Sitting Comfortably on Pool Steps',
    icon: '🪜',
    blurb: 'Walk to the steps, hold the rail, sit down with feet in the water, and kick gently.',
    coachStory: 'Coach: "Hold the rail, sit on the top step, and feel the cool water on your feet!"',
  },
  {
    id: 3,
    chapter: 1,
    name: 'Safe Basic Pool Entry',
    icon: '⬇️',
    blurb: 'Wait for the coach READY signal, hold the rail, and step down feet-first into shallow water.',
    coachStory: 'Coach: "Wait for my READY signal! Never jump in — step down the ladder slowly, feet first."',
  },
  {
    id: 4,
    chapter: 1,
    name: 'Safe Basic Pool Exit',
    icon: '⬆️',
    blurb: 'Walk to the ladder, hold both rails, climb out step-by-step, and step back from the edge.',
    coachStory: 'Coach: "Time to exit safely! Hold the rails, climb up each rung, and walk away from the edge."',
  },
  {
    id: 5,
    chapter: 1,
    name: 'Water Touch & Body Familiarity',
    icon: '✋',
    blurb: 'Scoop water onto your arms and shoulders, then bend down gently up to neck level.',
    coachStory: 'Coach: "Let the water say hello! Scoop onto your arms, shoulders, and duck to your neck."',
  },
  {
    id: 6,
    chapter: 1,
    name: 'Splash Tolerance & Willing Face Splashing',
    icon: '💦',
    blurb: 'Cup water in your hands, splash cheeks & face calmly, blink, and smile!',
    coachStory: 'Coach: "Cup water and splash gently! Blink and smile — no need to wipe your eyes."',
  },

  // WORLD 2 — BUBBLE MAKER (Drops 7–12)
  {
    id: 7,
    chapter: 2,
    name: 'Bubble Introduction',
    icon: '🫧',
    blurb: 'Breathe in above water, dip your lips to the surface, and blow gentle mouth bubbles.',
    coachStory: 'Coach: "Inhale above the water, dip your lips to the surface, and blow soft bubbles!"',
  },
  {
    id: 8,
    chapter: 2,
    name: 'Continuous Bubble Breathing',
    icon: '🔁',
    blurb: 'Complete 5 calm rhythm cycles: inhale above water, blow 2-second bubbles below.',
    coachStory: 'Coach: "Let us find a rhythm! Inhale up top, blow bubbles below — 5 smooth cycles!"',
  },
  {
    id: 9,
    chapter: 2,
    name: 'Mouth & Partial Face Submersion',
    icon: '👄',
    blurb: 'Hold the wall if you like, dip mouth and nose in water, and hum bubbles out smoothly.',
    coachStory: 'Coach: "Dip your mouth and nose in and HUM out bubbles through your nose!"',
  },
  {
    id: 10,
    chapter: 2,
    name: 'Face-in-Water Comfort',
    icon: '😌',
    blurb: 'Hold the wall, put your whole face in the water for 3 seconds with gentle bubbles, then smile.',
    coachStory: 'Coach: "Hold the wall, place your whole face in calmly for 3 seconds, and lift with a smile!"',
  },
  {
    id: 11,
    chapter: 2,
    name: 'Assisted Back Float',
    icon: '🌙',
    blurb: 'Move to the coach, lie back with ears in water and tummy up, and hold a calm float.',
    coachStory: 'Coach: "I have got your back! Ears in the water, tummy up to the ceiling, and breathe calmly."',
  },
  {
    id: 12,
    chapter: 2,
    name: 'Supported Kicking',
    icon: '🦵',
    blurb: 'Hold the pool wall, stretch legs behind you, and kick smoothly from the hips.',
    coachStory: 'Coach: "Hold the wall with both hands, stretch long, and flutter kick from your hips!"',
  },

  // WORLD 3 — FEARLESS JUMPER (Drops 13–18)
  {
    id: 13,
    chapter: 3,
    name: 'Full Face Submersion',
    icon: '🤿',
    blurb: 'Hold the wall, bend knees until your whole head goes under with bubbles, then stand calmly.',
    coachStory: 'Coach: "Breathe in, bend your knees so your whole head dips under with bubbles, then stand!"',
  },
  {
    id: 14,
    chapter: 3,
    name: 'Voluntary Eyes Open Underwater',
    icon: '👁️',
    blurb: 'Submerge with bubbles, open your eyes underwater, and spot 3 hidden pool treasures!',
    coachStory: 'Coach: "Go under when ready, open your eyes, and spot the 3 underwater objects!"',
  },
  {
    id: 15,
    chapter: 3,
    name: 'Full Submersion & Calm Return',
    icon: '🔄',
    blurb: 'Go fully under, pause calmly for 2.5 seconds, and push up to standing in control.',
    coachStory: 'Coach: "Submerge fully, stay calm and still for a moment, then push up smoothly to stand!"',
  },
  {
    id: 16,
    chapter: 3,
    name: 'Safe Supervised Entry',
    icon: '🚪',
    blurb: 'Sit on the pool edge, wait for the coach signal, check clear water, and lower in safely.',
    coachStory: 'Coach: "Sit on the edge, check the water is clear, wait for my signal, and turn & lower in!"',
  },
  {
    id: 17,
    chapter: 3,
    name: 'Supervised Jump Entry',
    icon: '🤸',
    blurb: 'Stand toes-over edge, wait for "JUMP!", jump feet-first, surface, and swim to the wall.',
    coachStory: 'Coach: "Wait until I say JUMP! Jump feet-first (never dive), surface, and swim to the wall."',
  },
  {
    id: 18,
    chapter: 3,
    name: 'Assisted Kicking & Short Movement',
    icon: '🌊',
    blurb: 'Stretch out long with coach support and kick all the way across to the far wall!',
    coachStory: 'Coach: "Final Drop! Stretch out long, kick from the hips, and travel across to the wall!"',
  },
];

export const getGlassDropMeta = (id: number) => GLASS_DROPS.find((d) => d.id === id) || GLASS_DROPS[0];
