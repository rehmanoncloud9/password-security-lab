import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, RoundedBox } from "@react-three/drei";
import type { Group } from "three";
import { riskBandFromScore } from "@psa/core";
import { SceneStudio } from "./SceneStudio";
import { SpatialMeter3D } from "./SpatialMeter3D";

const BAND_COLOR = {
  Low: "#30c46b",
  Moderate: "#f5a623",
  High: "#ff724c",
  Critical: "#e5484d",
} as const;

function RiskTerrain({
  likelihood,
  impact,
  afterLikelihood,
}: {
  likelihood: number;
  impact: number;
  afterLikelihood: number;
}) {
  const group = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (group.current) group.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.25) * 0.25 + 0.55;
  });

  const pitch = 0.62;
  const offset = -2 * pitch;

  return (
    <group ref={group} position={[0, -0.85, 0]}>
      <RoundedBox args={[3.5, 0.16, 3.5]} radius={0.05} position={[0, -0.08, 0]}>
        <meshStandardMaterial color="#1f2533" metalness={0.85} roughness={0.25} />
      </RoundedBox>

      {[1, 2, 3, 4, 5].map((l) =>
        [1, 2, 3, 4, 5].map((imp) => {
          const score = l * imp;
          const band = riskBandFromScore(score);
          const color = BAND_COLOR[band];
          const h = 0.18 + (score / 25) * 1.9;
          const isCurrent = l === likelihood && imp === impact;
          const isAfter = l === afterLikelihood && imp === impact && !isCurrent;
          const x = offset + (imp - 1) * pitch;
          const z = offset + (5 - l) * pitch;

          return (
            <group key={`${l}-${imp}`} position={[x, 0, z]}>
              <RoundedBox args={[0.42, h, 0.42]} radius={0.04} position={[0, h / 2, 0]}>
                <meshPhysicalMaterial
                  color={color}
                  emissive={isCurrent ? color : isAfter ? "#30c46b" : "#000000"}
                  emissiveIntensity={isCurrent ? 0.65 : isAfter ? 0.35 : 0.08}
                  metalness={0.45}
                  roughness={0.22}
                  clearcoat={0.7}
                />
              </RoundedBox>
              {isCurrent && (
                <Float speed={2.2} floatIntensity={0.22}>
                  <mesh position={[0, h + 0.34, 0]}>
                    <octahedronGeometry args={[0.18, 0]} />
                    <meshStandardMaterial color="#ffffff" emissive={color} emissiveIntensity={0.8} />
                  </mesh>
                </Float>
              )}
              {isAfter && (
                <mesh position={[0, h + 0.25, 0]}>
                  <torusGeometry args={[0.18, 0.03, 12, 32]} />
                  <meshStandardMaterial color="#30c46b" emissive="#30c46b" emissiveIntensity={0.7} />
                </mesh>
              )}
            </group>
          );
        }),
      )}
    </group>
  );
}

export default function RiskScene({
  likelihood,
  impact,
  afterLikelihood,
}: {
  likelihood: number;
  impact: number;
  afterLikelihood: number;
}) {
  const score = likelihood * impact;
  const band = riskBandFromScore(score);
  return (
    <Canvas camera={{ position: [0, 2.35, 4.7], fov: 42 }} dpr={[1, 1.5]} aria-hidden="true">
      <SceneStudio accentColor={BAND_COLOR[band]}>
        <RiskTerrain likelihood={likelihood} impact={impact} afterLikelihood={afterLikelihood} />
        <SpatialMeter3D ratio={score / 25} color={BAND_COLOR[band]} position={[0, -1.98, 2.1]} />
      </SceneStudio>
    </Canvas>
  );
}
