"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { fxBus } from "../lib/fx";

const N = 500;
const R = 18;

interface Part {
  a: boolean;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  life: number; max: number;
  size: number; grow: number;
  grav: number; drag: number;
  kind: number;
  col: THREE.Color;
}

const WHITE = new THREE.Color("#ffffff");
const CYAN = new THREE.Color("#bdefff");
const AIR = new THREE.Color("#e6f7ff");
const AIRIN = new THREE.Color("#7fe3ff");
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export function clearFx() {
  fxBus.queue.length = 0;
  fxBus.ripples.length = 0;
  fxBus.clearAll = true;
}

export function Fx() {
  const inst = useRef<THREE.InstancedMesh>(null);
  const parts = useMemo<Part[]>(
    () =>
      Array.from({ length: N }, () => ({
        a: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, size: 0.05, grow: 0, grav: 0, drag: 0, kind: 0, col: new THREE.Color(),
      })),
    [],
  );
  const cursor = useRef(0);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const rings = useRef<{ m: THREE.Mesh | null; age: number; s: number; a: boolean }[]>(
    Array.from({ length: R }, () => ({ m: null, age: 0, s: 1, a: false })),
  );
  const ringCursor = useRef(0);

  useEffect(() => {
    const m = inst.current;
    if (!m) return;
    m.frustumCulled = false;
    for (let i = 0; i < N; i++) {
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      m.setColorAt(i, WHITE);
    }
    m.instanceMatrix.needsUpdate = true;
  }, [dummy]);

  const spawn = (kind: number): Part => {
    const p = parts[cursor.current++ % N];
    p.a = true;
    p.kind = kind;
    return p;
  };

  useFrame((_, dtRaw) => {
    const m = inst.current;
    if (!m) return;
    const dt = Math.min(dtRaw, 0.05);
    if (fxBus.clearAll) {
      fxBus.clearAll = false;
      for (const p of parts) p.a = false;
      for (const r of rings.current) {
        r.a = false;
        if (r.m) r.m.visible = false;
      }
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      for (let i = 0; i < N; i++) m.setMatrixAt(i, dummy.matrix);
      m.instanceMatrix.needsUpdate = true;
    }
    if (!fxBus.playing) return;

    // drain emit queue
    let guard = 0;
    while (fxBus.queue.length && guard++ < 90) {
      const e = fxBus.queue.shift()!;
      const pw = e.power ?? 1;
      if (e.kind === "splash") {
        for (let i = 0; i < 3; i++) {
          const p = spawn(0);
          p.x = e.x; p.y = e.y; p.z = e.z;
          p.vx = rnd(-1.6, 1.6); p.vz = rnd(-1.6, 1.6); p.vy = rnd(2, 4.6) * (0.5 + 0.7 * pw);
          p.life = 0; p.max = rnd(0.7, 1.1);
          p.size = rnd(0.03, 0.075); p.grow = 0; p.grav = -9.8; p.drag = 0.2;
          p.col.copy(Math.random() > 0.3 ? WHITE : CYAN);
        }
      } else if (e.kind === "bubble") {
        for (let i = 0; i < e.n; i++) {
          const p = spawn(1);
          p.x = e.x + rnd(-0.12, 0.12); p.y = e.y; p.z = e.z + rnd(-0.12, 0.12);
          p.vx = rnd(-0.1, 0.1); p.vz = rnd(-0.1, 0.1); p.vy = rnd(0.5, 1.1);
          p.life = 0; p.max = rnd(1.0, 1.8);
          p.size = rnd(0.03, 0.08); p.grow = 0; p.grav = 0; p.drag = 0.3;
          p.col.copy(CYAN);
        }
      } else if (e.kind === "airOut") {
        const p = spawn(2);
        p.x = e.x; p.y = e.y; p.z = e.z;
        p.vx = rnd(-0.08, 0.08); p.vy = rnd(0.35, 0.6); p.vz = rnd(-0.08, 0.08);
        p.life = 0; p.max = rnd(1.1, 1.6);
        p.size = 0.035; p.grow = 0.07; p.grav = 0; p.drag = 0.4;
        p.col.copy(AIR);
      } else if (e.kind === "airIn") {
        const p = spawn(3);
        p.x = e.x; p.y = e.y; p.z = e.z;
        p.life = 0; p.max = 0.55;
        p.vx = ((e.tx ?? e.x) - e.x) / p.max;
        p.vy = ((e.ty ?? e.y) - e.y) / p.max;
        p.vz = ((e.tz ?? e.z) - e.z) / p.max;
        p.size = 0.05; p.grow = -0.07; p.grav = 0; p.drag = 0;
        p.col.copy(AIRIN);
      }
    }

    // ripples
    while (fxBus.ripples.length) {
      const r = fxBus.ripples.shift()!;
      const slot = rings.current[ringCursor.current++ % R];
      slot.a = true;
      slot.age = 0;
      slot.s = r.s;
      if (slot.m) slot.m.position.set(r.x, -0.185, r.z);
    }
    for (const r of rings.current) {
      if (!r.m) continue;
      if (!r.a) {
        r.m.visible = false;
        continue;
      }
      r.age += dt;
      const k = r.age / 1.7;
      if (k >= 1) {
        r.a = false;
        r.m.visible = false;
        continue;
      }
      r.m.visible = true;
      const sc = 0.3 + r.age * 1.1 * (0.8 + r.s * 0.5);
      r.m.scale.set(sc, sc, sc);
      (r.m.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - k) * Math.min(1, 0.4 + r.s * 0.3);
    }

    // particles
    for (let i = 0; i < N; i++) {
      const p = parts[i];
      if (!p.a) {
        dummy.scale.set(0, 0, 0);
      } else {
        p.life += dt;
        if (p.life >= p.max || (p.kind === 0 && p.y < -0.2 && p.vy < 0)) {
          p.a = false;
          dummy.scale.set(0, 0, 0);
        } else {
          const damp = Math.max(0, 1 - p.drag * dt);
          p.vx *= damp; p.vz *= damp;
          if (p.kind === 2) {
            p.vx += Math.sin(p.life * 5 + i) * 0.05 * dt * 10;
          }
          p.vy += p.grav * dt;
          p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
          let sz = Math.max(0.005, p.size + p.grow * p.life);
          const k = p.life / p.max;
          if (p.kind >= 1) sz *= k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
          dummy.position.set(p.x, p.y, p.z);
          dummy.scale.set(sz, sz, sz);
        }
      }
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      if (p.a) m.setColorAt(i, p.col);
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={inst} args={[undefined, undefined, N]}>
        <sphereGeometry args={[1, 7, 6]} />
        <meshBasicMaterial transparent opacity={0.85} depthWrite={false} />
      </instancedMesh>
      {rings.current.map((r, i) => (
        <mesh
          key={i}
          ref={(el) => {
            r.m = el;
          }}
          rotation={[-Math.PI / 2, 0, 0]}
          visible={false}
        >
          <ringGeometry args={[0.9, 1, 40]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.4} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}
