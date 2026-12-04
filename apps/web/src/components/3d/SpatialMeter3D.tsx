import { useMemo } from "react";

/**
 * Floor-mounted 3D calibrated arc gauge (20 segments) showing live strength,
 * resistance, or risk intensity directly inside the 3D stage.
 */
export function SpatialMeter3D({
  ratio,
  color,
  position = [0, -1.98, 1.35],
}: {
  ratio: number; // 0..1
  color: string;
  position?: [number, number, number];
}) {
  const clamped = Math.max(0, Math.min(1, ratio));
  const activeCount = Math.round(clamped * 20);
  const ticks = useMemo(() => Array.from({ length: 20 }, (_, i) => i), []);

  return (
    <group position={position} rotation={[-Math.PI / 2, 0, 0]}>
      {ticks.map((i) => {
        const angle = Math.PI * 0.85 - (i / 19) * Math.PI * 0.7;
        const r = 1.45;
        const lit = i < activeCount;
        return (
          <mesh
            key={i}
            position={[Math.cos(angle) * r, Math.sin(angle) * r, 0]}
            rotation={[0, 0, angle]}
          >
            <boxGeometry args={[0.14, 0.055, 0.04]} />
            <meshStandardMaterial
              color={lit ? color : "#2a3142"}
              emissive={lit ? color : "#000000"}
              emissiveIntensity={lit ? 0.75 : 0}
              metalness={0.6}
              roughness={0.25}
            />
          </mesh>
        );
      })}
    </group>
  );
}
