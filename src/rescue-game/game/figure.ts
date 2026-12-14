export const NAVY = '#0b2545';
export interface P { x: number; y: number }
export interface Limb { a: number; b: number }
export interface Pose {
  rot: number;
  facing: 1 | -1;
  bend: number;
  head: number;
  armF: Limb;
  armB: Limb;
  legF: Limb;
  legB: Limb;
  eyes?: 'open' | 'closed';
  mouth?: 'smile' | 'open' | 'o' | 'flat';
}
export interface Look {
  color: string;
  dark: string;
  accent: string;
  hat: 'cap' | 'goggles' | 'pony' | 'band' | 'none';
  whistle?: boolean;
}
export interface Joints {
  hip: P;
  neck: P;
  head: P;
  handF: P;
  handB: P;
  footF: P;
  footB: P;
  mouth: P;
  nose: P;
  headR: number;
}

const LT = 34, UA = 17, FA = 16, TH = 20, SH = 20, HR = 12;
const L = (a: number, b = 0): Limb => ({ a, b });
const legV = (l: Limb) => TH * Math.cos(l.a) + SH * Math.cos(l.a + l.b);

export function basePose(f: 1 | -1 = 1): Pose {
  return { rot: 0, facing: f, bend: 0, head: 0, armF: L(0.1, 0.2), armB: L(-0.1, 0.2), legF: L(0), legB: L(0), eyes: 'open', mouth: 'smile' };
}

/* ---------- pose library ---------- */
export function poseIdle(t: number, f: 1 | -1): Pose {
  const p = basePose(f);
  const br = Math.sin(t * 2.4) * 0.05;
  p.armF = L(0.1 + br, 0.2);
  p.armB = L(-0.12 - br, 0.2);
  return p;
}
export function poseWalk(t: number, f: 1 | -1, speed = 1): Pose {
  const p = basePose(f);
  const ph = t * 10 * speed;
  const s = Math.sin(ph), c = Math.cos(ph);
  p.bend = 0.07;
  p.legF = L(s * 0.68, -Math.max(0, c) * 0.9);
  p.legB = L(-s * 0.68, -Math.max(0, -c) * 0.9);
  p.armF = L(-s * 0.75, 0.5);
  p.armB = L(s * 0.75, 0.5);
  return p;
}
export function poseJump(f: 1 | -1, rising = true): Pose {
  const p = basePose(f);
  p.armF = L(2.5, 0.2);
  p.armB = L(2.2, 0.2);
  p.legF = L(rising ? 0.9 : 0.5, -1.3);
  p.legB = L(rising ? -0.3 : 0.1, -0.9);
  p.mouth = 'open';
  return p;
}
export function poseCrouch(f: 1 | -1, lean = 0.3): Pose {
  const p = basePose(f);
  p.bend = lean;
  p.legF = L(1.15, -2.1);
  p.legB = L(0.9, -1.9);
  p.armF = L(1.35, 0.1);
  p.armB = L(1.25, 0.1);
  return p;
}
export function poseCarry(t: number, f: 1 | -1, moving: boolean): Pose {
  const p = moving ? poseWalk(t, f, 0.8) : poseIdle(t, f);
  p.armF = L(1.25, 0.1);
  p.armB = L(1.05, 0.2);
  return p;
}
export function poseThrowWind(f: 1 | -1, charge: number): Pose {
  const p = basePose(f);
  p.bend = -0.1 - charge * 0.25;
  p.armF = L(-1.2 - charge * 1.2, -0.3);
  p.armB = L(1.5, 0.1);
  p.legF = L(0.35, -0.2);
  p.legB = L(-0.4, -0.1);
  return p;
}
export function poseThrowRelease(f: 1 | -1, k: number): Pose {
  const p = basePose(f);
  p.bend = 0.35 * k;
  p.armF = L(-1.5 + k * 4.1, 0.1);
  p.armB = L(1.2, 0.2);
  p.legF = L(0.7, -0.4);
  p.legB = L(-0.6, -0.2);
  return p;
}
export function poseSwim(t: number, f: 1 | -1, speed = 1): Pose {
  const p = basePose(f);
  p.rot = f * (Math.PI / 2);
  const ph = t * 5.5 * speed;
  p.armF = L(ph, 0.25);
  p.armB = L(ph + Math.PI, 0.25);
  p.legF = L(0.15 * Math.sin(t * 14 * speed), 0.15);
  p.legB = L(-0.15 * Math.sin(t * 14 * speed), 0.15);
  p.mouth = 'flat';
  return p;
}
export function poseTread(t: number, f: 1 | -1, intensity = 0.5): Pose {
  const p = basePose(f);
  const w = 3 + intensity * 7;
  p.armF = L(0.9 + 0.35 * intensity * Math.sin(t * w), 0.4);
  p.armB = L(-0.6 - 0.35 * intensity * Math.sin(t * w + 1), 0.4);
  p.legF = L(0.55 + 0.5 * intensity * Math.sin(t * w * 1.3), -0.9);
  p.legB = L(-0.1 + 0.5 * intensity * Math.sin(t * w * 1.3 + Math.PI), -0.9);
  return p;
}
export function posePanic(t: number, f: 1 | -1): Pose {
  const p = basePose(f);
  p.rot = Math.sin(t * 3) * 0.12;
  p.armF = L(2.6 + 0.6 * Math.sin(t * 9), 0.5 * Math.sin(t * 9 + 1));
  p.armB = L(-2.5 + 0.6 * Math.sin(t * 9 + 2), 0.5 * Math.sin(t * 9 + 3));
  p.legF = L(0.6 + 0.6 * Math.sin(t * 11), -1);
  p.legB = L(-0.2 + 0.6 * Math.sin(t * 11 + 2), -1);
  p.mouth = 'open';
  return p;
}
export function poseWave(t: number, f: 1 | -1): Pose {
  const p = basePose(f);
  p.armF = L(2.85 + 0.35 * Math.sin(t * 8), 0.35 * Math.sin(t * 8 + 1));
  p.armB = L(-0.15, 0.2);
  p.mouth = 'open';
  return p;
}
export function posePoint(f: 1 | -1, t = 0): Pose {
  const p = basePose(f);
  p.armF = L(1.5 + Math.sin(t * 6) * 0.05, 0);
  p.armB = L(-0.12, 0.2);
  p.mouth = 'open';
  return p;
}
export function poseSit(t: number, f: 1 | -1, kick = true): Pose {
  const p = basePose(f);
  const k = kick ? Math.sin(t * 3) * 0.12 : 0;
  p.legF = L(1.5, -1.5 + k);
  p.legB = L(1.45, -1.45 - k);
  p.armF = L(0.35, 0.1);
  p.armB = L(0.15, 0.1);
  return p;
}
export function poseClimb(f: 1 | -1, ph: number): Pose {
  const p = basePose(f);
  const s = Math.sin(ph * Math.PI * 2);
  p.armF = L(2.75 + s * 0.2, 0);
  p.armB = L(2.65 - s * 0.2, 0);
  p.legF = L(0.95 * Math.max(0, s) + 0.1, -1.0 * Math.max(0, s));
  p.legB = L(0.95 * Math.max(0, -s) + 0.1, -1.0 * Math.max(0, -s));
  p.bend = 0.12;
  return p;
}
export function poseHang(f: 1 | -1, t = 0): Pose {
  const p = basePose(f);
  p.armF = L(2.85, 0);
  p.armB = L(2.7, 0);
  p.legF = L(0.25 + Math.sin(t * 2) * 0.08, -0.4);
  p.legB = L(-0.1 + Math.sin(t * 2 + 1) * 0.08, -0.3);
  return p;
}
export function poseFloat2D(t: number, f: 1 | -1, calm = true): Pose {
  const p = basePose(f);
  p.rot = f * -Math.PI / 2;
  const s = Math.sin(t * 1.1) * 0.05;
  p.armF = L(0.75 + s, 0.1);
  p.armB = L(0.55 - s, 0.1);
  p.legF = L(0.06, 0.04);
  p.legB = L(-0.04, 0.04);
  p.head = 0.15;
  p.eyes = calm ? 'closed' : 'open';
  return p;
}

/* ---------- drawing ---------- */
export function drawFigure(
  ctx: CanvasRenderingContext2D,
  pose: Pose,
  look: Look,
  x: number,
  y: number,
  o: { anchor?: 'feet' | 'hip'; scale?: number; alpha?: number } = {},
): Joints {
  const s = o.scale ?? 1;
  let hx = x, hy = y;
  if (o.anchor !== 'hip') hy = y - s * Math.max(legV(pose.legF), legV(pose.legB));
  const c = Math.cos(pose.rot), sn = Math.sin(pose.rot), f = pose.facing;
  const T = (lx: number, ly: number): P => ({
    x: hx + (lx * f * c - ly * sn) * s,
    y: hy + (lx * f * sn + ly * c) * s,
  });
  const neckL = { x: Math.sin(pose.bend) * LT, y: -Math.cos(pose.bend) * LT };
  const shL = { x: neckL.x * 0.92, y: neckL.y * 0.92 };
  const hd = pose.bend + pose.head;
  const headL = { x: neckL.x + Math.sin(hd) * (HR + 2), y: neckL.y - Math.cos(hd) * (HR + 2) };
  const limb = (st: P, l: Limb, l1: number, l2: number): P[] => {
    const j1 = { x: st.x + Math.sin(l.a) * l1, y: st.y + Math.cos(l.a) * l1 };
    const j2 = { x: j1.x + Math.sin(l.a + l.b) * l2, y: j1.y + Math.cos(l.a + l.b) * l2 };
    return [st, j1, j2].map((q) => T(q.x, q.y));
  };
  const hipW = T(0, 0);
  const armF = limb(shL, pose.armF, UA, FA);
  const armB = limb(shL, pose.armB, UA, FA);
  const legF = limb({ x: 0, y: 0 }, pose.legF, TH, SH);
  const legB = limb({ x: 0, y: 0 }, pose.legB, TH, SH);
  const neckW = T(neckL.x, neckL.y);
  const headW = T(headL.x, headL.y);

  ctx.save();
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const stroke = (pts: P[], col: string, w: number) => {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.strokeStyle = NAVY;
    ctx.lineWidth = (w + 4.5) * s;
    ctx.stroke();
    ctx.strokeStyle = col;
    ctx.lineWidth = w * s;
    ctx.stroke();
  };
  stroke(armB, look.dark, 5.5);
  stroke(legB, look.dark, 6);
  stroke([hipW, neckW], look.color, 7);
  // trunks
  ctx.save();
  ctx.translate(hipW.x, hipW.y);
  ctx.rotate(pose.rot);
  ctx.scale(f * s, s);
  ctx.rotate(pose.bend);
  ctx.beginPath();
  ctx.roundRect(-8, -5, 16, 13, 4);
  ctx.fillStyle = look.accent;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = NAVY;
  ctx.stroke();
  if (look.whistle) {
    ctx.beginPath();
    ctx.moveTo(-1, -LT + 2);
    ctx.lineTo(4, -LT * 0.55);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(4, -LT * 0.55 + 2, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#ffeb3b';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();
  stroke(legF, look.color, 6.5);
  // head
  ctx.save();
  ctx.translate(headW.x, headW.y);
  ctx.rotate(pose.rot);
  ctx.scale(f * s, s);
  ctx.rotate(hd);
  drawHead(ctx, pose, look);
  ctx.restore();
  stroke(armF, look.color, 5.5);
  // hands
  for (const a of [armB, armF]) {
    const h = a[2];
    ctx.beginPath();
    ctx.arc(h.x, h.y, 3.2 * s, 0, Math.PI * 2);
    ctx.fillStyle = '#fff3d6';
    ctx.fill();
    ctx.lineWidth = 1.8 * s;
    ctx.strokeStyle = NAVY;
    ctx.stroke();
  }
  ctx.restore();

  const hr = Math.cos(hd), hs = Math.sin(hd);
  const rotLocal = (lx: number, ly: number) => T(headL.x + lx * hr - ly * hs, headL.y + lx * hs + ly * hr);
  return {
    hip: hipW, neck: neckW, head: headW,
    handF: armF[2], handB: armB[2], footF: legF[2], footB: legB[2],
    mouth: rotLocal(7, 5.5), nose: rotLocal(HR + 3, 0.5), headR: HR * s,
  };
}

function drawHead(ctx: CanvasRenderingContext2D, pose: Pose, look: Look) {
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = NAVY;
  ctx.beginPath();
  ctx.arc(0, 0, HR, 0, Math.PI * 2);
  ctx.fillStyle = '#fff3d6';
  ctx.fill();
  ctx.stroke();
  // hair / hats (behind face details)
  if (look.hat === 'cap') {
    ctx.beginPath();
    ctx.arc(0, 0, HR + 0.5, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = look.color;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(HR * 0.2, -5, HR + 6, 4, 2);
    ctx.fillStyle = look.accent;
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.stroke();
  } else if (look.hat === 'goggles') {
    ctx.beginPath();
    ctx.moveTo(-HR + 1, -3);
    ctx.lineTo(HR - 1, -3);
    ctx.lineWidth = 3;
    ctx.strokeStyle = look.accent;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(4, -3, 4.4, 0, Math.PI * 2);
    ctx.fillStyle = '#b3e5fc';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = NAVY;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-HR - 1, -8, 0.1, 0, 1);
    ctx.stroke();
  } else if (look.hat === 'pony') {
    ctx.beginPath();
    ctx.arc(0, 0, HR + 0.5, Math.PI * 1.05, Math.PI * 1.95);
    ctx.closePath();
    ctx.fillStyle = look.dark;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-HR + 1, -6);
    ctx.quadraticCurveTo(-HR - 12, -9, -HR - 9, 6);
    ctx.lineWidth = 6;
    ctx.strokeStyle = NAVY;
    ctx.stroke();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = look.dark;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-HR + 0.5, -6, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = look.accent;
    ctx.fill();
  } else if (look.hat === 'band') {
    ctx.beginPath();
    ctx.arc(0, 0, HR + 0.5, Math.PI * 1.1, Math.PI * 1.9);
    ctx.closePath();
    ctx.fillStyle = look.dark;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-HR, -7, HR * 2, 4.5, 2);
    ctx.fillStyle = look.accent;
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
  // face (looks toward +x)
  ctx.strokeStyle = NAVY;
  if (pose.eyes === 'closed') {
    ctx.beginPath();
    ctx.moveTo(3, -1.5);
    ctx.lineTo(7.5, -1.5);
    ctx.lineWidth = 1.8;
    ctx.stroke();
  } else if (look.hat !== 'goggles') {
    ctx.beginPath();
    ctx.arc(5.2, -1.6, 1.7, 0, Math.PI * 2);
    ctx.fillStyle = NAVY;
    ctx.fill();
  }
  // nose
  ctx.beginPath();
  ctx.moveTo(HR - 1, -1.8);
  ctx.lineTo(HR + 3, 1);
  ctx.lineTo(HR - 1.5, 2.2);
  ctx.fillStyle = '#ffd8a8';
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // mouth
  ctx.beginPath();
  const m = pose.mouth ?? 'smile';
  if (m === 'smile') ctx.arc(6, 3.8, 3, 0.15, Math.PI * 0.8);
  else if (m === 'open') ctx.ellipse(6.6, 6, 2.4, 3, 0, 0, Math.PI * 2);
  else if (m === 'o') ctx.ellipse(6.4, 6, 1.8, 2.2, 0, 0, Math.PI * 2);
  else {
    ctx.moveTo(4.5, 6);
    ctx.lineTo(8.5, 6);
  }
  if (m === 'open' || m === 'o') {
    ctx.fillStyle = '#7b1e1e';
    ctx.fill();
  }
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

/* ---------- 3D back-float figure with camera yaw ---------- */
export interface F3Result {
  head: P;
  arms: P;
  body: P;
  legs: P;
  waterline: P;
  mouth: P;
}

type V3 = [number, number, number];

export function drawFloat3D(
  ctx: CanvasRenderingContext2D,
  o: { cx: number; cy: number; p: number; yaw: number; look: Look; t: number; S: number; sel: number },
): F3Result {
  const { cx, cy, p, yaw, look, S } = o;
  const k = 0.24;
  const phi = p * Math.PI / 2;
  const h: V3 = [-Math.sin(phi), Math.cos(phi), 0];
  const fdir: V3 = [Math.cos(phi), Math.sin(phi), 0];
  const bob = Math.sin(o.t * 1.4) * 0.8 * p;
  const hipY = -34 + 27 * p + bob;
  const H: V3 = [0, hipY, 0];
  const add = (a: V3, b: V3, m = 1): V3 => [a[0] + b[0] * m, a[1] + b[1] * m, a[2] + b[2] * m];
  const cy2 = Math.cos(yaw), sy2 = Math.sin(yaw);
  const proj = (v: V3): P & { z: number } => {
    const x = v[0] * cy2 + v[2] * sy2;
    const z = -v[0] * sy2 + v[2] * cy2;
    return { x: cx + x * S, y: cy - v[1] * S + z * S * k, z };
  };
  const neck = add(H, h, 34);
  const headC = add(H, h, 34 + 14);
  const spread = 0.15 + p * 1.05;
  const legSp = 0.1 + p * 0.1;
  const shoulder = (side: number): V3 => add(add(H, h, 31), [0, 0, 1], side * 4);
  const armEnd = (side: number): V3 => {
    const d: V3 = [-h[0] * Math.cos(spread), -h[1] * Math.cos(spread) - 0.08 * p, side * Math.sin(spread)];
    return add(shoulder(side), d, 34);
  };
  const legEnd = (side: number): V3 => {
    const d: V3 = [-h[0] * Math.cos(legSp), -h[1] * Math.cos(legSp) - 0.1 * p, side * Math.sin(legSp)];
    return add(add(H, [0, 0, 1], side * 3), d, 40);
  };
  type Seg = { z: number; draw: () => void };
  const segs: Seg[] = [];
  const poly = (pts: V3[], col: string, w: number) => {
    const pp = pts.map(proj);
    segs.push({
      z: pp.reduce((a, q) => a + q.z, 0) / pp.length,
      draw: () => {
        ctx.beginPath();
        ctx.moveTo(pp[0].x, pp[0].y);
        for (let i = 1; i < pp.length; i++) ctx.lineTo(pp[i].x, pp[i].y);
        ctx.strokeStyle = NAVY;
        ctx.lineWidth = w * S * 0.45 + 4;
        ctx.stroke();
        ctx.strokeStyle = col;
        ctx.lineWidth = w * S * 0.45;
        ctx.stroke();
      },
    });
  };
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const side of [-1, 1]) {
    const col = side < 0 ? look.dark : look.color;
    poly([add(H, [0, 0, 1], side * 3), legEnd(side)], col, 6.5);
    poly([shoulder(side), armEnd(side)], col, 5.5);
  }
  poly([H, neck], look.color, 7.5);
  poly([add(H, h, -2), add(H, h, 6)], look.accent, 14);
  const hp = proj(headC);
  segs.push({
    z: hp.z + 0.01,
    draw: () => {
      const R = 13 * S * 0.98;
      ctx.beginPath();
      ctx.arc(hp.x, hp.y, R, 0, Math.PI * 2);
      ctx.fillStyle = '#fff3d6';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = NAVY;
      ctx.stroke();
      const fp = proj(add(headC, fdir, 13));
      const facing = fp.z - hp.z;
      // hat cap (hair cap on the back of head)
      const back = proj(add(headC, h, 9));
      ctx.beginPath();
      ctx.arc(back.x, back.y, R * 0.55, 0, Math.PI * 2);
      ctx.fillStyle = look.color;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.stroke();
      // nose bump toward face direction
      const nx = hp.x + (fp.x - hp.x) * 1.0, ny = hp.y + (fp.y - hp.y) * 1.0 - 2;
      ctx.beginPath();
      ctx.arc(nx, ny, 3.2 * S * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd8a8';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // closed eyes
      const ey = proj(add(add(headC, fdir, 10), h, 2));
      ctx.beginPath();
      ctx.moveTo(ey.x - 5, ey.y - 1);
      ctx.lineTo(ey.x + 5, ey.y - 1);
      ctx.lineWidth = 2;
      ctx.stroke();
      void facing;
    },
  });
  segs.sort((a, b) => a.z - b.z);
  segs.forEach((s) => s.draw());
  ctx.restore();

  const mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const A = proj(armEnd(1));
  const A2 = proj(armEnd(-1));
  return {
    head: { x: hp.x, y: hp.y },
    arms: A.z > A2.z ? A : A2,
    body: proj(mid(H, neck)),
    legs: proj(mid(add(H, [0, 0, 0]), legEnd(1))),
    waterline: proj([add(H, h, 20)[0], 0, 0]),
    mouth: proj(add(headC, fdir, 12)),
  };
}
