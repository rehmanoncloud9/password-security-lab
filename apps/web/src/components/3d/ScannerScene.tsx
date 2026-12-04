import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Float, RoundedBox } from "@react-three/drei";
import type { Group, Mesh } from "three";
import { SceneStudio } from "./SceneStudio";
import { TONE_COLOR, type Tone } from "./palette";

const MAX = 22;

function CharacterArc({ chars, bad }: { chars: string[]; bad: ReadonlySet<number> }) {
  const n = Math.min(chars.length, MAX);
  const radius = 2.55;
  const span = Math.min(n * 0.14, 1.9);
  return (
    <group position={[0, -1.25, 0.35]}>
      {Array.from({ length: n }, (_, i) => {
        const isBad = bad.has(i);
        const angle = n === 1 ? 0 : ((i / (n - 1)) - 0.5) * span;
        const x = Math.sin(angle) * radius;
        const z = Math.cos(angle) * radius - radius + 0.4;
        return (
          <RoundedBox
            key={i}
            args={[0.2, isBad ? 0.44 : 0.28, 0.2]}
            radius={0.04}
            position={[x, isBad ? 0.12 : 0, z]}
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

function GyroscopeScanner({ tone, active }: { tone: Tone; active: boolean }) {
  const gimbalA = useRef<Group>(null);
  const gimbalB = useRef<Group>(null);
  const outer = useRef<Group>(null);
  const beam = useRef<Mesh>(null);
  const c = TONE_COLOR[tone];

  const blades = useMemo(() => Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2), []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const speed = active ? (tone === "red" ? 1.5 : 0.65) : 0.2;
    if (outer.current) outer.current.rotation.z = t * 0.18;
    if (gimbalA.current) {
      gimbalA.current.rotation.x = Math.sin(t * speed) * 0.42;
      gimbalA.current.rotation.y = t * speed * 0.6;
    }
    if (gimbalB.current) {
      gimbalB.current.rotation.y = -t * speed * 0.85;
      gimbalB.current.rotation.z = Math.cos(t * speed * 0.7) * 0.35;
    }
    if (beam.current) {
      beam.current.position.y = active ? Math.sin(t * 2.6) * 1.15 : 0;
    }
  });

  return (
    <group position={[0, 0.25, 0]}>
      {/* Outer machined titanium ring + 24 aperture blades */}
      <group ref={outer}>
        <mesh>
          <torusGeometry args={[1.65, 0.06, 24, 96]} />
          <meshStandardMaterial color="#8f9bb2" metalness={0.9} roughness={0.18} />
        </mesh>
        {blades.map((ang, i) => (
          <mesh key={i} position={[Math.cos(ang) * 1.78, Math.sin(ang) * 1.78, 0]} rotation={[0, 0, ang]}>
            <boxGeometry args={[0.1, 0.025, 0.06]} />
            <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.65} />
          </mesh>
        ))}
      </group>

      {/* Gimbal A */}
      <group ref={gimbalA}>
        <mesh>
          <torusGeometry args={[1.34, 0.045, 20, 80]} />
          <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.55} metalness={0.6} roughness={0.22} />
        </mesh>
      </group>

      {/* Gimbal B */}
      <group ref={gimbalB}>
        <mesh>
          <torusGeometry args={[1.02, 0.035, 18, 64]} />
          <meshStandardMaterial color="#d2dcf0" metalness={0.85} roughness={0.15} />
        </mesh>
      </group>

      {/* Central physical refractive glass core */}
      <mesh>
        <icosahedronGeometry args={[0.58, 1]} />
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

      {/* Volumetric laser scan plane */}
      <mesh ref={beam} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.72, 1.56, 64]} />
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
    const tx = 0;
    const ty = visualMode === "lattice" ? 2.65 : 0.35;
    const tz = visualMode === "lattice" ? 5.25 : 4.9;
    camera.position.x += (tx - camera.position.x) * 0.1;
    camera.position.y += (ty - camera.position.y) * 0.1;
    camera.position.z += (tz - camera.position.z) * 0.1;
    camera.lookAt(0, visualMode === "lattice" ? -0.15 : 0, 0);
  });
  return null;
}

export default function ScannerScene({
  password,
  tone,
  badIndexes,
  visualMode = "scanner",
  digestHex = "",
  changedIndexes,
}: {
  password: string;
  tone: Tone;
  badIndexes: ReadonlySet<number>;
  visualMode?: "scanner" | "lattice";
  digestHex?: string;
  changedIndexes?: ReadonlySet<number>;
}) {
  const chars = Array.from(password);
  const accent = visualMode === "lattice" ? "#5d9eff" : TONE_COLOR[tone];

  return (
    <Canvas camera={{ position: [0, 0.35, 4.9], fov: 42 }} dpr={[1, 1.5]} aria-hidden="true">
      <CameraRig visualMode={visualMode} />
      <SceneStudio accentColor={accent}>
        {visualMode === "lattice" ? (
          <Sha256Lattice hex={digestHex} changed={changedIndexes ?? new Set()} />
        ) : (
          <>
            <Float speed={1.1} rotationIntensity={0.08} floatIntensity={0.16}>
              <GyroscopeScanner tone={tone} active={chars.length > 0} />
            </Float>
            <CharacterArc chars={chars} bad={badIndexes} />
          </>
        )}
      </SceneStudio>
    </Canvas>
  );
}
