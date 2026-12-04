import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import type { Group } from "three";
import { SceneStudio } from "./SceneStudio";
import { SpatialMeter3D } from "./SpatialMeter3D";

export type StorageKind = "plaintext" | "base64" | "aes-gcm" | "sha256" | "sha256-salt" | "pbkdf2";

function DualStreamRefinery({ kind }: { kind: StorageKind }) {
  const rotor = useRef<Group>(null);
  const saltA = useRef<Group>(null);
  const saltB = useRef<Group>(null);

  const sameOutput = kind === "plaintext" || kind === "base64" || kind === "sha256";
  const color =
    kind === "plaintext"
      ? "#e5484d"
      : kind === "base64" || kind === "sha256"
        ? "#f5a623"
        : kind === "aes-gcm"
          ? "#4d94ff"
          : "#30c46b";

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (rotor.current) rotor.current.rotation.y = t * (kind === "pbkdf2" ? 1.8 : 0.7);
    if (saltA.current) saltA.current.position.y = 0.72 + Math.sin(t * 2.5) * 0.14;
    if (saltB.current) saltB.current.position.y = -0.1 + Math.cos(t * 2.5) * 0.14;
  });

  return (
    <group position={[0, 0.1, 0]}>
      {/* Alice (upper stream) and Bob (lower stream) identical inputs */}
      <RoundedBox args={[0.48, 0.32, 0.32]} radius={0.05} position={[-1.95, 0.58, 0]}>
        <meshStandardMaterial color="#cfd8ea" metalness={0.5} roughness={0.25} />
      </RoundedBox>
      <RoundedBox args={[0.48, 0.32, 0.32]} radius={0.05} position={[-1.95, -0.58, 0]}>
        <meshStandardMaterial color="#cfd8ea" metalness={0.5} roughness={0.25} />
      </RoundedBox>

      {/* Salt Crystal Injectors for Salted / PBKDF2 */}
      {(kind === "sha256-salt" || kind === "pbkdf2") && (
        <>
          <group ref={saltA} position={[-1.1, 0.72, 0]}>
            <RoundedBox args={[0.26, 0.26, 0.26]} radius={0.04}>
              <meshStandardMaterial color="#30c46b" emissive="#30c46b" emissiveIntensity={0.5} />
            </RoundedBox>
          </group>
          <group ref={saltB} position={[-1.1, -0.1, 0]}>
            <RoundedBox args={[0.26, 0.26, 0.26]} radius={0.04}>
              <meshStandardMaterial color="#58b8ff" emissive="#4d94ff" emissiveIntensity={0.5} />
            </RoundedBox>
          </group>
        </>
      )}

      {/* Central Cryptographic Chamber */}
      <group ref={rotor} position={[0, 0, 0]}>
        {kind === "plaintext" && (
          <RoundedBox args={[1.1, 1.55, 0.65]} radius={0.08}>
            <meshPhysicalMaterial color={color} transparent opacity={0.28} roughness={0.12} />
          </RoundedBox>
        )}
        {kind === "base64" && (
          <group>
            <mesh position={[0, 0.45, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.44, 0.44, 0.4, 16]} />
              <meshStandardMaterial color={color} metalness={0.7} roughness={0.22} />
            </mesh>
            <mesh position={[0, -0.45, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.44, 0.44, 0.4, 16]} />
              <meshStandardMaterial color={color} metalness={0.7} roughness={0.22} />
            </mesh>
          </group>
        )}
        {kind === "aes-gcm" && (
          <group>
            <RoundedBox args={[1.0, 1.25, 0.85]} radius={0.09}>
              <meshStandardMaterial color={color} metalness={0.68} roughness={0.22} />
            </RoundedBox>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.82, 0.05, 18, 48]} />
              <meshStandardMaterial color="#a6c8ff" emissive="#4d94ff" emissiveIntensity={0.5} />
            </mesh>
          </group>
        )}
        {(kind === "sha256" || kind === "sha256-salt") && (
          <mesh>
            <octahedronGeometry args={[0.88, 0]} />
            <meshPhysicalMaterial color={color} emissive={color} emissiveIntensity={0.32} metalness={0.55} roughness={0.18} clearcoat={1} />
          </mesh>
        )}
        {kind === "pbkdf2" && (
          <group>
            {[-0.45, -0.22, 0, 0.22, 0.45].map((y, idx) => (
              <mesh key={idx} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.78 - Math.abs(idx - 2) * 0.1, 0.045, 16, 48]} />
                <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.45} metalness={0.75} roughness={0.2} />
              </mesh>
            ))}
          </group>
        )}
      </group>

      {/* Output Streams: Identical vs Divergent */}
      <RoundedBox args={[0.56, 0.36, 0.36]} radius={0.05} position={[1.95, 0.58, 0]}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} metalness={0.5} roughness={0.25} />
      </RoundedBox>
      <RoundedBox args={[0.56, 0.36, 0.36]} radius={0.05} position={[1.95, -0.58, 0]}>
        <meshStandardMaterial
          color={sameOutput ? color : "#58b8ff"}
          emissive={sameOutput ? color : "#4d94ff"}
          emissiveIntensity={0.35}
          metalness={0.5}
          roughness={0.25}
        />
      </RoundedBox>
    </group>
  );
}

export default function StorageMachineScene({ kind }: { kind: StorageKind }) {
  const accent =
    kind === "plaintext" ? "#e5484d" : kind === "base64" || kind === "sha256" ? "#f5a623" : kind === "aes-gcm" ? "#4d94ff" : "#30c46b";
  const ratio =
    kind === "plaintext" ? 0.05 : kind === "base64" ? 0.15 : kind === "sha256" ? 0.4 : kind === "aes-gcm" ? 0.72 : kind === "sha256-salt" ? 0.85 : 1;
  return (
    <Canvas camera={{ position: [0.3, 0.9, 4.9], fov: 42 }} dpr={[1, 1.5]} aria-hidden="true">
      <SceneStudio accentColor={accent}>
        <DualStreamRefinery kind={kind} />
        <SpatialMeter3D ratio={ratio} color={accent} position={[0, -1.98, 1.55]} />
      </SceneStudio>
    </Canvas>
  );
}
