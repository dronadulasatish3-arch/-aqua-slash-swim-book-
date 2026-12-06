"use client";

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { sample, type Track } from "../lib/anim";
import { fxBus } from "../lib/fx";
import type { Engine } from "./engine";

export interface Look {
  skin: string;
  hair: string;
  hairStyle: "spiky" | "bob" | "cap";
  top: string;
  sleeve: number;
  bottom: string;
  bottomLen: number;
  eye: string;
  goggles?: boolean;
  badge?: "cross" | "stripe" | "star";
}

export const LOOKS: Record<string, Look> = {
  swimmer: { skin: "#f0b88f", hair: "#16286e", hairStyle: "spiky", top: "#1f6fe8", sleeve: 0, bottom: "#1f6fe8", bottomLen: 0.42, eye: "#1b3a8a", goggles: true, badge: "stripe" },
  bystander: { skin: "#ffdcb8", hair: "#e8742c", hairStyle: "bob", top: "#2fb36b", sleeve: 0.3, bottom: "#2e4a7a", bottomLen: 0.85, eye: "#6a3a12", badge: "star" },
  lifeguard: { skin: "#9a6240", hair: "#f2c230", hairStyle: "cap", top: "#e53935", sleeve: 0.3, bottom: "#e53935", bottomLen: 0.5, eye: "#2a1a10", badge: "cross" },
};

const geoCache = new Map<string, THREE.BufferGeometry>();
function rbox(w: number, h: number, d: number, r = 0.05) {
  const k = `${w}|${h}|${d}|${r}`;
  let g = geoCache.get(k);
  if (!g) {
    g = new RoundedBoxGeometry(w, h, d, 3, r);
    geoCache.set(k, g);
  }
  return g;
}
const matCache = new Map<string, THREE.Material>();
function std(color: string, rough = 0.6) {
  const k = `s${color}${rough}`;
  let m = matCache.get(k);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: rough });
    matCache.set(k, m);
  }
  return m;
}
function basic(color: string) {
  const k = `b${color}`;
  let m = matCache.get(k);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    matCache.set(k, m);
  }
  return m;
}
const circ = new THREE.CircleGeometry(1, 24);
const DEF = { vis: 1, eyeS: 1, smile: 0.6, tubeMode: 0 };
const V = new THREE.Vector3();
const V2 = new THREE.Vector3();

function Hair({ look }: { look: Look }) {
  const c = look.hair;
  if (look.hairStyle === "spiky") {
    return (
      <group position={[0, 0.27, 0]}>
        <mesh geometry={rbox(0.56, 0.14, 0.56, 0.04)} position={[0, 0.2, 0]} material={std(c, 0.7)} />
        <mesh geometry={rbox(0.56, 0.12, 0.1, 0.03)} position={[0, 0.13, 0.25]} material={std(c, 0.7)} />
        <mesh geometry={rbox(0.1, 0.3, 0.5, 0.03)} position={[0.27, 0.05, 0]} material={std(c, 0.7)} />
        <mesh geometry={rbox(0.1, 0.3, 0.5, 0.03)} position={[-0.27, 0.05, 0]} material={std(c, 0.7)} />
        <mesh geometry={rbox(0.56, 0.4, 0.1, 0.03)} position={[0, 0.0, -0.26]} material={std(c, 0.7)} />
        {[-0.2, -0.07, 0.07, 0.2].map((x, i) => (
          <mesh key={i} position={[x, 0.36, i % 2 ? 0.05 : -0.05]} rotation={[0, 0, x * -1.2]} material={std(c, 0.7)}>
            <coneGeometry args={[0.09, 0.22, 4]} />
          </mesh>
        ))}
        <mesh position={[0.17, 0.2, 0.3]} rotation={[0, 0, -0.5]} material={std(c, 0.7)}>
          <coneGeometry args={[0.07, 0.2, 4]} />
        </mesh>
      </group>
    );
  }
  if (look.hairStyle === "bob") {
    return (
      <group position={[0, 0.27, 0]}>
        <mesh geometry={rbox(0.56, 0.14, 0.56, 0.05)} position={[0, 0.2, 0]} material={std(c, 0.7)} />
        <mesh geometry={rbox(0.56, 0.1, 0.1, 0.03)} position={[0, 0.14, 0.25]} material={std(c, 0.7)} />
        <mesh geometry={rbox(0.1, 0.5, 0.56, 0.04)} position={[0.27, -0.02, 0]} material={std(c, 0.7)} />
        <mesh geometry={rbox(0.1, 0.5, 0.56, 0.04)} position={[-0.27, -0.02, 0]} material={std(c, 0.7)} />
        <mesh geometry={rbox(0.56, 0.5, 0.1, 0.04)} position={[0, -0.02, -0.26]} material={std(c, 0.7)} />
        <mesh position={[0, 0.34, 0]} material={std(c, 0.7)}>
          <sphereGeometry args={[0.12, 12, 8]} />
        </mesh>
      </group>
    );
  }
  // lifeguard: cap + tufts
  return (
    <group position={[0, 0.27, 0]}>
      <mesh geometry={rbox(0.58, 0.16, 0.58, 0.05)} position={[0, 0.2, 0]} material={std("#d62828", 0.6)} />
      <mesh geometry={rbox(0.5, 0.05, 0.28, 0.02)} position={[0, 0.15, 0.4]} material={std("#ffffff", 0.6)} />
      <mesh geometry={rbox(0.1, 0.3, 0.5, 0.03)} position={[0.27, 0.0, -0.02]} material={std(c, 0.7)} />
      <mesh geometry={rbox(0.1, 0.3, 0.5, 0.03)} position={[-0.27, 0.0, -0.02]} material={std(c, 0.7)} />
      <mesh geometry={rbox(0.56, 0.36, 0.1, 0.03)} position={[0, 0.0, -0.26]} material={std(c, 0.7)} />
      <mesh position={[0, 0.2, 0.3]} material={basic("#ffffff")} scale={[0.07, 0.07, 1]}>
        <circleGeometry args={[1, 16]} />
      </mesh>
    </group>
  );
}

function Eye({ side, look, setRefs }: { side: 1 | -1; look: Look; setRefs: (s: 1 | -1, e: THREE.Group, p: THREE.Group, b: THREE.Mesh) => void }) {
  const eg = useRef<THREE.Group>(null);
  const pg = useRef<THREE.Group>(null);
  const bg = useRef<THREE.Mesh>(null);
  useEffect(() => {
    if (eg.current && pg.current && bg.current) setRefs(side, eg.current, pg.current, bg.current);
  }, [side, setRefs]);
  return (
    <>
      <group ref={eg} position={[side * 0.125, 0.03, 0.256]}>
        <mesh geometry={circ} material={basic("#ffffff")} scale={[0.07, 0.092, 1]} />
        <group ref={pg}>
          <mesh geometry={circ} material={basic(look.eye)} scale={[0.05, 0.062, 1]} position={[0, 0, 0.002]} />
          <mesh geometry={circ} material={basic("#0a0a14")} scale={[0.027, 0.034, 1]} position={[0, 0, 0.003]} />
          <mesh geometry={circ} material={basic("#ffffff")} scale={[0.015, 0.015, 1]} position={[0.017, 0.02, 0.004]} />
        </group>
      </group>
      <mesh ref={bg} geometry={rbox(0.15, 0.03, 0.012, 0.005)} material={std(look.hairStyle === "cap" ? "#6b4a10" : look.hair)} position={[side * 0.125, 0.15, 0.258]} />
      <mesh geometry={circ} material={basic("#ff9fb0")} scale={[0.04, 0.026, 1]} position={[side * 0.19, -0.06, 0.256]} />
    </>
  );
}

export function Character({ id, look, track, engine }: { id: string; look: Look; track: Track | undefined; engine: Engine }) {
  const root = useRef<THREE.Group>(null);
  const upper = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const chest = useRef<THREE.Mesh>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  const smileG = useRef<THREE.Group>(null);
  const mouthO = useRef<THREE.Mesh>(null);
  const phone = useRef<THREE.Group>(null);
  const tube = useRef<THREE.Group>(null);
  const eyes = useRef<{ eg: THREE.Group[]; pg: THREE.Group[]; bg: THREE.Mesh[] }>({ eg: [], pg: [], bg: [] });
  const acc = useRef({ splash: 0, ripple: 0, air: 0, sfx: 0 });

  const setRefs = useRef((s: 1 | -1, e: THREE.Group, p: THREE.Group, b: THREE.Mesh) => {
    const i = s === 1 ? 0 : 1;
    eyes.current.eg[i] = e;
    eyes.current.pg[i] = p;
    eyes.current.bg[i] = b;
  }).current;

  useEffect(() => {
    root.current?.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = true;
    });
    if (root.current) root.current.rotation.order = "YXZ";
  }, []);

  useFrame((_, dtRaw) => {
    const r = root.current;
    if (!r || !upper.current || !head.current) return;
    const dt = Math.min(dtRaw, 0.05);
    const tt = engine.t;
    const s = sample(track, tt, DEF);
    const sin = Math.sin;

    let aLx = s.aLx || 0, aRx = s.aRx || 0, aLz = s.aLz || 0, aRz = s.aRz || 0;
    let lLx = s.lLx || 0, lRx = s.lRx || 0, lLz = s.lLz || 0, lRz = s.lRz || 0;
    let py = s.py || 0, rz = s.rz || 0, rx = s.rx || 0, hy = s.hy || 0, hx = s.hx || 0, tx = s.tx || 0;
    let ex = s.ex || 0, ey = s.ey || 0;
    const f = s.flail || 0;
    if (f > 0) {
      aLx += f * (1.4 + 1.2 * sin(tt * 9.1));
      aRx += f * (1.4 + 1.2 * sin(tt * 8.3 + 2));
      aLz += f * (0.7 + 0.5 * sin(tt * 7.7 + 1));
      aRz += f * (0.7 + 0.5 * sin(tt * 6.9 + 3));
      lLx += f * 0.6 * sin(tt * 10);
      lRx -= f * 0.6 * sin(tt * 10);
      py += f * 0.14 * sin(tt * 5.3);
      rz += f * 0.12 * sin(tt * 4.1);
      hy += f * 0.35 * sin(tt * 3.7);
      hx += f * 0.2 * sin(tt * 6.1);
    }
    const st = s.stroke || 0;
    if (st > 0) {
      const w = tt * 4.2;
      aLx += st * (1.1 + 1.4 * sin(w));
      aRx += st * (1.1 - 1.4 * sin(w));
      rz += st * 0.12 * sin(w);
    }
    const kk = s.kick || 0;
    if (kk > 0) {
      lLx += kk * 0.5 * sin(tt * 11);
      lRx -= kk * 0.5 * sin(tt * 11);
    }
    const wk = s.walk || 0;
    if (wk > 0) {
      lLx += wk * 0.55 * sin(tt * 8);
      lRx -= wk * 0.55 * sin(tt * 8);
      py += wk * 0.03 * Math.abs(sin(tt * 8));
      const sw = s.swing || 0;
      aLx -= sw * 0.5 * sin(tt * 8);
      aRx += sw * 0.5 * sin(tt * 8);
    }
    const sy = s.sway || 0;
    if (sy > 0) {
      py += sy * 0.03 * sin(tt * 1.7);
      rx += sy * 0.02 * sin(tt * 1.1);
      hy += sy * 0.12 * sin(tt * 0.7);
    }
    const sc = s.scull || 0;
    if (sc > 0) {
      aLz += sc * 0.18 * sin(tt * 3);
      aRz += sc * 0.18 * sin(tt * 3 + 1.5);
      aLx += sc * 0.12 * sin(tt * 3 + 1);
      aRx += sc * 0.12 * sin(tt * 3 + 2.5);
      py += sc * 0.02 * sin(tt * 1.9);
    }
    const td = s.tread || 0;
    if (td > 0) {
      lLx += td * (0.5 + 0.4 * sin(tt * 4));
      lRx += td * (0.5 + 0.4 * sin(tt * 4 + Math.PI));
      lLz += td * 0.15;
      lRz += td * 0.15;
      py += td * 0.03 * sin(tt * 1.6);
    }
    const wv = s.wave || 0;
    if (wv > 0) aLz += wv * 0.45 * sin(tt * 10);
    const dart = s.dart || 0;
    if (dart > 0) {
      ex += dart * 0.8 * sin(tt * 7.3);
      ey += dart * 0.4 * sin(tt * 5.1);
    }
    const talking = engine.talking[id] ? 1 : 0;

    r.position.set(s.px || 0, py, s.pz || 0);
    r.rotation.set(rx, s.ry || 0, rz);
    r.visible = s.vis > 0.5;
    upper.current.rotation.x = tx;
    head.current.rotation.set(-hx, hy, 0);
    armL.current?.rotation.set(-aLx, 0, aLz);
    armR.current?.rotation.set(-aRx, 0, -aRz);
    legL.current?.rotation.set(-lLx, 0, lLz);
    legR.current?.rotation.set(-lRx, 0, -lRz);

    // breathing
    const c = (s.chest || 0) + 0.12 * (0.5 + 0.5 * sin(tt * 1.8));
    chest.current?.scale.set(1 + 0.09 * c, 1 + 0.03 * c, 1 + 0.14 * c);

    // face
    const blinkPhase = (tt * 0.9 + (id.length % 3) * 0.7) % 3.3;
    const blink = Math.max(s.lid || 0, blinkPhase < 0.13 ? 1 : 0);
    const es = s.eyeS;
    for (let i = 0; i < 2; i++) {
      const eg = eyes.current.eg[i];
      const pg = eyes.current.pg[i];
      const bg = eyes.current.bg[i];
      if (!eg || !pg || !bg) continue;
      eg.scale.set(es, es * (1 - 0.92 * blink), 1);
      pg.position.set(Math.max(-1, Math.min(1, ex)) * 0.028, Math.max(-1, Math.min(1, ey)) * 0.03, 0);
      const side = i === 0 ? 1 : -1;
      bg.rotation.z = -side * 0.45 * (s.brow || 0);
      bg.position.y = 0.15 + 0.03 * (es - 1) + 0.012 * Math.max(0, s.brow || 0);
    }
    const mouth = Math.min(1, (s.mouth || 0) + talking * (0.25 + 0.45 * Math.abs(sin(tt * 15))));
    if (mouthO.current) {
      mouthO.current.visible = mouth > 0.06;
      mouthO.current.scale.set(0.045 + 0.02 * mouth, 0.01 + 0.07 * mouth, 1);
    }
    if (smileG.current) {
      const sm = mouth > 0.3 ? s.smile * 0.3 : s.smile;
      smileG.current.scale.set(1, Math.abs(sm) < 0.06 ? 0.06 : sm, 1);
      smileG.current.visible = mouth <= 0.5;
    }
    if (phone.current) phone.current.visible = (s.phone || 0) > 0.5;

    // rescue tube attachment
    if (tube.current) {
      const on = (s.tube || 0) > 0.5;
      tube.current.visible = on;
      if (on) {
        const mode = Math.round(s.tubeMode);
        const g = tube.current;
        if (mode === 0) {
          g.position.set(0.3, 0.42, -0.3);
          g.rotation.set(0, 0, 0.35);
        } else if (mode === 1) {
          g.position.set(0, 0.5, 0.5);
          g.rotation.set(0, 0, Math.PI / 2);
        } else if (mode === 2) {
          g.position.set(0, 0.62, 1.25);
          g.rotation.set(0, 0, Math.PI / 2);
        } else {
          g.position.set(0, -1.4, 0);
          g.rotation.set(0, 0, 0);
        }
      }
    }

    // fx emission
    if (fxBus.playing) {
      const a = acc.current;
      const inWater = py < 0.2;
      const sp = s.splash || 0;
      if (sp > 0.02 && inWater) {
        a.splash += sp * dt * 55;
        while (a.splash >= 1) {
          a.splash -= 1;
          fxBus.queue.push({ kind: "splash", x: (s.px || 0) + (Math.random() - 0.5) * 1.1, y: -0.2, z: (s.pz || 0) + (Math.random() - 0.5) * 1.1, n: 1, power: sp });
        }
        a.sfx += dt;
        if (a.sfx > 0.28 && fxBus.onSplash) {
          a.sfx = 0;
          fxBus.onSplash(Math.min(1, sp));
        }
      }
      if (inWater) {
        a.ripple += dt * (0.8 + sp * 4);
        if (a.ripple > 0.9) {
          a.ripple = 0;
          fxBus.ripples.push({ x: s.px || 0, z: s.pz || 0, s: 1 + sp });
        }
      }
      if (s.bubble > 0.05 && head.current) {
        head.current.localToWorld(V.set(0, 0, 0.25));
        fxBus.queue.push({ kind: "bubble", x: V.x, y: V.y, z: V.z, n: 2, power: s.bubble });
      }
      const ao = s.airOut || 0;
      const ai = s.airIn || 0;
      if ((ao > 0.1 || ai > 0.1) && head.current) {
        a.air += dt;
        if (a.air > 0.045) {
          a.air = 0;
          if (ao > 0.1) {
            head.current.localToWorld(V.set(0, -0.03, 0.29));
            fxBus.queue.push({ kind: "airOut", x: V.x, y: V.y, z: V.z, n: 1, power: ao });
          }
          if (ai > 0.1) {
            head.current.localToWorld(V.set(0, -0.12, 0.28));
            head.current.localToWorld(V2.set((Math.random() - 0.5) * 0.5, -0.12 + (Math.random() - 0.5) * 0.4, 0.95));
            fxBus.queue.push({ kind: "airIn", x: V2.x, y: V2.y, z: V2.z, tx: V.x, ty: V.y, tz: V.z, n: 1, power: ai });
          }
        }
      }
    }
  });

  const sleeve = look.sleeve;
  const armLen = 0.8;
  const legLen = 0.85;
  const arm = (innerRef: React.RefObject<THREE.Group | null>, side: 1 | -1) => (
    <group key={`arm${side}`} ref={innerRef} position={[side * 0.475, 0.72, 0]}>
      {sleeve > 0 && <mesh geometry={rbox(0.25, sleeve, 0.26, 0.05)} position={[0, -sleeve / 2 + 0.05, 0]} material={std(look.top)} />}
      <mesh geometry={rbox(0.24, armLen - sleeve, 0.24, 0.05)} position={[0, -(sleeve + (armLen - sleeve) / 2) + 0.05, 0]} material={std(look.skin, 0.8)} />
      {side === -1 && (
        <group ref={phone} position={[0, -0.72, 0.1]} visible={false}>
          <mesh geometry={rbox(0.11, 0.2, 0.03, 0.01)} material={std("#111827", 0.3)} />
          <mesh position={[0, 0, 0.017]} material={basic("#7dd3fc")} scale={[0.045, 0.085, 1]} geometry={circ} />
        </group>
      )}
    </group>
  );
  const leg = (innerRef: React.RefObject<THREE.Group | null>, side: 1 | -1) => {
    const bl = look.bottomLen;
    return (
      <group key={`leg${side}`} ref={innerRef} position={[side * 0.19, 0, 0]}>
        <mesh geometry={rbox(0.31, bl, 0.33, 0.05)} position={[0, -bl / 2, 0]} material={std(look.bottom)} />
        {bl < legLen && <mesh geometry={rbox(0.29, legLen - bl, 0.3, 0.05)} position={[0, -(bl + (legLen - bl) / 2), 0]} material={std(look.skin, 0.8)} />}
        <mesh geometry={rbox(0.31, 0.12, 0.38, 0.04)} position={[0, -legLen + 0.06, 0.03]} material={std(look.hairStyle === "cap" ? "#ffffff" : look.hairStyle === "bob" ? "#f4f4f5" : "#0ea5e9")} />
      </group>
    );
  };

  return (
    <group ref={root}>
      <group ref={upper}>
        <mesh ref={chest} geometry={rbox(0.7, 0.8, 0.36, 0.06)} position={[0, 0.4, 0]} material={std(look.top)}>
          {look.badge === "cross" && (
            <group position={[0.15, 0.1, 0.185]}>
              <mesh geometry={circ} material={basic("#ffffff")} scale={[0.1, 0.1, 1]} />
              <mesh geometry={rbox(0.12, 0.035, 0.01, 0.005)} material={basic("#d62828")} position={[0, 0, 0.003]} />
              <mesh geometry={rbox(0.035, 0.12, 0.01, 0.005)} material={basic("#d62828")} position={[0, 0, 0.003]} />
            </group>
          )}
          {look.badge === "stripe" && (
            <>
              <mesh geometry={rbox(0.72, 0.07, 0.38, 0.01)} material={std("#ffffff")} position={[0, 0.02, 0]} />
              <mesh geometry={rbox(0.72, 0.035, 0.38, 0.01)} material={std("#7dd3fc")} position={[0, -0.12, 0]} />
            </>
          )}
          {look.badge === "star" && <mesh geometry={circ} material={basic("#ffe066")} scale={[0.08, 0.08, 1]} position={[0.15, 0.1, 0.185]} />}
        </mesh>
        {look.badge === "cross" && (
          <group>
            <mesh geometry={rbox(0.06, 0.08, 0.05, 0.01)} material={std("#fbbf24", 0.3)} position={[-0.12, 0.6, 0.2]} />
            <mesh geometry={rbox(0.02, 0.2, 0.02, 0.005)} material={std("#fbbf24")} position={[-0.12, 0.72, 0.19]} />
          </group>
        )}
        <group ref={head} position={[0, 0.82, 0]}>
          <mesh geometry={rbox(0.5, 0.5, 0.5, 0.1)} position={[0, 0.27, 0]} material={std(look.skin, 0.8)} />
          <group position={[0, 0.27, 0]}>
            <Eye side={1} look={look} setRefs={setRefs} />
            <Eye side={-1} look={look} setRefs={setRefs} />
            <group ref={smileG} position={[0, -0.075, 0.258]}>
              <mesh rotation={[0, 0, Math.PI]} material={basic("#3b1a1a")}>
                <torusGeometry args={[0.065, 0.011, 6, 14, Math.PI]} />
              </mesh>
            </group>
            <mesh ref={mouthO} geometry={circ} material={basic("#7a1f2b")} position={[0, -0.12, 0.258]} visible={false} />
          </group>
          <Hair look={look} />
          {look.goggles && (
            <group position={[0, 0.27, 0]}>
              <mesh geometry={rbox(0.54, 0.04, 0.54, 0.01)} position={[0, 0.215, 0]} material={std("#38bdf8", 0.4)} />
              <mesh geometry={rbox(0.12, 0.08, 0.06, 0.02)} position={[0.11, 0.24, 0.27]} material={std("#fde047", 0.2)} />
              <mesh geometry={rbox(0.12, 0.08, 0.06, 0.02)} position={[-0.11, 0.24, 0.27]} material={std("#fde047", 0.2)} />
            </group>
          )}
        </group>
        {arm(armL, 1)}
        {arm(armR, -1)}
      </group>
      {leg(legL, 1)}
      {leg(legR, -1)}
      <group ref={tube} visible={false}>
        <mesh material={std("#e53935", 0.5)}>
          <capsuleGeometry args={[0.12, 0.7, 6, 14]} />
        </mesh>
        <mesh material={std("#ffffff", 0.5)}>
          <cylinderGeometry args={[0.126, 0.126, 0.2, 14]} />
        </mesh>
        <mesh material={std("#fbbf24", 0.5)} position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.127, 0.127, 0.05, 14]} />
        </mesh>
      </group>
    </group>
  );
}
