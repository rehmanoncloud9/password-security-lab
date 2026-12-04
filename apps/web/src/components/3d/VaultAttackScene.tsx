import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import type { Group } from "three";
import { SceneStudio } from "./SceneStudio";
import { AttackerFigure, type AttackerStance } from "./AttackerFigure";
import { SpatialMeter3D } from "./SpatialMeter3D";
import { TONE_COLOR, type Tone } from "./palette";

export type VaultState = "idle" | "probing" | "breached" | "resisted";

function ArmoredVault({
  state,
  mode,
}: {
  state: VaultState;
  mode: "dictionary" | "brute-force" | "pattern";
}) {
  const dialOuter = useRef<Group>(null);
  const dialInner = useRef<Group>(null);
  const doorGroup = useRef<Group>(null);
  const probeGroup = useRef<Group>(null);

  const tone: Tone =
    state === "breached" ? "red" : state === "probing" ? "amber" : state === "resisted" ? "green" : "blue";
  const color = TONE_COLOR[tone];
  const bolts = useMemo(() => Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2), []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const spin = state === "probing" ? 3.2 : state === "idle" ? 0.22 : 0;
    if (dialOuter.current) dialOuter.current.rotation.z = t * spin;
    if (dialInner.current) dialInner.current.rotation.z = -t * spin * 1.7;
    if (doorGroup.current) {
      const targetRot = state === "breached" ? -0.58 : 0;
      doorGroup.current.rotation.y += (targetRot - doorGroup.current.rotation.y) * 0.08;
    }
    if (probeGroup.current) {
      probeGroup.current.position.z =
        state === "probing" ? 2.4 - ((t * 2.2) % 2.1) : state === "breached" ? 0.3 : 2.35;
    }
  });

  const boltRadius = state === "breached" ? 0.92 : 1.44;

  return (
    <group position={[0, 0.15, -0.85]}>
      {/* Octagonal Heavy Steel Bulkhead */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.35]}>
        <cylinderGeometry args={[1.95, 2.05, 0.34, 8]} />
        <meshStandardMaterial color="#1f2533" metalness={0.88} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0, -0.15]}>
        <torusGeometry args={[1.66, 0.06, 20, 64]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} />
      </mesh>

      {/* Articulated Vault Door */}
      <group ref={doorGroup}>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.05]}>
          <cylinderGeometry args={[1.55, 1.55, 0.2, 48]} />
          <meshStandardMaterial color="#2f374a" metalness={0.85} roughness={0.24} />
        </mesh>

        {bolts.map((angle, i) => (
          <mesh
            key={i}
            position={[Math.cos(angle) * boltRadius, Math.sin(angle) * boltRadius, 0.02]}
            rotation={[0, 0, angle + Math.PI / 2]}
          >
            <cylinderGeometry args={[0.075, 0.075, 0.42, 16]} />
            <meshStandardMaterial color="#d2dbe9" metalness={0.92} roughness={0.16} />
          </mesh>
        ))}

        <group ref={dialOuter} position={[0, 0, 0.1]}>
          <mesh>
            <torusGeometry args={[0.98, 0.065, 20, 64]} />
            <meshStandardMaterial color="#9aa6bc" metalness={0.88} roughness={0.2} />
          </mesh>
        </group>
        <group ref={dialInner} position={[0, 0, 0.14]}>
          <mesh>
            <torusGeometry args={[0.56, 0.055, 18, 48]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} />
          </mesh>
        </group>

        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.12]}>
          <cylinderGeometry args={[0.28, 0.28, 0.16, 32]} />
          <meshPhysicalMaterial
            color={color}
            emissive={color}
            emissiveIntensity={0.45}
            metalness={0.2}
            roughness={0.1}
            clearcoat={1}
          />
        </mesh>
      </group>

      {/* Live Probe Stream */}
      <group ref={probeGroup} position={[0, -0.95, 2.2]}>
        {mode === "brute-force" ? (
          <RoundedBox args={[0.95, 0.14, 0.24]} radius={0.04}>
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.55} />
          </RoundedBox>
        ) : (
          [-0.45, 0, 0.45].map((x, idx) => (
            <RoundedBox key={idx} args={[0.38, 0.24, 0.06]} radius={0.035} position={[x, 0, idx * -0.22]}>
              <meshPhysicalMaterial
                color={state === "breached" ? TONE_COLOR.red : "#6aa8ff"}
                emissive={state === "breached" ? TONE_COLOR.red : "#1f3d73"}
                emissiveIntensity={0.35}
                metalness={0.4}
                roughness={0.25}
              />
            </RoundedBox>
          ))
        )}
      </group>
    </group>
  );
}

export default function VaultAttackScene({
  state,
  mode,
  attempts = 0,
  maxAttempts = 60_000,
}: {
  state: VaultState;
  mode: "dictionary" | "brute-force" | "pattern";
  attempts?: number;
  maxAttempts?: number;
}) {
  const accent =
    state === "breached" ? "#e5484d" : state === "probing" ? "#f5a623" : state === "resisted" ? "#30c46b" : "#4d94ff";

  const attackerZ = state === "breached" ? -0.35 : state === "probing" ? 1.85 : state === "resisted" ? 3.85 : 2.55;
  const stance: AttackerStance =
    state === "breached" ? "breaching" : state === "probing" ? "probing" : state === "resisted" ? "repelled" : "idle";
  const ratio = state === "breached" ? 0.05 : state === "resisted" ? 1 : Math.min(1, attempts / Math.max(1, maxAttempts));

  return (
    <Canvas camera={{ position: [0.95, 0.55, 5.35], fov: 42 }} dpr={[1, 1.5]} aria-hidden="true">
      <SceneStudio accentColor={accent}>
        <ArmoredVault state={state} mode={mode} />
        <AttackerFigure targetZ={attackerZ} stance={stance} />
        <SpatialMeter3D ratio={ratio} color={accent} position={[0, -1.98, 1.35]} />
      </SceneStudio>
    </Canvas>
  );
}
