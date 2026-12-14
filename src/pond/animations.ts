// ───────────────────────────────────────────────────────────
// Aqua Slash — Pond Stage Animations
// Kinematic animations for all 18 Pond skills.
// Reuses the core kinematic swimmer model (Swimmer.tsx) and keyframe interpolator.
// ───────────────────────────────────────────────────────────

import {
  FLOAT_Y,
  PRONE,
  STAND,
  STAND_Y,
  SUPINE,
  SURFACE,
  clamp,
  flutter,
  freeArm,
  keys,
  lerp,
  smooth,
  type Camera,
  type GuideKind,
  type Part,
  type Phase,
  type Pose,
} from '../pool/animations';

export const POND_SURFACE = SURFACE;
export const POND_FLOOR = 390;
export const POND_WALL_X = 90;

export interface PondAnim {
  duration: number;
  camera: Camera;
  phases: Phase[];
  guide: GuideKind;
  pose: (t: number) => Pose;
  splashes?: { t: number; x: number; big?: boolean }[];
}

const FULL_LANE: Camera = { name: 'Pool-lane view', z: 1.45, cx: 340, cy: 230 };
const CLOSE_CATCH: Camera = { name: 'High-elbow catch view', z: 1.7, cx: 330, cy: 220 };
const BREATH_SPLIT: Camera = { name: 'Bilateral breathing split view', z: 1.6, cx: 330, cy: POND_SURFACE, split: true };
const BACKSTROKE_CAM: Camera = { name: 'Backstroke lane view', z: 1.5, cx: 340, cy: 215 };
const KICK_CAM: Camera = { name: 'Whip kick underwater view', z: 1.6, cx: 310, cy: 245 };
const DOLPHIN_CAM: Camera = { name: 'Dolphin undulation view', z: 1.55, cx: 330, cy: 235 };

export const POND_ANIMS: Record<number, PondAnim> = {
  // ═══════════════════════════════════════════════════════════════
  // POND LEVEL 1 — ADVANCED FREESTYLE & BACKSTROKE (DROPS 1–6)
  // ═══════════════════════════════════════════════════════════════

  // Drop 1: High-Elbow Freestyle Catch & Pull Efficiency
  1: {
    duration: 3800,
    camera: CLOSE_CATCH,
    guide: 'arm',
    phases: [
      { label: 'Reach & set high elbow', end: 0.25, hl: ['armN'] },
      { label: 'Tip forearm down to catch', end: 0.5, hl: ['armN', 'body'] },
      { label: 'Accelerate past hip', end: 0.75, hl: ['armN'] },
      { label: 'High relaxed recovery', end: 1, hl: ['armN'] },
    ],
    pose: (t: number): Pose => {
      // Near arm demonstrates technical high-elbow catch
      // Far arm does alternating steady catch
      const armPhase = (t * 2) % 1;
      let aN: [number, number];
      if (armPhase < 0.25) {
        // High elbow setup: upper arm near surface (160°), forearm angled down (60°)
        aN = [lerp(180, 160, armPhase / 0.25), lerp(10, 60, armPhase / 0.25)];
      } else if (armPhase < 0.5) {
        // Power pull under chest
        aN = [lerp(160, 95, (armPhase - 0.25) / 0.25), lerp(60, 95, (armPhase - 0.25) / 0.25)];
      } else if (armPhase < 0.75) {
        // Finish at hip
        aN = [lerp(95, 20, (armPhase - 0.5) / 0.25), lerp(95, 15, (armPhase - 0.5) / 0.25)];
      } else {
        // High elbow recovery OVER the water (arm lifts out of water, elbow high, forearm relaxed)
        const k = (armPhase - 0.75) / 0.25;
        aN = [lerp(2, -165, smooth(k)), -88 * Math.sin(Math.PI * clamp(k * 1.08))];
      }
      const fl = flutter(t, 5.5, 16);
      return {
        ...PRONE,
        x: 320,
        y: FLOAT_Y + Math.sin(t * Math.PI * 4) * 2,
        angle: 90,
        roll: Math.sin(t * Math.PI * 2) * 0.35,
        aN,
        aF: freeArm(t * 2 + 0.5),
        lN: fl.lN,
        lF: fl.lF,
        bubbles: armPhase > 0.3 && armPhase < 0.7 ? 0.3 : 0,
      };
    },
  },

  // Drop 2: Long-Axis Freestyle Body Rotation & Streamline
  2: {
    duration: 4200,
    camera: FULL_LANE,
    guide: 'align',
    phases: [
      { label: 'Roll 45° to right', end: 0.3, hl: ['body', 'hips'] },
      { label: 'Head stays steady center', end: 0.5, hl: ['head'] },
      { label: 'Roll 45° to left', end: 0.8, hl: ['body', 'hips'] },
      { label: 'Streamlined symmetry', end: 1 },
    ],
    pose: (t: number): Pose => {
      const fl = flutter(t, 6, 14);
      const stroke = (t * 2) % 1;
      return {
        ...PRONE,
        x: 330,
        y: POND_SURFACE - 3,
        angle: 86 + Math.sin(t * Math.PI * 2) * 2,
        roll: Math.abs(Math.sin(t * Math.PI * 2)) * 0.45,
        head: 6, // Head stays steady, crown & brow above water
        aN: freeArm(stroke),
        aF: freeArm(stroke + 0.5),
        lN: fl.lN,
        lF: fl.lF,
      };
    },
  },

  // Drop 3: Bilateral Freestyle Breathing Rhythm (Every 3 Strokes)
  3: {
    duration: 5400,
    camera: BREATH_SPLIT,
    guide: 'breath',
    phases: [
      { label: 'Stroke 1 (Right): Exhale bubbles', end: 0.28, hl: ['armN'] },
      { label: 'Stroke 2 (Left): Exhale bubbles', end: 0.55, hl: ['armF'] },
      { label: 'Stroke 3 & Breathe: Pocket breath', end: 0.82, hl: ['head', 'body'] },
      { label: 'Face returns down', end: 1 },
    ],
    pose: (t: number): Pose => {
      const fl = flutter(t, 6, 14);
      // 3 stroke cycle: stroke 1 (0-0.3), stroke 2 (0.3-0.6), stroke 3 + breathe (0.6-0.88), return (0.88-1.0)
      const breathK = t >= 0.6 && t <= 0.88 ? Math.sin(((t - 0.6) / 0.28) * Math.PI) : 0;
      const headRoll = breathK * 0.95;
      const mouth = breathK > 0.35 ? 1 : 0;
      const bubbles = breathK > 0.15 ? 0 : 0.45;
      return {
        ...PRONE,
        x: 330,
        y: POND_SURFACE + 3 - breathK * 10,
        angle: 89 - breathK * 5,
        roll: headRoll,
        head: headRoll * 14,
        mouth,
        aN: freeArm(t * 3),
        aF: freeArm(t * 3 + 0.5),
        lN: fl.lN,
        lF: fl.lF,
        bubbles,
      };
    },
  },

  // Drop 4: Backstroke High-Arm Recovery & Pinky-First Entry
  4: {
    duration: 4000,
    camera: BACKSTROKE_CAM,
    guide: 'backarm',
    phases: [
      { label: 'Thumb exits at hip', end: 0.25, hl: ['armN'] },
      { label: 'Straight arm sweeps past ear', end: 0.5, hl: ['armN'] },
      { label: 'Pinky finger slices water', end: 0.75, hl: ['armN'] },
      { label: 'Deep underwater catch', end: 1, hl: ['armN'] },
    ],
    pose: (t: number): Pose => {
      const fl = flutter(t, 6, 14);
      const armRot = (t * 360) % 360;
      return {
        ...SUPINE,
        x: 330,
        y: FLOAT_Y - 2,
        angle: -90,
        aN: [armRot, 5],
        aF: [(armRot + 180) % 360, 5],
        lN: fl.lN,
        lF: fl.lF,
        head: 0,
      };
    },
  },

  // Drop 5: Backstroke Hip-Driven Body Roll & Continuous Flutter
  5: {
    duration: 4200,
    camera: BACKSTROKE_CAM,
    guide: 'backkick',
    phases: [
      { label: 'Right shoulder drops into catch', end: 0.3, hl: ['body', 'armN'] },
      { label: 'Left shoulder clears water', end: 0.6, hl: ['armF'] },
      { label: 'Continuous surface flutter', end: 0.9, hl: ['legs'] },
      { label: 'Head steady like a cup', end: 1, hl: ['head'] },
    ],
    pose: (t: number): Pose => {
      const fl = flutter(t, 6.5, 16);
      const roll = Math.sin(t * Math.PI * 2) * 0.6;
      return {
        ...SUPINE,
        x: 330,
        y: FLOAT_Y - 2,
        angle: -90,
        roll,
        aN: [(t * 360) % 360, 10],
        aF: [((t * 360) + 180) % 360, 10],
        lN: fl.lN,
        lF: fl.lF,
      };
    },
  },

  // Drop 6: Continuous 50m Advanced Freestyle & Backstroke Medley
  6: {
    duration: 5200,
    camera: FULL_LANE,
    guide: 'coord',
    phases: [
      { label: '25m High-Elbow Freestyle', end: 0.45, hl: ['arms', 'body'] },
      { label: 'Smooth Wall Turn Transition', end: 0.58, hl: ['body', 'hips'] },
      { label: 'Streamline Push & Breakout', end: 0.72, hl: ['legs'] },
      { label: '25m Advanced Backstroke', end: 1, hl: ['armN', 'armF'] },
    ],
    pose: (t: number): Pose => {
      const fl = flutter(t, 6, 14);
      if (t < 0.48) {
        // Freestyle phase
        return {
          ...PRONE,
          x: lerp(240, 420, t / 0.48),
          y: FLOAT_Y,
          angle: 90,
          aN: freeArm(t * 5),
          aF: freeArm(t * 5 + 0.5),
          lN: fl.lN,
          lF: fl.lF,
        };
      } else if (t < 0.6) {
        // Wall turn pivot
        const turnT = (t - 0.48) / 0.12;
        return {
          ...PRONE,
          x: 430 - Math.sin(turnT * Math.PI) * 15,
          y: FLOAT_Y + 10,
          angle: lerp(90, -90, turnT),
          aN: [160, 40],
          aF: [160, 40],
          lN: [lerp(0, 90, turnT), 20],
          lF: [lerp(0, 90, turnT), 20],
        };
      } else {
        // Backstroke phase
        const backT = (t - 0.6) / 0.4;
        return {
          ...SUPINE,
          x: lerp(420, 230, backT),
          y: FLOAT_Y - 2,
          angle: -90,
          aN: [(backT * 360 * 2) % 360, 8],
          aF: [((backT * 360 * 2) + 180) % 360, 8],
          lN: fl.lN,
          lF: fl.lF,
        };
      }
    },
  },

  // ═══════════════════════════════════════════════════════════════
  // POND LEVEL 2 — ADVANCED STROKES + BREASTSTROKE KICK (DROPS 7–12)
  // ═══════════════════════════════════════════════════════════════

  // Drop 7: Advanced 50m Freestyle Distance & Stroke Count Efficiency
  7: {
    duration: 4400,
    camera: FULL_LANE,
    guide: 'streamline',
    phases: [
      { label: 'Long forward reach', end: 0.3, hl: ['armN'] },
      { label: 'Deep hold & catch', end: 0.6, hl: ['armN', 'body'] },
      { label: 'Long streamline glide', end: 1, hl: ['body', 'legs'] },
    ],
    pose: (t: number): Pose => {
      const fl = flutter(t, 5, 12);
      return {
        ...PRONE,
        x: 330,
        y: FLOAT_Y,
        angle: 90,
        roll: Math.sin(t * Math.PI * 2) * 0.4,
        aN: freeArm(t * 1.5),
        aF: freeArm(t * 1.5 + 0.5),
        lN: fl.lN,
        lF: fl.lF,
      };
    },
  },

  // Drop 8: Advanced Backstroke Deep Water Wall Push-Off & Glide
  8: {
    duration: 4600,
    camera: BACKSTROKE_CAM,
    guide: 'streamline',
    phases: [
      { label: 'Feet on wall, arms in streamline', end: 0.25, hl: ['arms', 'legs'] },
      { label: 'Explosive horizontal push', end: 0.5, hl: ['legs'] },
      { label: 'Underwater back glide', end: 0.75, hl: ['body'] },
      { label: 'Breakout into backstroke', end: 1, hl: ['armN', 'armF'] },
    ],
    pose: keys({ ...SUPINE, x: 138, y: POND_SURFACE + 14, angle: 90, facing: -1, aN: [180, 0], aF: [180, 0], lN: [90, -80], lF: [90, -80] }, [
      [0, {}],
      [0.25, { lN: [85, -75], lF: [85, -75] }],
      [0.45, { x: 260, y: POND_SURFACE + 8, lN: [0, 0], lF: [0, 0] }],
      [0.72, { x: 380, y: POND_SURFACE + 2 }],
      [1, { x: 430, aN: [120, 10], aF: [300, 10], lN: [15, 0], lF: [-15, 0] }],
    ]),
  },

  // Drop 9: Pool-Wall Breaststroke Whip Kick Mechanics
  9: {
    duration: 4200,
    camera: { name: 'Wall whip-kick view', z: 1.55, cx: 205, cy: 225 },
    guide: 'kick',
    phases: [
      { label: 'Wall setup & alignment', end: 0.2, hl: ['arms', 'body'] },
      { label: 'Heel recovery (up)', end: 0.45, hl: ['legs', 'legN'] },
      { label: 'Foot catch (out)', end: 0.65, hl: ['legs'] },
      { label: 'Whip, snap & glide', end: 1, hl: ['legs'] },
    ],
    pose: (t: number): Pose => {
      const cycle = t % 1;
      let lN: [number, number] = [0, 0];
      let lF: [number, number] = [0, 0];
      if (cycle < 0.2) {
        // 1. Wall Setup & Body Alignment — flat on stomach, legs extended
        lN = [0, 0];
        lF = [0, 0];
      } else if (cycle < 0.45) {
        // 2. Heel Recovery (Up) — thighs stay high, heels draw smoothly up toward glutes
        const k = smooth((cycle - 0.2) / 0.25);
        lN = [lerp(0, 18, k), lerp(0, -115, k)];
        lF = [lerp(0, 12, k), lerp(0, -110, k)];
      } else if (cycle < 0.65) {
        // 3. Foot Catch / Dorsiflexion (Out) — rotate feet outward to catch water
        const k = smooth((cycle - 0.45) / 0.2);
        lN = [lerp(18, 28, k), lerp(-115, -92, k)];
        lF = [lerp(12, 22, k), lerp(-110, -88, k)];
      } else if (cycle < 0.85) {
        // 4. Whip & Snap (Around & Together) — accelerating circular sweep to straight streamline
        const k = smooth((cycle - 0.65) / 0.2);
        lN = [lerp(28, 2, k), lerp(-92, 0, k)];
        lF = [lerp(22, -2, k), lerp(-88, 0, k)];
      } else {
        // Hold narrow streamline glide (1–2s feel)
        lN = [0, 0];
        lF = [0, 0];
      }
      return {
        ...PRONE,
        x: 164,
        y: POND_SURFACE + 4,
        angle: -90,
        facing: -1,
        head: -4,
        aN: [165, 10], // Hands gripping pool wall edge
        aF: [168, 8],
        lN,
        lF,
        bubbles: cycle > 0.62 && cycle < 0.85 ? 0.35 : 0.08,
      };
    },
  },

  // Drop 10: Supported Breaststroke Kick with Board (15m)
  10: {
    duration: 4600,
    camera: { name: 'Board whip-kick & glide view', z: 1.5, cx: 290, cy: 228 },
    guide: 'kick',
    phases: [
      { label: 'Wall push-off & flat board grip', end: 0.22, hl: ['arms', 'body'] },
      { label: 'Heel recovery (up, narrow knees)', end: 0.45, hl: ['legs'] },
      { label: 'Whip kick snap together', end: 0.72, hl: ['legs'] },
      { label: 'Streamline glide & chin breath', end: 1, hl: ['head', 'body'] },
    ],
    pose: (t: number): Pose => {
      const cycle = t % 1;
      let x = 160;
      let y = POND_SURFACE + 4;
      let head = 0;
      let mouth = 0;
      let lN: [number, number] = [0, 0];
      let lF: [number, number] = [0, 0];
      if (cycle < 0.22) {
        // 1. Wall push-off & flat board grip, face submerged looking down
        const k = smooth(cycle / 0.22);
        x = lerp(155, 240, k);
      } else if (cycle < 0.45) {
        // 2. Body alignment & Heel recovery (up)
        const k = smooth((cycle - 0.22) / 0.23);
        x = lerp(240, 265, k);
        lN = [lerp(0, 18, k), lerp(0, -115, k)];
        lF = [lerp(0, 12, k), lerp(0, -110, k)];
      } else if (cycle < 0.72) {
        // 3. Foot catch (out) -> Whip kick snap together & surge forward
        const sub = (cycle - 0.45) / 0.27;
        if (sub < 0.4) {
          const k = smooth(sub / 0.4);
          x = lerp(265, 278, k);
          lN = [lerp(18, 28, k), lerp(-115, -92, k)];
          lF = [lerp(12, 22, k), lerp(-110, -88, k)];
        } else {
          const k = smooth((sub - 0.4) / 0.6);
          x = lerp(278, 365, k);
          lN = [lerp(28, 0, k), lerp(-92, 0, k)];
          lF = [lerp(22, 0, k), lerp(-88, 0, k)];
        }
      } else {
        // 4. Glide & Breathe (lift chin slightly to inhale, then face back down)
        const sub = (cycle - 0.72) / 0.28;
        x = lerp(365, 420, smooth(sub));
        const breath = Math.sin(sub * Math.PI);
        y = POND_SURFACE + 4 - breath * 5;
        head = -breath * 22;
        mouth = breath > 0.45 ? 0.9 : 0;
      }
      return {
        ...PRONE,
        x,
        y,
        angle: 90,
        head,
        mouth,
        aN: [178, 4], // Hands holding front edge of kickboard flat at surface
        aF: [178, 4],
        lN,
        lF,
        bubbles: cycle < 0.72 ? 0.25 : 0,
      };
    },
  },

  // Drop 11: Hands-at-Side Breaststroke Kick on Front & Back
  11: {
    duration: 4000,
    camera: FULL_LANE,
    guide: 'align',
    phases: [
      { label: 'Hands streamlined at sides', end: 0.25, hl: ['arms'] },
      { label: 'Heels recover under water', end: 0.5, hl: ['legs'] },
      { label: 'Symmetrical whip snap', end: 0.75, hl: ['legs'] },
      { label: 'Horizontal hip lift & glide', end: 1, hl: ['hips', 'legs'] },
    ],
    pose: (t: number): Pose => {
      const cycle = t % 1;
      let knee = 0;
      if (cycle < 0.3) knee = lerp(0, 75, cycle / 0.3);
      else if (cycle < 0.65) knee = lerp(75, 0, (cycle - 0.3) / 0.35);
      return {
        ...PRONE,
        x: 330,
        y: FLOAT_Y + (cycle > 0.6 ? -3 : 0),
        angle: 90,
        aN: [15, 5], // Hands at sides
        aF: [15, 5],
        lN: [knee, -knee * 0.3],
        lF: [knee, -knee * 0.3],
      };
    },
  },

  // Drop 12: Combined Stroke Circuit: 25m Freestyle + 25m Breaststroke Kick
  12: {
    duration: 5200,
    camera: FULL_LANE,
    guide: 'coord',
    phases: [
      { label: '25m Advanced Freestyle', end: 0.48, hl: ['arms', 'legs'] },
      { label: 'Wall touch & push-off', end: 0.6, hl: ['hips'] },
      { label: '25m Breaststroke Kick Glide', end: 1, hl: ['legs'] },
    ],
    pose: (t: number): Pose => {
      if (t < 0.48) {
        // Freestyle
        const fl = flutter(t, 6, 14);
        return {
          ...PRONE,
          x: lerp(240, 420, t / 0.48),
          y: FLOAT_Y,
          angle: 90,
          aN: freeArm(t * 5),
          aF: freeArm(t * 5 + 0.5),
          lN: fl.lN,
          lF: fl.lF,
        };
      } else {
        // Breaststroke kick glide
        const bT = (t - 0.48) / 0.52;
        const kickCycle = (bT * 3) % 1;
        let knee = 0;
        if (kickCycle < 0.35) knee = lerp(0, 75, kickCycle / 0.35);
        else if (kickCycle < 0.7) knee = lerp(75, 0, (kickCycle - 0.35) / 0.35);
        return {
          ...PRONE,
          x: lerp(420, 240, bT),
          y: FLOAT_Y,
          angle: 90,
          facing: -1,
          aN: [180, 5], // Streamline forward
          aF: [180, 5],
          lN: [knee, -knee * 0.3],
          lF: [knee, -knee * 0.3],
        };
      }
    },
  },

  // ═══════════════════════════════════════════════════════════════
  // POND LEVEL 3 — ADVANCED STROKES + BREASTSTROKE BASICS + BUTTERFLY KICK (DROPS 13–18)
  // ═══════════════════════════════════════════════════════════════

  // Drop 13: Advanced Freestyle Bilateral 75m Continuous Endurance
  13: {
    duration: 4800,
    camera: FULL_LANE,
    guide: 'breath',
    phases: [
      { label: 'Rhythmic stroke pacing', end: 0.3, hl: ['armN'] },
      { label: 'Bilateral side breathing', end: 0.6, hl: ['head'] },
      { label: 'Strong continuous stamina', end: 1, hl: ['body', 'legs'] },
    ],
    pose: (t: number): Pose => {
      const fl = flutter(t, 6, 14);
      const breathe = (t * 3) % 1 > 0.75;
      return {
        ...PRONE,
        x: 330,
        y: FLOAT_Y,
        angle: 90,
        roll: Math.sin(t * Math.PI * 3) * 0.5,
        head: breathe ? 15 : 0,
        mouth: breathe ? 0.7 : 0,
        aN: freeArm(t * 3),
        aF: freeArm(t * 3 + 0.5),
        lN: fl.lN,
        lF: fl.lF,
      };
    },
  },

  // Drop 14: Advanced Backstroke 50m Speed & Continuous Stroke Tempo
  14: {
    duration: 3800,
    camera: BACKSTROKE_CAM,
    guide: 'backarm',
    phases: [
      { label: 'Continuous windmill cadence', end: 0.35, hl: ['armN', 'armF'] },
      { label: 'Strong hip catch power', end: 0.7, hl: ['body'] },
      { label: 'High boiling kick speed', end: 1, hl: ['legs'] },
    ],
    pose: (t: number): Pose => {
      const fl = flutter(t, 7, 18);
      return {
        ...SUPINE,
        x: 330,
        y: FLOAT_Y - 3,
        angle: -90,
        roll: Math.sin(t * Math.PI * 3) * 0.5,
        aN: [(t * 360 * 1.5) % 360, 5],
        aF: [((t * 360 * 1.5) + 180) % 360, 5],
        lN: fl.lN,
        lF: fl.lF,
      };
    },
  },

  // Drop 15: Breaststroke Basic Arm Pull & Head Lift Timing
  15: {
    duration: 3600,
    camera: CLOSE_CATCH,
    guide: 'arm',
    phases: [
      { label: 'Outsweep: Press palms outward', end: 0.28, hl: ['arms'] },
      { label: 'Insweep: Hands sweep under chin', end: 0.55, hl: ['arms', 'head'] },
      { label: 'Breathe: Chin lifts forward', end: 0.75, hl: ['head'] },
      { label: 'Shoot hands forward into glide', end: 1, hl: ['arms'] },
    ],
    pose: (t: number): Pose => {
      const cycle = t % 1;
      let armAngle = 180;
      let armBend = 0;
      let headLift = 0;
      let mouth = 0;
      if (cycle < 0.28) {
        // Outsweep
        armAngle = lerp(180, 130, cycle / 0.28);
        armBend = lerp(0, 35, cycle / 0.28);
      } else if (cycle < 0.55) {
        // Insweep under chin
        const p = (cycle - 0.28) / 0.27;
        armAngle = lerp(130, 80, p);
        armBend = lerp(35, 90, p);
        headLift = lerp(0, 22, p);
        mouth = p > 0.5 ? 0.7 : 0;
      } else if (cycle < 0.75) {
        // Shoot forward
        const p = (cycle - 0.55) / 0.2;
        armAngle = lerp(80, 180, p);
        armBend = lerp(90, 0, p);
        headLift = lerp(22, 0, p);
      } else {
        // Glide
        armAngle = 180;
        armBend = 0;
        headLift = 0;
      }
      return {
        ...PRONE,
        x: 330,
        y: FLOAT_Y - headLift * 0.2,
        angle: 90 - headLift * 0.4,
        head: headLift,
        mouth,
        aN: [armAngle, armBend],
        aF: [armAngle, armBend],
        lN: [0, 0],
        lF: [0, 0],
      };
    },
  },

  // Drop 16: Basic Breaststroke Coordination (Pull, Breathe, Kick, Glide)
  16: {
    duration: 4000,
    camera: FULL_LANE,
    guide: 'coord',
    phases: [
      { label: '1. PULL & BREATHE: Hands sweep to chin', end: 0.32, hl: ['arms', 'head'] },
      { label: '2. SHOOT & KICK: Hands extend as legs whip', end: 0.65, hl: ['arms', 'legs'] },
      { label: '3. GLIDE: Streamlined momentum', end: 1, hl: ['body', 'legs'] },
    ],
    pose: (t: number): Pose => {
      const cycle = t % 1;
      let armAngle = 180;
      let armBend = 0;
      let headLift = 0;
      let knee = 0;
      if (cycle < 0.32) {
        // Phase 1: Pull and Breathe (legs trail straight)
        const p = cycle / 0.32;
        armAngle = lerp(180, 85, p);
        armBend = lerp(0, 85, p);
        headLift = lerp(0, 24, p);
        knee = 0;
      } else if (cycle < 0.65) {
        // Phase 2: Shoot and Kick (arms shoot straight, legs whip snap)
        const p = (cycle - 0.32) / 0.33;
        armAngle = lerp(85, 180, p);
        armBend = lerp(85, 0, p);
        headLift = lerp(24, 0, p);
        knee = p < 0.5 ? lerp(0, 80, p * 2) : lerp(80, 0, (p - 0.5) * 2);
      } else {
        // Phase 3: Pure horizontal glide
        armAngle = 180;
        armBend = 0;
        headLift = 0;
        knee = 0;
      }
      return {
        ...PRONE,
        x: 330,
        y: FLOAT_Y - headLift * 0.25,
        angle: 90 - headLift * 0.3,
        head: headLift,
        mouth: headLift > 15 ? 0.7 : 0,
        aN: [armAngle, armBend],
        aF: [armAngle, armBend],
        lN: [knee, -knee * 0.35],
        lF: [knee, -knee * 0.35],
      };
    },
  },

  // Drop 17: Butterfly Dolphin Kick Introduction (Pool Wall & Kickboard)
  17: {
    duration: 3200,
    camera: DOLPHIN_CAM,
    guide: 'kick',
    phases: [
      { label: 'Chest presses down, hips rise', end: 0.35, hl: ['body', 'hips'] },
      { label: 'Hips drive down, wave travels', end: 0.7, hl: ['hips', 'legs'] },
      { label: 'Feet whip together as one flipper', end: 1, hl: ['legs'] },
    ],
    pose: (t: number): Pose => {
      // Fluid sinusoidal dolphin undulation from chest to toes
      const wave = Math.sin(t * Math.PI * 4);
      const kneeWave = Math.sin((t * Math.PI * 4) - 0.8) * 35;
      return {
        ...PRONE,
        x: 330,
        y: FLOAT_Y + wave * 5,
        angle: 90 + wave * 8,
        head: -wave * 6,
        aN: [180, 5],
        aF: [180, 5],
        lN: [Math.max(0, kneeWave), -kneeWave * 0.4],
        lF: [Math.max(0, kneeWave), -kneeWave * 0.4], // Legs move synchronously
      };
    },
  },

  // Drop 18: Streamlined Underwater Dolphin Kick & Multi-Stroke Graduation
  18: {
    duration: 5600,
    camera: FULL_LANE,
    guide: 'coord',
    phases: [
      { label: 'Tight Underwater Dolphin Kicks', end: 0.35, hl: ['legs', 'body'] },
      { label: 'Advanced Freestyle Breakout', end: 0.65, hl: ['arms', 'legs'] },
      { label: 'Coordinated Breaststroke Finish', end: 1, hl: ['arms', 'legs'] },
    ],
    pose: (t: number): Pose => {
      if (t < 0.35) {
        // Underwater dolphin streamline
        const wave = Math.sin(t * Math.PI * 8);
        return {
          ...PRONE,
          x: lerp(200, 340, t / 0.35),
          y: FLOAT_Y + 12 + wave * 4,
          angle: 90 + wave * 6,
          aN: [180, 0],
          aF: [180, 0],
          lN: [Math.max(0, wave * 30), -wave * 12],
          lF: [Math.max(0, wave * 30), -wave * 12],
        };
      } else if (t < 0.7) {
        // Freestyle breakout
        const fT = (t - 0.35) / 0.35;
        const fl = flutter(t, 6, 14);
        return {
          ...PRONE,
          x: lerp(340, 420, fT),
          y: FLOAT_Y,
          angle: 90,
          aN: freeArm(fT * 4),
          aF: freeArm(fT * 4 + 0.5),
          lN: fl.lN,
          lF: fl.lF,
        };
      } else {
        // Coordinated breaststroke
        const bT = (t - 0.7) / 0.3;
        const cycle = (bT * 2) % 1;
        let knee = 0;
        let headLift = 0;
        if (cycle < 0.5) {
          headLift = Math.sin(cycle * Math.PI) * 20;
          knee = 0;
        } else {
          knee = Math.sin((cycle - 0.5) * Math.PI * 2) * 65;
        }
        return {
          ...PRONE,
          x: lerp(420, 470, bT),
          y: FLOAT_Y,
          angle: 90 - headLift * 0.3,
          head: headLift,
          aN: cycle < 0.5 ? [100, 70] : [180, 0],
          aF: cycle < 0.5 ? [100, 70] : [180, 0],
          lN: [knee, -knee * 0.3],
          lF: [knee, -knee * 0.3],
        };
      }
    },
  },
};

export function getPondAnim(skillId: number): PondAnim {
  return POND_ANIMS[skillId] || POND_ANIMS[1];
}
