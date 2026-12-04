import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, RoundedBox } from "@react-three/drei";
import type { Group, Mesh } from "three";
import { TONE_COLOR, type Tone } from "./palette";

const MAX = 24;

function Blocks({ chars, bad }: { chars: string[]; bad: ReadonlySet<number> }) {
  const n = Math.min(chars.length, MAX);
  const w = 0.42;
  return (
    <group position={[-(n - 1) * w / 2, -0.9, 0]}>
      {Array.from({ length: n }, (_, i) => (
        <RoundedBox key={i} args={[0.34, 0.34, 0.34]} radius={0.06} position={[i * w, 0, 0]}>
          <meshStandardMaterial color={bad.has(i) ? TONE_COLOR.red : "#d9dbe3"} roughness={0.35} />
        </RoundedBox>))}
    </group>
  );
}

function Scanner({ tone, active }: { tone: Tone; active: boolean }) {
  const beam = useRef<Mesh>(null);
  const ring = useRef<Group>(null);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (beam.current) beam.current.position.y = active ? Math.sin(t * 2.2) * 0.9 : 0;
    if (ring.current) ring.current.rotation.z = t * 0.3;
  });
  const c = TONE_COLOR[tone];
  return (
    <group>
      <group ref={ring}>
        <mesh><torusGeometry args={[1.5, 0.05, 16, 64]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.6} /></mesh>
      </group>
      <mesh ref={beam}><planeGeometry args={[3, 0.04]} /><meshBasicMaterial color={c} transparent opacity={0.85} /></mesh>
      <mesh position={[0, 0, -0.2]}><circleGeometry args={[1.45, 48]} /><meshStandardMaterial color={c} transparent opacity={0.08} /></mesh>
    </group>
  );
}

export default function ScannerScene({ password, tone, badIndexes }: { password: string; tone: Tone; badIndexes: ReadonlySet<number> }) {
  const chars = Array.from(password);
  return (
    <Canvas camera={{ position: [0, 0, 3.8], fov: 45 }} dpr={[1, 1.5]} aria-hidden="true">
      <ambientLight intensity={0.9} />
      <directionalLight position={[3, 4, 5]} intensity={1.2} />
      <Float speed={1.2} rotationIntensity={0.15} floatIntensity={0.3}>
        <Scanner tone={tone} active={chars.length > 0} />
      </Float>
      <Blocks chars={chars} bad={badIndexes} />
    </Canvas>
  );
}
