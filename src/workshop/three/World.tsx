"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export const WATER_Y = -0.2;
const P = Math.PI;

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function tileTexture(base: string, grout: string, repX: number, repY: number) {
  const t = canvasTex(128, 128, (g) => {
    g.fillStyle = grout;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = base;
    g.fillRect(3, 3, 122, 122);
    g.fillStyle = "rgba(255,255,255,0.12)";
    g.fillRect(3, 3, 122, 40);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repX, repY);
  return t;
}

function Label({ text, bg, fg, w, h, position, rotation }: { text: string; bg: string; fg: string; w: number; h: number; position: [number, number, number]; rotation?: [number, number, number] }) {
  const tex = useMemo(
    () =>
      canvasTex(512, Math.round(512 * (h / w)), (g) => {
        g.fillStyle = bg;
        g.fillRect(0, 0, 512, 512);
        g.strokeStyle = fg;
        g.lineWidth = 10;
        g.strokeRect(8, 8, 512 - 16, Math.round(512 * (h / w)) - 16);
        g.fillStyle = fg;
        g.font = "900 64px Arial, sans-serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        const lines = text.split("\n");
        const lh = 74;
        const hh = Math.round(512 * (h / w));
        lines.forEach((l, i) => g.fillText(l, 256, hh / 2 + (i - (lines.length - 1) / 2) * lh));
      }),
    [text, bg, fg, w, h],
  );
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial map={tex} />
    </mesh>
  );
}

function Water() {
  const geo = useRef<THREE.PlaneGeometry>(null);
  const base = useRef<Float32Array | null>(null);
  useFrame((state) => {
    const g = geo.current;
    if (!g) return;
    const pos = g.attributes.position as THREE.BufferAttribute;
    if (!base.current) base.current = new Float32Array(pos.array as Float32Array);
    const t = state.clock.elapsedTime;
    const b = base.current;
    for (let i = 0; i < pos.count; i++) {
      const x = b[i * 3];
      const y = b[i * 3 + 1];
      pos.setZ(
        i,
        0.04 * Math.sin(x * 1.3 + t * 1.6) +
          0.03 * Math.sin(y * 1.7 - t * 1.25) +
          0.015 * Math.sin((x + y) * 3.1 + t * 2.7),
      );
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
  });
  return (
    <group>
      <mesh rotation={[-P / 2, 0, 0]} position={[0, WATER_Y, 0]}>
        <planeGeometry ref={geo} args={[14, 8, 56, 32]} />
        <meshPhysicalMaterial color="#27b3ee" transparent opacity={0.66} roughness={0.06} metalness={0.05} clearcoat={1} clearcoatRoughness={0.1} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, -1.6, 0]}>
        <boxGeometry args={[13.96, 2.8, 7.96]} />
        <meshBasicMaterial color="#1b9be0" transparent opacity={0.2} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Pool() {
  const tiles = useMemo(
    () => ({
      floor: tileTexture("#5cc8e6", "#e8fbff", 14, 8),
      wallX: tileTexture("#7fd9ee", "#e8fbff", 8, 3),
      wallZ: tileTexture("#7fd9ee", "#e8fbff", 14, 3),
      deck: (() => {
        const t = tileTexture("#f3e6cf", "#d8c7a8", 1, 1);
        t.repeat.set(0.5, 0.5);
        return t;
      })(),
    }),
    [],
  );
  const deckGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-16, -12);
    shape.lineTo(16, -12);
    shape.lineTo(16, 14);
    shape.lineTo(-16, 14);
    shape.lineTo(-16, -12);
    const hole = new THREE.Path();
    hole.moveTo(-7, -4);
    hole.lineTo(-7, 4);
    hole.lineTo(7, 4);
    hole.lineTo(7, -4);
    hole.lineTo(-7, -4);
    shape.holes.push(hole);
    return new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: false });
  }, []);
  const coping = "#ffffff";
  return (
    <group>
      <mesh geometry={deckGeo} rotation={[-P / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <meshStandardMaterial map={tiles.deck} roughness={0.85} />
      </mesh>
      {/* grass */}
      <mesh rotation={[-P / 2, 0, 0]} position={[0, -0.32, 0]} receiveShadow>
        <planeGeometry args={[160, 160]} />
        <meshStandardMaterial color="#79c96b" roughness={1} />
      </mesh>
      {/* pool floor + walls */}
      <mesh position={[0, -3.1, 0]}>
        <boxGeometry args={[14.4, 0.2, 8.4]} />
        <meshStandardMaterial map={tiles.floor} roughness={0.6} />
      </mesh>
      <mesh position={[-7.1, -1.55, 0]}>
        <boxGeometry args={[0.2, 3.1, 8.4]} />
        <meshStandardMaterial map={tiles.wallX} roughness={0.5} />
      </mesh>
      <mesh position={[7.1, -1.55, 0]}>
        <boxGeometry args={[0.2, 3.1, 8.4]} />
        <meshStandardMaterial map={tiles.wallX} roughness={0.5} />
      </mesh>
      <mesh position={[0, -1.55, -4.1]}>
        <boxGeometry args={[14.4, 3.1, 0.2]} />
        <meshStandardMaterial map={tiles.wallZ} roughness={0.5} />
      </mesh>
      <mesh position={[0, -1.55, 4.1]}>
        <boxGeometry args={[14.4, 3.1, 0.2]} />
        <meshStandardMaterial map={tiles.wallZ} roughness={0.5} />
      </mesh>
      {/* waterline tile band */}
      {[
        [0, -4, 14, 0.02],
        [0, 4, 14, 0.02],
      ].map(([x, z, w], i) => (
        <mesh key={i} position={[x, -0.45, z + (z < 0 ? 0.01 : -0.01)]}>
          <boxGeometry args={[w, 0.18, 0.03]} />
          <meshStandardMaterial color="#1565c0" />
        </mesh>
      ))}
      {[-7, 7].map((x) => (
        <mesh key={x} position={[x + (x < 0 ? 0.01 : -0.01), -0.45, 0]}>
          <boxGeometry args={[0.03, 0.18, 8]} />
          <meshStandardMaterial color="#1565c0" />
        </mesh>
      ))}
      {/* coping */}
      <mesh position={[0, 0.03, -4.15]}><boxGeometry args={[14.8, 0.08, 0.3]} /><meshStandardMaterial color={coping} /></mesh>
      <mesh position={[0, 0.03, 4.15]}><boxGeometry args={[14.8, 0.08, 0.3]} /><meshStandardMaterial color={coping} /></mesh>
      <mesh position={[-7.15, 0.03, 0]}><boxGeometry args={[0.3, 0.08, 8.3]} /><meshStandardMaterial color={coping} /></mesh>
      <mesh position={[7.15, 0.03, 0]}><boxGeometry args={[0.3, 0.08, 8.3]} /><meshStandardMaterial color={coping} /></mesh>
      <Water />
      {/* depth markings on deck */}
      {[-5.5, 5.5].map((x) => (
        <Label key={x} text={"DEEP\n3.0 m"} bg="#ffffff" fg="#0d47a1" w={1.8} h={0.9} position={[x, 0.02, 5.1]} rotation={[-P / 2, 0, 0]} />
      ))}
      <Label text={"DEEP 3.0 m"} bg="#ffffff" fg="#0d47a1" w={1.8} h={0.7} position={[0, 0.02, -5.2]} rotation={[-P / 2, 0, P]} />
    </group>
  );
}

function Ladder() {
  const chrome = <meshStandardMaterial color="#dfe6ee" metalness={0.55} roughness={0.25} />;
  const X = 6.85;
  return (
    <group>
      {[-0.5, 0.5].map((z) => (
        <group key={z}>
          <mesh position={[X, -0.475, z]}><cylinderGeometry args={[0.035, 0.035, 2.85, 10]} />{chrome}</mesh>
          <mesh position={[7.35, 0.475, z]}><cylinderGeometry args={[0.035, 0.035, 0.95, 10]} />{chrome}</mesh>
          <mesh position={[7.1, 0.95, z]} rotation={[0, 0, P / 2]}><cylinderGeometry args={[0.035, 0.035, 0.5, 10]} />{chrome}</mesh>
          <mesh position={[7.35, 0.0, z]}><cylinderGeometry args={[0.07, 0.07, 0.04, 12]} /><meshStandardMaterial color="#9aa5b1" metalness={0.6} roughness={0.3} /></mesh>
        </group>
      ))}
      {[-1.5, -0.9, -0.3].map((y) => (
        <mesh key={y} position={[X, y, 0]} rotation={[P / 2, 0, 0]}><cylinderGeometry args={[0.03, 0.03, 1.0, 10]} />{chrome}</mesh>
      ))}
      <Label text="EXIT" bg="#2e7d32" fg="#ffffff" w={0.6} h={0.3} position={[7.62, 0.55, -0.9]} rotation={[0, -P / 2 + 0.0, 0]} />
    </group>
  );
}

function Tower() {
  const wood = "#f5f5f5";
  return (
    <group position={[-14.4, 0, -6]}>
      {[[-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75]].map(([x, z], i) => (
        <mesh key={i} position={[x, 1.2, z]} castShadow><boxGeometry args={[0.14, 2.4, 0.14]} /><meshStandardMaterial color={wood} /></mesh>
      ))}
      <mesh position={[0, 2.4, 0]} castShadow><boxGeometry args={[1.8, 0.12, 1.8]} /><meshStandardMaterial color="#e53935" /></mesh>
      {/* chair */}
      <mesh position={[0, 2.8, -0.45]} castShadow><boxGeometry args={[0.8, 0.8, 0.1]} /><meshStandardMaterial color="#ffffff" /></mesh>
      <mesh position={[0, 2.5, 0]} castShadow><boxGeometry args={[0.8, 0.1, 0.8]} /><meshStandardMaterial color="#ffffff" /></mesh>
      {/* rails */}
      <mesh position={[0, 3.0, 0.88]}><boxGeometry args={[1.8, 0.06, 0.06]} /><meshStandardMaterial color="#e53935" /></mesh>
      {/* roof poles + roof */}
      {[[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]].map(([x, z], i) => (
        <mesh key={i} position={[x, 3.4, z]}><boxGeometry args={[0.07, 2, 0.07]} /><meshStandardMaterial color="#cfd8dc" /></mesh>
      ))}
      <mesh position={[0, 4.55, 0]} rotation={[0, P / 4, 0]} castShadow>
        <coneGeometry args={[1.9, 0.7, 4]} />
        <meshStandardMaterial color="#e53935" />
      </mesh>
      {/* ladder */}
      {[-0.35, 0.35].map((x) => (
        <mesh key={x} position={[x, 1.2, 1.1]} rotation={[0.28, 0, 0]}><boxGeometry args={[0.07, 2.5, 0.07]} /><meshStandardMaterial color={wood} /></mesh>
      ))}
      {[0.4, 0.9, 1.4, 1.9].map((y) => (
        <mesh key={y} position={[0, y, 1.1 - (y - 1.2) * 0.28]}><boxGeometry args={[0.7, 0.05, 0.06]} /><meshStandardMaterial color={wood} /></mesh>
      ))}
      <Label text="LIFEGUARD" bg="#ffffff" fg="#d62828" w={1.7} h={0.5} position={[0, 2.12, 0.92]} />
    </group>
  );
}

function RescuePost() {
  return (
    <group position={[-6.2, 0, -5.5]}>
      <mesh position={[0, 1.0, 0]} castShadow><cylinderGeometry args={[0.07, 0.07, 2.0, 10]} /><meshStandardMaterial color="#455a64" /></mesh>
      <mesh position={[0, 1.4, 0.1]} rotation={[P / 2, 0, 0]}><cylinderGeometry args={[0.04, 0.04, 0.3, 8]} /><meshStandardMaterial color="#455a64" /></mesh>
      <mesh position={[0, 0.05, 0]}><cylinderGeometry args={[0.3, 0.3, 0.1, 14]} /><meshStandardMaterial color="#37474f" /></mesh>
      <Label text={"LIFEBUOY\nRESCUE POST"} bg="#d62828" fg="#ffffff" w={1.3} h={0.55} position={[0, 2.25, 0.09]} />
      <mesh position={[0, 2.25, 0]}><boxGeometry args={[1.34, 0.59, 0.06]} /><meshStandardMaterial color="#ffffff" /></mesh>
    </group>
  );
}

function Signs() {
  const items: [string, string, string, number][] = [
    ["NO\nRUNNING", "#ffffff", "#d62828", -10],
    ["NO\nDIVING", "#ffffff", "#d62828", -4],
    ["SWIM WITH\nA BUDDY", "#1565c0", "#ffffff", 4],
    ["EMERGENCY\nCALL 112", "#2e7d32", "#ffffff", 10],
  ];
  return (
    <group position={[0, 0, -10]}>
      <mesh position={[0, 0.9, 0]}><boxGeometry args={[30, 0.08, 0.08]} /><meshStandardMaterial color="#ffffff" /></mesh>
      <mesh position={[0, 0.3, 0]}><boxGeometry args={[30, 0.08, 0.08]} /><meshStandardMaterial color="#ffffff" /></mesh>
      {Array.from({ length: 16 }).map((_, i) => (
        <mesh key={i} position={[-15 + i * 2, 0.55, 0]}><boxGeometry args={[0.12, 1.1, 0.12]} /><meshStandardMaterial color="#ffffff" /></mesh>
      ))}
      {items.map(([t, bg, fg, x]) => (
        <group key={t} position={[x, 1.7, 0.1]}>
          <mesh position={[0, 0, -0.04]}><boxGeometry args={[1.5, 1.1, 0.05]} /><meshStandardMaterial color="#ffffff" /></mesh>
          <Label text={t} bg={bg} fg={fg} w={1.4} h={1.0} position={[0, 0, 0]} />
          <mesh position={[0, -0.9, -0.04]}><boxGeometry args={[0.08, 1.2, 0.05]} /><meshStandardMaterial color="#90a4ae" /></mesh>
        </group>
      ))}
    </group>
  );
}

function House() {
  const win = useMemo(
    () =>
      canvasTex(128, 128, (g) => {
        const gr = g.createLinearGradient(0, 0, 0, 128);
        gr.addColorStop(0, "#bfe6ff");
        gr.addColorStop(1, "#6bb6e8");
        g.fillStyle = "#ffffff";
        g.fillRect(0, 0, 128, 128);
        g.fillStyle = gr;
        g.fillRect(8, 8, 112, 112);
        g.fillStyle = "#ffffff";
        g.fillRect(60, 8, 8, 112);
        g.fillRect(8, 60, 112, 8);
      }),
    [],
  );
  return (
    <group position={[0, 0, -19]}>
      <mesh position={[0, 3.2, 0]} castShadow><boxGeometry args={[26, 6.4, 6]} /><meshStandardMaterial color="#fbf3e6" /></mesh>
      <mesh position={[0, 6.9, 0]} castShadow><boxGeometry args={[27, 1, 7]} /><meshStandardMaterial color="#8d5a44" /></mesh>
      <mesh position={[-15, 2, 1]} castShadow><boxGeometry args={[6, 4, 6]} /><meshStandardMaterial color="#e7f3f7" /></mesh>
      <mesh position={[-15, 4.4, 1]}><boxGeometry args={[6.6, 0.8, 6.6]} /><meshStandardMaterial color="#8d5a44" /></mesh>
      {[-9, -4.5, 4.5, 9].map((x) => (
        <mesh key={x} position={[x, 3.6, 3.02]}><planeGeometry args={[2.4, 2.4]} /><meshBasicMaterial map={win} /></mesh>
      ))}
      <mesh position={[0, 1.6, 3.02]}><planeGeometry args={[1.8, 3.2]} /><meshStandardMaterial color="#1565c0" /></mesh>
      <mesh position={[-15, 2, 4.02]}><planeGeometry args={[3, 2.4]} /><meshBasicMaterial map={win} /></mesh>
    </group>
  );
}

function Tree({ x, z, s = 1 }: { x: number; z: number; s?: number }) {
  return (
    <group position={[x, 0, z]} scale={s}>
      <mesh position={[0, 1, 0]} castShadow><cylinderGeometry args={[0.2, 0.28, 2, 8]} /><meshStandardMaterial color="#7b4f2a" /></mesh>
      <mesh position={[0, 3, 0]} castShadow><sphereGeometry args={[1.5, 12, 10]} /><meshStandardMaterial color="#3fa34d" /></mesh>
      <mesh position={[0.8, 2.5, 0.3]} castShadow><sphereGeometry args={[1.0, 12, 10]} /><meshStandardMaterial color="#4cb85a" /></mesh>
      <mesh position={[-0.7, 3.5, -0.3]} castShadow><sphereGeometry args={[1.0, 12, 10]} /><meshStandardMaterial color="#2f8f3e" /></mesh>
    </group>
  );
}

function Lounger({ x, z, ry }: { x: number; z: number; ry: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, ry, 0]}>
      <mesh position={[0, 0.3, 0]} castShadow><boxGeometry args={[0.8, 0.1, 1.6]} /><meshStandardMaterial color="#ffffff" /></mesh>
      <mesh position={[0, 0.4, -0.1]}><boxGeometry args={[0.7, 0.1, 1.2]} /><meshStandardMaterial color="#ff8a3d" /></mesh>
      <mesh position={[0, 0.62, -0.75]} rotation={[-0.7, 0, 0]}><boxGeometry args={[0.7, 0.1, 0.7]} /><meshStandardMaterial color="#ff8a3d" /></mesh>
      {[[-0.35, 0.7], [0.35, 0.7], [-0.35, -0.7], [0.35, -0.7]].map(([a, b], i) => (
        <mesh key={i} position={[a, 0.15, b]}><boxGeometry args={[0.06, 0.3, 0.06]} /><meshStandardMaterial color="#ffffff" /></mesh>
      ))}
    </group>
  );
}

function Umbrella({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 1.2, 0]}><cylinderGeometry args={[0.04, 0.04, 2.4, 8]} /><meshStandardMaterial color="#cfd8dc" /></mesh>
      <mesh position={[0, 2.5, 0]} castShadow><coneGeometry args={[1.6, 0.6, 8]} /><meshStandardMaterial color="#00b8d4" /></mesh>
      <mesh position={[0, 0.45, 0]}><cylinderGeometry args={[0.6, 0.6, 0.05, 16]} /><meshStandardMaterial color="#ffffff" /></mesh>
    </group>
  );
}

function Hedges() {
  return (
    <group position={[0, 0, -13]}>
      {Array.from({ length: 16 }).map((_, i) => (
        <mesh key={i} position={[-15 + i * 2, 0.7 + (i % 3) * 0.1, 0]} castShadow>
          <boxGeometry args={[2.1, 1.4 + (i % 3) * 0.2, 1.2]} />
          <meshStandardMaterial color={i % 2 ? "#3b9a4a" : "#46aa55"} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function Clouds() {
  return (
    <group position={[0, 28, -80]}>
      {[[-40, 6, 1.4], [10, 12, 1.8], [45, 2, 1.2], [-10, 18, 1]].map(([x, y, s], i) => (
        <group key={i} position={[x, y, 0]} scale={s}>
          <mesh><sphereGeometry args={[6, 12, 10]} /><meshBasicMaterial color="#ffffff" /></mesh>
          <mesh position={[7, -1, 0]}><sphereGeometry args={[5, 12, 10]} /><meshBasicMaterial color="#ffffff" /></mesh>
          <mesh position={[-7, -1.5, 0]}><sphereGeometry args={[4.5, 12, 10]} /><meshBasicMaterial color="#ffffff" /></mesh>
        </group>
      ))}
    </group>
  );
}

export function World() {
  const light = useRef<THREE.DirectionalLight>(null);
  useEffect(() => {
    const l = light.current;
    if (!l) return;
    l.shadow.camera.left = -24;
    l.shadow.camera.right = 24;
    l.shadow.camera.top = 24;
    l.shadow.camera.bottom = -24;
    l.shadow.camera.far = 80;
    l.shadow.camera.updateProjectionMatrix();
    l.shadow.bias = -0.0004;
  }, []);
  return (
    <>
      <hemisphereLight args={["#cfeeff", "#f4ead2", 1.05]} />
      <directionalLight ref={light} position={[10, 18, 9]} intensity={2.3} castShadow shadow-mapSize={[2048, 2048]} />
      <Pool />
      <Ladder />
      <Tower />
      <RescuePost />
      <Signs />
      <House />
      <Hedges />
      <Tree x={-14} z={-10} s={1.1} />
      <Tree x={14} z={-10} s={1.2} />
      <Tree x={15} z={7} />
      <Tree x={-15} z={9} s={0.9} />
      <Lounger x={10.5} z={7} ry={0.2} />
      <Lounger x={12} z={7.4} ry={0.1} />
      <Umbrella x={11.3} z={9} />
      <Lounger x={-10} z={7.5} ry={-0.2} />
      <Umbrella x={-11.2} z={9.4} />
      <Clouds />
    </>
  );
}
