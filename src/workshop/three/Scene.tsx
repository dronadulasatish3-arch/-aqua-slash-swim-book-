"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildTrack, sample, type Track } from "../lib/anim";
import type { Episode, PropId } from "../lib/types";
import { fxBus } from "../lib/fx";
import { Character, LOOKS } from "./Character";
import { Fx } from "./Fx";
import { World, WATER_Y } from "./World";
import type { Engine } from "./engine";

const P = Math.PI;

const HOME: Record<PropId, Record<string, number>> = {
  buoy: { px: -6.2, py: 1.4, pz: -5.25, ry: 0, rx: 0, rz: 0, vis: 1 },
  pole: { px: -7.2, py: 0.1, pz: -5.9, ry: P / 2, rx: 0, rz: 0, vis: 1 },
  marker: { px: 7.5, py: 1.5, pz: -1.4, ry: 0, rx: 0, rz: 0, vis: 0 },
};

function Lifebuoy() {
  return (
    <group>
      <mesh castShadow>
        <torusGeometry args={[0.38, 0.115, 14, 36]} />
        <meshStandardMaterial color="#ff6a13" roughness={0.5} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} rotation={[0, 0, (i * P) / 2 - 0.35]}>
          <torusGeometry args={[0.38, 0.12, 14, 10, 0.7]} />
          <meshStandardMaterial color="#ffffff" roughness={0.5} />
        </mesh>
      ))}
      {/* rope loops */}
      <mesh position={[0, 0, 0.0]}>
        <torusGeometry args={[0.5, 0.012, 6, 36]} />
        <meshStandardMaterial color="#f5f5f5" />
      </mesh>
    </group>
  );
}

function Pole() {
  return (
    <group>
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh key={i} position={[0, 0, 0.25 + i * 0.5]} rotation={[P / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 0.5, 10]} />
          <meshStandardMaterial color={i % 2 ? "#f5f5f5" : "#d32f2f"} roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 0.2, 4.05]} rotation={[0, P / 2, 0]}>
        <torusGeometry args={[0.2, 0.035, 8, 20, 4.4]} />
        <meshStandardMaterial color="#d32f2f" />
      </mesh>
    </group>
  );
}

function Marker() {
  const g = useRef<THREE.Group>(null);
  useFrame((s) => {
    if (g.current) {
      g.current.position.y = 0.12 * Math.sin(s.clock.elapsedTime * 3.2);
      g.current.rotation.y = s.clock.elapsedTime * 1.5;
    }
  });
  return (
    <group ref={g}>
      <mesh rotation={[P, 0, 0]} position={[0, 0.35, 0]}>
        <coneGeometry args={[0.28, 0.6, 4]} />
        <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={0.8} />
      </mesh>
      <mesh position={[0, 0.85, 0]}>
        <boxGeometry args={[0.16, 0.5, 0.16]} />
        <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={0.8} />
      </mesh>
    </group>
  );
}

function PropObj({ id, track, engine }: { id: PropId; track: Track | undefined; engine: Engine }) {
  const ref = useRef<THREE.Group>(null);
  useEffect(() => {
    if (ref.current) ref.current.rotation.order = "YXZ";
  }, []);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    const s = sample(track, engine.t, HOME[id]);
    g.position.set(s.px, s.py, s.pz);
    g.rotation.set(s.rx, s.ry, s.rz);
    g.visible = s.vis > 0.5;
  });
  return (
    <group ref={ref}>
      {id === "buoy" && <Lifebuoy />}
      {id === "pole" && <Pole />}
      {id === "marker" && <Marker />}
    </group>
  );
}

const sky = new THREE.Color("#9bd8ff");
const under = new THREE.Color("#0b78c2");
const ease = (x: number) => x * x * (3 - 2 * x);

function CameraRig({ ep, engine }: { ep: Episode; engine: Engine }) {
  const { camera, scene } = useThree();
  useEffect(() => {
    scene.background = sky.clone();
    scene.fog = new THREE.Fog(sky.clone(), 45, 120);
  }, [scene]);
  const pos = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  const a = useMemo(() => new THREE.Vector3(), []);
  useFrame((state) => {
    const t = engine.t;
    const shots = ep.shots;
    let shot = shots[0];
    for (const s of shots) if (t >= s.t0) shot = s;
    const k = ease(Math.max(0, Math.min(1, (t - shot.t0) / (shot.t1 - shot.t0))));
    pos.set(...shot.p0).lerp(a.set(...shot.p1), k);
    look.set(...shot.l0).lerp(a.set(...shot.l1), k);
    if (shot.shake > 0) {
      const e = state.clock.elapsedTime;
      pos.x += Math.sin(e * 31) * shot.shake;
      pos.y += Math.sin(e * 27 + 1) * shot.shake;
      look.x += Math.sin(e * 23 + 2) * shot.shake;
    }
    // gentle handheld drift for cinematic feel
    const e2 = state.clock.elapsedTime;
    pos.x += Math.sin(e2 * 0.6) * 0.04;
    pos.y += Math.sin(e2 * 0.5 + 1) * 0.02;
    camera.position.copy(pos);
    camera.lookAt(look);
    const cam = camera as THREE.PerspectiveCamera;
    if (Math.abs(cam.fov - shot.fov) > 0.01) {
      cam.fov += (shot.fov - cam.fov) * 0.15;
      cam.updateProjectionMatrix();
    }
    const isUnder = pos.y < WATER_Y - 0.05 && Math.abs(pos.x) < 7.1 && Math.abs(pos.z) < 4.1;
    const fog = scene.fog as THREE.Fog | null;
    if (!fog || !(scene.background instanceof THREE.Color)) return;
    if (isUnder) {
      (scene.background as THREE.Color).copy(under);
      fog.color.copy(under);
      fog.near = 0.5;
      fog.far = 11;
    } else {
      (scene.background as THREE.Color).copy(sky);
      fog.color.copy(sky);
      fog.near = 45;
      fog.far = 120;
    }
  });
  return null;
}

function TimeDriver({ ep, engine, onStep, onEnd }: { ep: Episode; engine: Engine; onStep: (prev: number, now: number) => void; onEnd: () => void }) {
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.1);
    if (engine.playing) {
      let rate = 1;
      for (const [a, b, r] of ep.slowmo) if (engine.t >= a && engine.t <= b) rate = r;
      engine.rate = rate;
      const prev = engine.t;
      engine.t = Math.min(engine.duration, engine.t + dt * engine.speed * rate);
      onStep(prev, engine.t);
      if (engine.t >= engine.duration) {
        engine.playing = false;
        fxBus.playing = false;
        onEnd();
      }
    } else {
      onStep(engine.t, engine.t);
    }
  });
  return null;
}

export default function Scene({ ep, engine, onStep, onEnd }: { ep: Episode; engine: Engine; onStep: (prev: number, now: number) => void; onEnd: () => void }) {
  const tracks = useMemo(() => {
    const chars: Record<string, Track> = {};
    for (const k of Object.keys(ep.chars)) chars[k] = buildTrack(ep.chars[k as keyof typeof ep.chars]!);
    const props: Partial<Record<PropId, Track>> = {};
    for (const k of Object.keys(ep.props) as PropId[]) props[k] = buildTrack(ep.props[k]!);
    return { chars, props };
  }, [ep]);
  const propIds: PropId[] = ["buoy", "pole", "marker"];
  return (
    <>
      <World />
      {ep.cast.map((id) => (
        <Character key={id} id={id} look={LOOKS[id]} track={tracks.chars[id]} engine={engine} />
      ))}
      {propIds.map((id) => (
        <PropObj key={id} id={id} track={tracks.props[id]} engine={engine} />
      ))}
      <Fx />
      <CameraRig ep={ep} engine={engine} />
      <TimeDriver ep={ep} engine={engine} onStep={onStep} onEnd={onEnd} />
    </>
  );
}
