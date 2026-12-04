import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Float, RoundedBox } from "@react-three/drei";
import type { Group, Mesh } from "three";
import { SceneStudio } from "./SceneStudio";
import { AttackerFigure, type AttackerStance } from "./AttackerFigure";
import { SpatialMeter3D } from "./SpatialMeter3D";
import { TONE_COLOR, type Tone } from "./palette";

const MAX = 22;

function CharacterArc({ chars, bad }: { chars: string[]; bad: ReadonlySet<number> }) {
  const n = Math.min(chars.length, MAX);
  const radius = 2.55;
  const span = Math.min(n * 0.14, 1.9);
  return (
    <group position={[0, -1.3, 0.2]}>
      {Array.from({ length: n }, (_, i) => {
        const isBad = bad.has(i);
        const angle = n === 1 ? 0 : ((i / (n - 1)) - 0.5) * span;
        const x = Math.sin(angle) * radius;
        const z = Math.cos(angle) * radius - radius + 0.4;
        return (
          <RoundedBox
            key={i}
            args={[0.18, isBad ? 0.38 : 0.24, 0.18]}
            radius={0.04}
            position={[x, isBad ? 0.1 : 0, z]}
            rotation={[0, -angle, 0]}
          >
            <meshPhysicalMaterial
              color={isBad ? TONE_COLOR.red : "#c9d4e8"}
              emissive={isBad ? TONE_COLOR.red : "#1d2940"}
              emissiveIntensity={isBad ? 0.55 : 0.12}
              metalness={0.55}
              roughness={0.18}
              clearcoat={0.8}
            />
          </RoundedBox>
        );
      })}
    </group>
  );
}

function GyroscopeVaultGate({ tone, active, score }: { tone: Tone; active: boolean; score: number }) {
  const gimbalA = useRef<Group>(null);
  const gimbalB = useRef<Group>(null);
  const outer = useRef<Group>(null);
  const beam = useRef<Mesh>(null);
  const c = TONE_COLOR[tone];
  const openGap = active && score < 30 ? 0.45 : 0;

  const blades = useMemo(() => Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2), []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const speed = active ? (tone === "red" ? 1.5 : 0.65) : 0.2;
    if (outer.current) outer.current.rotation.z = t * 0.18;
    if (gimbalA.current) {
      gimbalA.current.rotation.x = Math.sin(t * speed) * 0.35;
      gimbalA.current.rotation.y = t * speed * 0.55;
    }
    if (gimbalB.current) {
      gimbalB.current.rotation.y = -t * speed * 0.8;
      gimbalB.current.rotation.z = Math.cos(t * speed * 0.7) * 0.3;
    }
    if (beam.current) {
      beam.current.position.y = active ? Math.sin(t * 2.4) * 1.05 : 0;
    }
  });

  return (
    <group position={[0, 0.2, -0.75]}>
      <group ref={outer}>
        <mesh>
          <torusGeometry args={[1.55, 0.06, 24, 96]} />
          <meshStandardMaterial color="#8f9bb2" metalness={0.9} roughness={0.18} />
        </mesh>
        {blades.map((ang, i) => (
          <mesh key={i} position={[Math.cos(ang) * 1.68, Math.sin(ang) * 1.68, 0]} rotation={[0, 0, ang]}>
            <boxGeometry args={[0.1, 0.025, 0.06]} />
            <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.65} />
          </mesh>
        ))}
      </group>

      <group ref={gimbalA} position={[-openGap, 0, 0]}>
        <mesh>
          <torusGeometry args={[1.24, 0.045, 20, 80]} />
          <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.55} metalness={0.6} roughness={0.22} />
        </mesh>
      </group>

      <group ref={gimbalB} position={[openGap, 0, 0]}>
        <mesh>
          <torusGeometry args={[0.92, 0.035, 18, 64]} />
          <meshStandardMaterial color="#d2dcf0" metalness={0.85} roughness={0.15} />
        </mesh>
      </group>

      {!(active && score < 30) && (
        <mesh>
          <icosahedronGeometry args={[0.52, 1]} />
          <meshPhysicalMaterial
            color={c}
            emissive={c}
            emissiveIntensity={active ? 0.35 : 0.15}
            metalness={0.15}
            roughness={0.08}
            clearcoat={1}
            transmission={0.45}
            thickness={0.8}
          />
        </mesh>
      )}

      <mesh ref={beam} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.68, 1.48, 64]} />
        <meshBasicMaterial color={c} transparent opacity={active ? 0.35 : 0.12} side={2} />
      </mesh>
    </group>
  );
}

function Sha256Lattice({ hex, changed }: { hex: string; changed: ReadonlySet<number> }) {
  const group = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (group.current) group.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.25) * 0.28 + 0.45;
  });

  const vals = useMemo(() => {
    const norm = (hex || "0".repeat(64)).padEnd(64, "0").slice(0, 64);
    return Array.from(norm, (c) => parseInt(c, 16) || 0);
  }, [hex]);

  const pitch = 0.44;
  const offset = -3.5 * pitch;

  return (
    <group ref={group} position={[0, -0.7, 0]}>
      <RoundedBox args={[3.9, 0.18, 3.9]} radius={0.05} position={[0, -0.09, 0]}>
        <meshStandardMaterial color="#1f2533" metalness={0.85} roughness={0.24} />
      </RoundedBox>
      {vals.map((v, i) => {
        const row = Math.floor(i / 8);
        const col = i % 8;
        const h = 0.2 + (v / 15) * 1.65;
        const hit = changed.has(i);
        return (
          <RoundedBox
            key={i}
            args={[0.28, h, 0.28]}
            radius={0.035}
            position={[offset + col * pitch, h / 2, offset + row * pitch]}
          >
            <meshPhysicalMaterial
              color={hit ? "#ff4d5a" : "#5d9eff"}
              emissive={hit ? "#ff3b4a" : "#1c3d75"}
              emissiveIntensity={hit ? 0.75 : 0.25}
              metalness={0.45}
              roughness={0.2}
              clearcoat={0.7}
            />
          </RoundedBox>
        );
      })}
    </group>
  );
}

function CameraRig({ visualMode }: { visualMode: "scanner" | "lattice" }) {
  const { camera } = useThree();
  useFrame(() => {
    const tx = visualMode === "lattice" ? 0 : 0.85;
    const ty = visualMode === "lattice" ? 2.65 : 0.55;
    const tz = visualMode === "lattice" ? 5.25 : 5.35;
    camera.position.x += (tx - camera.position.x) * 0.1;
    camera.position.y += (ty - camera.position.y) * 0.1;
    camera.position.z += (tz - camera.position.z) * 0.1;
    camera.lookAt(0, visualMode === "lattice" ? -0.15 : -0.2, 0.5);
  });
  return null;
}

export default function ScannerScene({
  password,
  tone,
  badIndexes,
  score = 0,
  visualMode = "scanner",
  digestHex = "",
  changedIndexes,
}: {
  password: string;
  tone: Tone;
  badIndexes: ReadonlySet<number>;
  score?: number;
  visualMode?: "scanner" | "lattice";
  digestHex?: string;
  changedIndexes?: ReadonlySet<number>;
}) {
  const chars = Array.from(password);
  const active = chars.length > 0;
  const accent = visualMode === "lattice" ? "#5d9eff" : TONE_COLOR[tone];

  const attackerZ = !active ? 2.9 : score < 30 ? -0.35 : score < 70 ? 1.45 : 3.9;
  const stance: AttackerStance = !active
    ? "idle"
    : score < 30
      ? "breaching"
      : score < 70
        ? "probing"
        : "repelled";

  return (
    <Canvas camera={{ position: [0.85, 0.55, 5.35], fov: 42 }} dpr={[1, 1.5]} aria-hidden="true">
      <CameraRig visualMode={visualMode} />
      <SceneStudio accentColor={accent}>
        {visualMode === "lattice" ? (
          <>
            <Sha256Lattice hex={digestHex} changed={changedIndexes ?? new Set()} />
            <SpatialMeter3D
              ratio={(changedIndexes?.size ?? 0) / 64}
              color="#ff4d5a"
              position={[0, -1.98, 2.25]}
            />
          </>
        ) : (
          <>
            <Float speed={1.0} rotationIntensity={0.05} floatIntensity={0.12}>
              <GyroscopeVaultGate tone={tone} active={active} score={score} />
            </Float>
            <CharacterArc chars={chars} bad={badIndexes} />
            <AttackerFigure targetZ={attackerZ} stance={stance} />
            <SpatialMeter3D ratio={active ? score / 100 : 0} color={TONE_COLOR[tone]} />
          </>
        )}
      </SceneStudio>
    </Canvas>
  );
}
