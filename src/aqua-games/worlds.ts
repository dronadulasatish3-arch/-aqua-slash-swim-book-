import type { WorldId } from './store';

export interface Hotspot {
  id: string;
  label: string;
  icon: string;
  x: number; // 0..960 logical canvas coords
  y: number; // 0..540
  title: string;
  fact: string;
  safetyNote: string;
}

export interface WorldChallenge {
  id: number;
  title: string;
  instruction: string;
  options: { label: string; safe: boolean; feedback: string }[];
}

export interface WorldConfig {
  id: WorldId;
  num: string;
  name: string;
  subtitle: string;
  badgeName: string;
  badgeIcon: string;
  environmentType: 'Controlled Pool' | 'Simulated Virtual Field Trip';
  realWorldExample: string;
  gradient: string;
  accentColor: string;
  description: string;
  experienceTitle: string;
  experienceHint: string;
  experienceActionLabel: string;
  hotspots: Hotspot[];
  challenges: WorldChallenge[];
  understandQuestion: {
    prompt: string;
    choices: { text: string; correct: boolean; explanation: string }[];
  };
  linkedStage?: 'glass' | 'pool' | 'pond';
  includesRescueGame?: boolean;
}

export const WATER_WORLDS: WorldConfig[] = [
  {
    id: 'glass',
    num: '01',
    name: 'GLASS',
    subtitle: 'Water Familiarization',
    badgeName: 'Glass Confidence Star',
    badgeIcon: '🥛',
    environmentType: 'Controlled Pool',
    realWorldExample: 'Beginner shallow teaching pool (0.9m) with stainless-steel ladder',
    gradient: 'from-sky-400 via-cyan-500 to-blue-600',
    accentColor: '#0284c7',
    description:
      'Enter a calm, beginner-friendly pool world. Experience shallow water, practice floating & bubble breathing, and learn safe entry and exit.',
    experienceTitle: 'Shallow Water & Bubble Breath',
    experienceHint: 'Use ◀ / ▶ to step down the ladder, then hold ★ ACTION to blow calm surface bubbles and practice a relaxed back float!',
    experienceActionLabel: '🫧 Blow Bubbles / Float',
    hotspots: [
      {
        id: 'deck',
        label: 'Pool Deck',
        icon: '👣',
        x: 150,
        y: 235,
        title: 'Safe Pool Deck',
        fact: 'Always walk slowly on the pool deck — wet tiles are slippery.',
        safetyNote: 'Look at the water and find the shallow end before entering.',
      },
      {
        id: 'ladder',
        label: 'Pool Ladder',
        icon: '🪜',
        x: 265,
        y: 265,
        title: 'Stainless-Steel Ladder',
        fact: 'Face the ladder, hold both rails, and step down one rung at a time.',
        safetyNote: 'Never jump into unfamiliar shallow water.',
      },
      {
        id: 'shallow',
        label: 'Shallow Zone',
        icon: '💧',
        x: 540,
        y: 310,
        title: 'Controlled Shallow Water (0.9m)',
        fact: 'In shallow water, you can stand up calmly anytime after a float.',
        safetyNote: 'Practice surface bubbles and gentle back floats with supervision.',
      },
    ],
    challenges: [
      {
        id: 0,
        title: 'Safe Pool Entry',
        instruction: 'You arrive at the beginner pool. How should you enter the water?',
        options: [
          { label: 'Walk slowly, hold ladder rails, step down', safe: true, feedback: 'Great choice! Controlled ladder entry keeps you balanced and safe.' },
          { label: 'Run on the deck and jump straight in', safe: false, feedback: 'Unsafe! Running on wet tiles causes slips, and jumping in shallow water risks injury.' },
        ],
      },
      {
        id: 1,
        title: 'Float & Recover',
        instruction: 'You feel nervous while floating on your back. What should you do?',
        options: [
          { label: 'Relax, breathe slowly, tuck knees and stand up', safe: true, feedback: 'Awesome! Staying calm lets your lungs float and helps you recover to standing.' },
          { label: 'Thrash arms fast and hold your breath', safe: false, feedback: 'Thrashing wastes energy fast and makes you sink.' },
        ],
      },
      {
        id: 2,
        title: 'Basic Rescue Awareness',
        instruction: 'A friend slips in the shallow end and looks panicked. What is the safest action?',
        options: [
          { label: 'Shout for an adult/lifeguard & reach with a pole from dry deck', safe: true, feedback: 'Smart & safe! Never jump in to rescue someone — Reach or Throw from dry ground.' },
          { label: 'Jump into the pool to pull them out yourself', safe: false, feedback: 'Never enter the water to rescue another person — a panicked swimmer can pull you under.' },
        ],
      },
    ],
    understandQuestion: {
      prompt: 'What is the #1 rule before entering any beginner pool?',
      choices: [
        { text: 'Check depth, use the ladder/steps, and only enter with an adult watching', correct: true, explanation: 'Yes! Glass stage builds confidence safely with supervision and controlled entry.' },
        { text: 'Dive headfirst as fast as possible', correct: false, explanation: 'Never dive headfirst into shallow or unfamiliar water.' },
      ],
    },
    linkedStage: 'glass',
  },
  {
    id: 'pool',
    num: '02',
    name: 'POOL',
    subtitle: 'Swimming World',
    badgeName: 'Pool Explorer',
    badgeIcon: '🏊',
    environmentType: 'Controlled Pool',
    realWorldExample: '25m Aqua Slash Swim Center with depth markings, lanes, and lifeguard tower',
    gradient: 'from-blue-500 via-indigo-500 to-cyan-600',
    accentColor: '#2563eb',
    description:
      'Explore a full swimming center, understand depth markings and lane ropes, practice swimming movement, and master dry-deck Rescue & Self-Rescue.',
    experienceTitle: 'Streamline Swim & Depth Check',
    experienceHint: 'Swim across the lane with ◀ / ▶ and press ★ ACTION to kick & glide from the 1.2m shallow end toward the deep markings!',
    experienceActionLabel: '🏊 Swim & Glide',
    hotspots: [
      {
        id: 'depth',
        label: 'Depth Signs',
        icon: '📏',
        x: 340,
        y: 350,
        title: 'Pool Depth Markings (1.2m → 2.0m)',
        fact: 'Always read the depth tiles on the pool wall before pushing off.',
        safetyNote: 'Stay in shallow water until your instructor clears you for deep lanes.',
      },
      {
        id: 'lanes',
        label: 'Lane Ropes',
        icon: '🏁',
        x: 570,
        y: 268,
        title: 'Swimming Lanes & Flags',
        fact: 'Lane ropes calm waves and separate swimmers; overhead flags warn of the wall.',
        safetyNote: 'Never sit or hang on lane ropes.',
      },
      {
        id: 'tower',
        label: 'Lifeguard Tower',
        icon: '🛟',
        x: 740,
        y: 215,
        title: 'Lifeguard & 112 Emergency Phone',
        fact: 'Always locate the lifeguard chair and emergency equipment when you arrive.',
        safetyNote: 'Shout for the lifeguard immediately if anyone is in trouble.',
      },
      {
        id: 'rack',
        label: 'Rescue Rack',
        icon: '🪝',
        x: 185,
        y: 215,
        title: 'Rescue Pole & Throw Ring',
        fact: 'Reaching poles and throw rings help you assist from dry deck.',
        safetyNote: 'Reach or Throw — Never Go In!',
      },
    ],
    challenges: [
      {
        id: 0,
        title: 'Pool Depth Awareness',
        instruction: 'You see a "2.0m DEEP — NO DIVING" sign at one end of the pool. What does it mean?',
        options: [
          { label: 'Enter feet-first only if you are a confident deep-water swimmer', safe: true, feedback: 'Correct! Always respect depth markings and no-diving signs.' },
          { label: 'It is safe for anyone to jump in without checking', safe: false, feedback: 'Unsafe! Deep water requires strong treading, floating, and breath control.' },
        ],
      },
      {
        id: 1,
        title: 'Safety Equipment Check',
        instruction: 'Where should you look first when you enter a swimming center?',
        options: [
          { label: 'The lifeguard tower, emergency 112 phone, and rescue pole rack', safe: true, feedback: 'Spot on! Knowing where help and equipment are saves precious seconds.' },
          { label: 'Only the diving blocks', safe: false, feedback: 'Safety awareness comes first at every pool.' },
        ],
      },
      {
        id: 2,
        title: 'Dry-Deck Rescue Rule',
        instruction: 'If someone is struggling near the pool edge, what is the right order?',
        options: [
          { label: 'Shout for help → Call 112 → Reach/Throw from deck', safe: true, feedback: 'Perfect! You can also play the full 10-level Rescue & Self-Rescue missions right here.' },
          { label: 'Jump in immediately without telling anyone', safe: false, feedback: 'Never jump in to rescue someone — get trained help and use reaching/throwing aids.' },
        ],
      },
    ],
    understandQuestion: {
      prompt: 'Why are overhead backstroke flags placed 5 meters from the pool wall?',
      choices: [
        { text: 'To warn backstroke swimmers that the wall is close so they do not bump their head', correct: true, explanation: 'Correct! Counting strokes from the flags keeps wall turns and finishes safe.' },
        { text: 'Just for party decoration', correct: false, explanation: 'Flags are an important safety marker for swimmers on their back.' },
      ],
    },
    linkedStage: 'pool',
    includesRescueGame: true,
  },
  {
    id: 'pond',
    num: '03',
    name: 'POND',
    subtitle: 'Natural Water World',
    badgeName: 'Pond Safety Scout',
    badgeIcon: '🪷',
    environmentType: 'Simulated Virtual Field Trip',
    realWorldExample: 'Simulated countryside freshwater pond (not a live visit)',
    gradient: 'from-emerald-500 via-teal-600 to-green-800',
    accentColor: '#059669',
    description:
      'Virtually explore a natural pond, discover frogs and lily pads, test murky underwater visibility, and learn why unfamiliar ponds are dangerous.',
    experienceTitle: 'Murky Visibility & Bank Test',
    experienceHint: 'Use the Visibility slider or ★ ACTION to see what hides beneath murky pond water — weeds, branches, and sudden drop-offs!',
    experienceActionLabel: '🔍 Scan Underwater',
    hotspots: [
      {
        id: 'lily',
        label: 'Pond Life',
        icon: '🐸',
        x: 520,
        y: 265,
        title: 'Lily Pads, Frogs & Dragonflies',
        fact: 'Ponds are rich habitats for frogs, fish, and aquatic plants.',
        safetyNote: 'Enjoy wildlife from a dry, stable bank — never wade in after toys or animals.',
      },
      {
        id: 'mud',
        label: 'Slippery Bank',
        icon: '⚠️',
        x: 200,
        y: 255,
        title: 'Muddy & Slippery Bank',
        fact: 'Wet clay and mud slopes can make your feet slide straight into deep water.',
        safetyNote: 'Keep at least two steps back from soft, sloped pond edges.',
      },
      {
        id: 'weeds',
        label: 'Hidden Weeds',
        icon: '🌿',
        x: 420,
        y: 390,
        title: 'Submerged Weeds & Branches',
        fact: 'Murky water hides tangled plants, sharp rocks, and sunken logs.',
        safetyNote: 'Weeds can wrap around ankles if you step into an unfamiliar pond.',
      },
      {
        id: 'dropoff',
        label: 'Unknown Depth',
        icon: '❓',
        x: 740,
        y: 350,
        title: 'Sudden Underwater Drop-Off',
        fact: 'Unlike a tiled pool, pond depth changes unpredictably in one step.',
        safetyNote: 'Never assume a pond is shallow just because the edge looks calm.',
      },
    ],
    challenges: [
      {
        id: 0,
        title: 'Visibility Hazard',
        instruction: 'Why is murky pond water more dangerous than a clear swimming pool?',
        options: [
          { label: 'You cannot see sudden depth drops, branches, or weeds underneath', safe: true, feedback: 'Exactly right! Low visibility hides serious underwater hazards.' },
          { label: 'Because pond water has no gravity', safe: false, feedback: 'The real danger is hidden depth changes, mud, and underwater obstacles.' },
        ],
      },
      {
        id: 1,
        title: 'Slippery Bank Choice',
        instruction: 'Your ball rolls onto the muddy edge of a pond. What do you do?',
        options: [
          { label: 'Stay back and ask an adult to retrieve it safely', safe: true, feedback: 'Smart! Stepping onto a muddy bank can cause a sudden slip into deep water.' },
          { label: 'Step onto the wet mud to grab it quickly', safe: false, feedback: 'Too risky — muddy banks give way easily.' },
        ],
      },
    ],
    understandQuestion: {
      prompt: 'Is it safe to swim in an unfamiliar natural pond without a lifeguard?',
      choices: [
        { text: 'No — unfamiliar ponds have unknown depth, slippery banks, and hidden hazards', correct: true, explanation: 'Correct! Always stick to regulated pools or supervised safe zones.' },
        { text: 'Yes, if the surface looks calm', correct: false, explanation: 'A calm surface often hides deep drop-offs, cold water, and weeds.' },
      ],
    },
    linkedStage: 'pond',
  },
  {
    id: 'lake',
    num: '04',
    name: 'LAKE',
    subtitle: 'Open Water World',
    badgeName: 'Lake Navigator',
    badgeIcon: '🏔️',
    environmentType: 'Simulated Virtual Field Trip',
    realWorldExample: 'Simulated Alpine Mountain Lake (e.g., Austrian Alps split-view simulation)',
    gradient: 'from-cyan-600 via-sky-700 to-slate-800',
    accentColor: '#0369a1',
    description:
      'Explore a vast mountain lake in split-view. Compare open water to a pool, observe sudden depth & weather changes, and identify safe vs. restricted zones.',
    experienceTitle: 'Weather & Depth Shift Test',
    experienceHint: 'Press ★ ACTION to toggle Calm Sun vs. Sudden Wind Gust and watch how open-lake waves & cold depth change!',
    experienceActionLabel: '💨 Toggle Wind & Waves',
    hotspots: [
      {
        id: 'visibility',
        label: 'Split-View Shore',
        icon: '🔎',
        x: 260,
        y: 300,
        title: 'Clear Shallow Shelf → Deep Basin',
        fact: 'Mountain lakes look clear near shore, making deep water seem shallower than it is.',
        safetyNote: 'Never judge depth by clarity alone.',
      },
      {
        id: 'cold',
        label: 'Cold Deep Water',
        icon: '❄️',
        x: 520,
        y: 410,
        title: 'Cold Thermocline Drop',
        fact: 'Lake water just a meter below the surface can be shockingly cold.',
        safetyNote: 'Cold water shock steals breath and tires muscles rapidly.',
      },
      {
        id: 'buoy',
        label: 'Zone Buoy',
        icon: '🚧',
        x: 760,
        y: 260,
        title: 'Safe Zone vs. Boat Channel Buoy',
        fact: 'Buoys mark where supervised swim areas end and boat traffic begins.',
        safetyNote: 'Always stay inside marked swim zones and wear a lifejacket on boats.',
      },
    ],
    challenges: [
      {
        id: 0,
        title: 'Open Water vs. Pool',
        instruction: 'What is the biggest difference between a lake and a swimming pool?',
        options: [
          { label: 'Lakes have no walls to rest on, changing depths, and sudden weather waves', safe: true, feedback: 'Correct! Open water requires far more caution and supervision.' },
          { label: 'Lakes always have heated, shallow water everywhere', safe: false, feedback: 'Lakes have cold deep layers and unpredictable drop-offs.' },
        ],
      },
      {
        id: 1,
        title: 'Weather Change Rule',
        instruction: 'Dark clouds and strong wind start building waves on the lake. What should you do?',
        options: [
          { label: 'Move away from the water to a safe indoor/sheltered area', safe: true, feedback: 'Wise choice! Leave open water immediately when weather turns.' },
          { label: 'Swim out farther to test the big waves', safe: false, feedback: 'Never swim in open water during wind, storms, or lightning.' },
        ],
      },
    ],
    understandQuestion: {
      prompt: 'When riding in a kayak or boat on a lake, what must every student wear?',
      choices: [
        { text: 'A properly fitted lifejacket (PFD)', correct: true, explanation: 'Always wear a fitted lifejacket on lakes and boats!' },
        { text: 'Only swim goggles', correct: false, explanation: 'Goggles do not keep you afloat in deep, cold open water.' },
      ],
    },
  },
  {
    id: 'river',
    num: '05',
    name: 'RIVER',
    subtitle: 'Moving Water World',
    badgeName: 'River Current Watcher',
    badgeIcon: '🏞️',
    environmentType: 'Simulated Virtual Field Trip',
    realWorldExample: 'Simulated Mountain & Valley Flowing River (virtual field trip)',
    gradient: 'from-teal-500 via-cyan-700 to-slate-900',
    accentColor: '#0f766e',
    description:
      'Observe moving river water, track fast currents, spot submerged rocks and eddies, and learn why you should never enter unknown flowing water.',
    experienceTitle: 'Current Flow & Leaf Drift Test',
    experienceHint: 'Press ★ ACTION to drop a floating leaf on the river and watch how fast the center current carries it past rocks!',
    experienceActionLabel: '🍃 Drop Drift Leaf',
    hotspots: [
      {
        id: 'current',
        label: 'Fast Current',
        icon: '💨',
        x: 470,
        y: 280,
        title: 'Main Flowing Current',
        fact: 'Even knee-deep fast-moving river water can knock an adult off their feet.',
        safetyNote: 'Surface water often looks slower than the strong current underneath.',
      },
      {
        id: 'rocks',
        label: 'Rocks & Eddies',
        icon: '🪨',
        x: 680,
        y: 350,
        title: 'Submerged Boulders & Eddies',
        fact: 'Water swirling behind rocks creates unpredictable eddies and traps.',
        safetyNote: 'Never wade or swim near river rocks or dams.',
      },
      {
        id: 'sign',
        label: 'Warning Sign',
        icon: '🚸',
        x: 170,
        y: 215,
        title: 'Strong Current Warning Sign',
        fact: 'Riverbanks can undercut and collapse under weight.',
        safetyNote: 'Observe rivers only from safe bridges, paths, or fenced lookouts.',
      },
    ],
    challenges: [
      {
        id: 0,
        title: 'Reading the Current',
        instruction: 'You drop a leaf and it shoots downstream past rocks in 2 seconds. What does that tell you?',
        options: [
          { label: 'The current is far too strong and dangerous to enter', safe: true, feedback: 'Great observation! Never enter flowing river water.' },
          { label: 'It would be a fun waterslide', safe: false, feedback: 'Unsafe! River currents push swimmers into rocks and underwater obstacles.' },
        ],
      },
      {
        id: 1,
        title: 'Safe Observation',
        instruction: 'Where is the safest place to watch a flowing river?',
        options: [
          { label: 'On high, solid ground behind safety rails with an adult', safe: true, feedback: 'Exactly right — enjoy rivers safely from dry, stable ground.' },
          { label: 'Standing on wet rocks inside the river', safe: false, feedback: 'Wet river rocks are super slippery and surrounded by fast currents.' },
        ],
      },
    ],
    understandQuestion: {
      prompt: 'What should you remember about unknown flowing river water?',
      choices: [
        { text: 'Never enter unknown flowing water — currents are stronger than they look', correct: true, explanation: 'Correct! Moving water is powerful and unpredictable.' },
        { text: 'Shallow river water cannot push you over', correct: false, explanation: 'Even ankle-to-knee-deep fast water can sweep someone off their feet.' },
      ],
    },
  },
  {
    id: 'ocean',
    num: '06',
    name: 'OCEAN',
    subtitle: 'Marine Water World',
    badgeName: 'Ocean Guardian',
    badgeIcon: '🌊',
    environmentType: 'Simulated Virtual Field Trip',
    realWorldExample: 'Simulated Tropical Coastal Bay & Beach (e.g., Kona / Coral Bay style)',
    gradient: 'from-cyan-500 via-blue-600 to-indigo-900',
    accentColor: '#0284c7',
    description:
      'Explore marine life, understand ocean waves and tides, spot rip-current channels, and master beach safety flag rules.',
    experienceTitle: 'Wave, Tide & Rip Current View',
    experienceHint: 'Press ★ ACTION to toggle Rip Current X-Ray view and see how calm gaps between breaking waves pull water out to sea!',
    experienceActionLabel: '🌊 Toggle Rip Current View',
    hotspots: [
      {
        id: 'flags',
        label: 'Beach Flags',
        icon: '🚩',
        x: 185,
        y: 215,
        title: 'Red & Yellow Lifeguard Flags',
        fact: 'Red/Yellow flags mark the patrolled safe swim zone; Red alone means danger / no swimming.',
        safetyNote: 'Always swim between the red and yellow flags when a lifeguard is on duty.',
      },
      {
        id: 'rip',
        label: 'Rip Current',
        icon: '🌀',
        x: 560,
        y: 295,
        title: 'Rip Current Channel',
        fact: 'A calm-looking gap between breaking waves is often a fast seaward rip current.',
        safetyNote: 'If ever caught in a rip: stay calm, float, signal for help, or swim parallel to shore — never against it.',
      },
      {
        id: 'marine',
        label: 'Marine Life',
        icon: '🐠',
        x: 750,
        y: 390,
        title: 'Reef Fish & Sea Turtles',
        fact: 'Oceans are home to colorful fish, coral, and sea turtles.',
        safetyNote: 'Look, never touch or step on coral or unfamiliar sea creatures.',
      },
    ],
    challenges: [
      {
        id: 0,
        title: 'Spot the Rip Current',
        instruction: 'You see breaking waves on both sides, with a flat, sandy-colored channel in the middle. What is it?',
        options: [
          { label: 'A dangerous rip current — stay out and swim between the flags', safe: true, feedback: 'Brilliant! Calm gaps between waves often hide strong seaward rip currents.' },
          { label: 'The calmest, safest spot for beginners', safe: false, feedback: 'Watch out — that calm gap is usually a rip current pulling water out to sea!' },
        ],
      },
      {
        id: 1,
        title: 'Escaping a Rip Safely',
        instruction: 'If a swimmer ever gets pulled out by a rip current, what should they do?',
        options: [
          { label: 'Stay calm, float/tread, raise an arm for help, and swim parallel to the beach', safe: true, feedback: 'Correct! Swimming straight against a rip wastes energy; parallel or floating saves you.' },
          { label: 'Swim straight back against the current as hard as possible', safe: false, feedback: 'Fighting a rip head-on exhausts even strong swimmers.' },
        ],
      },
    ],
    understandQuestion: {
      prompt: 'Where is the safest place to enter the ocean at a patrolled beach?',
      choices: [
        { text: 'Between the red and yellow lifeguard flags, with an adult watching', correct: true, explanation: 'Yes! Always check beach flags, tides, and never turn your back on waves.' },
        { text: 'At an unpatrolled rocky cove with a red danger flag', correct: false, explanation: 'Red flags mean high hazard — stay out of the water.' },
      ],
    },
  },
];

export function getWorldConfig(id: WorldId): WorldConfig {
  return WATER_WORLDS.find((w) => w.id === id) || WATER_WORLDS[0];
}
