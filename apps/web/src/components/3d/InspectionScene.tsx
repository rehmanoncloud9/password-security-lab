import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, RoundedBox } from "@react-three/drei";
import type { Group } from "three";
import type { RepairKind } from "@psa/core";
import { SceneStudio } from "./SceneStudio";
import { SpatialMeter3D } from "./SpatialMeter3D";

function InspectionArtifact({ kind, clean }: { kind: RepairKind | "clean"; clean: boolean }) {
  const root = useRef<Group>(null);
  const laser = useRef<Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (root.current) root.current.rotation.y = Math.sin(t * 0.45) * 0.32;
    if (laser.current) laser.current.position.x = Math.sin(t * 1.8) * 1.25;
  });

  if (clean || kind === "clean") {
    return (
      <Float speed={1.2} floatIntensity={0.25}>
        <group ref={root}>
          <mesh>
            <icosahedronGeometry args={[0.95, 1]} />
            <meshPhysicalMaterial color="#30c46b" emissive="#124a28" metalness={0.3} roughness={0.12} clearcoat={1} />
          </mesh>
          <mesh rotation={[Math.PI / 3, 0, 0]}>
            <torusGeometry args={[1.45, 0.04, 18, 72]} />
            <meshStandardMaterial color="#8fdba9" metalness={0.85} roughness={0.18} />
          </mesh>
        </group>
      </Float>
    );
  }

  return (
    <group ref={root}>
      {kind === "extend-length" && (
        <group>
          {[-1.0, -0.5, 0, 0.5, 1.0].map((x, idx) => (
            <group key={idx} position={[x, 0, 0]}>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.42, 0.42, 0.36, 24]} />
                <meshStandardMaterial color={idx < 3 ? "#e5484d" : "#8f9bb2"} metalness={0.82} roughness={0.22} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {kind === "break-repeat" && (
        <group>
          {[-0.9, -0.45, 0, 0.45, 0.9].map((x, idx) => (
            <RoundedBox key={idx} args={[0.36, 0.72, 0.42]} radius={0.05} position={[x * 0.72, 0, 0]}>
              <meshPhysicalMaterial color="#e5484d" emissive="#591216" metalness={0.45} roughness={0.22} clearcoat={0.7} />
            </RoundedBox>
          ))}
        </group>
      )}

      {(kind === "break-sequence" || kind === "replace-walk") && (
        <group>
          {[-1.2, -0.4, 0.4, 1.2].map((x, idx) => (
            <RoundedBox
              key={idx}
              args={[0.55, 0.75, 0.25]}
              radius={0.05}
              position={[x, -0.15 + idx * 0.14, 0]}
              rotation={[0, 0, -0.22 - idx * 0.08]}
            >
              <meshStandardMaterial color="#f5a623" emissive="#4d2e00" metalness={0.55} roughness={0.24} />
            </RoundedBox>
          ))}
        </group>
      )}

      {(kind === "replace-common" || kind === "remove-year" || kind === "randomize-words" || kind === "add-variety") && (
        <group>
          {[-0.6, -0.2, 0.2, 0.6].map((z, idx) => (
            <RoundedBox
              key={idx}
              args={[1.6, 0.95, 0.12]}
              radius={0.05}
              position={[idx * 0.15 - 0.2, idx === 3 ? 0.28 : 0, z]}
            >
              <meshPhysicalMaterial
                color={idx === 3 ? "#e5484d" : "#6c7891"}
                emissive={idx === 3 ? "#e5484d" : "#000000"}
                emissiveIntensity={idx === 3 ? 0.35 : 0}
                metalness={0.5}
                roughness={0.22}
              />
            </RoundedBox>
          ))}
        </group>
      )}

      {/* Sweeping inspection beam */}
      <group ref={laser}>
        <mesh>
          <boxGeometry args={[0.04, 1.9, 1.9]} />
          <meshBasicMaterial color="#ff4d5a" transparent opacity={0.18} />
        </mesh>
      </group>
    </group>
  );
}

export default function InspectionScene({
  kind,
  clean,
  score = 0,
}: {
  kind: RepairKind | "clean";
  clean: boolean;
  score?: number;
}) {
  const color = clean ? "#30c46b" : "#e5484d";
  return (
    <Canvas camera={{ position: [0.4, 0.65, 4.4], fov: 42 }} dpr={[1, 1.5]} aria-hidden="true">
      <SceneStudio accentColor={color}>
        <InspectionArtifact kind={kind} clean={clean} />
        <SpatialMeter3D ratio={score / 100} color={color} position={[0, -1.98, 1.35]} />
      </SceneStudio>
    </Canvas>
  );
}
