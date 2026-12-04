import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import type { Group } from "three";

export type AttackerStance = "breaching" | "probing" | "repelled" | "idle";

const STANCE_COLOR: Record<AttackerStance, string> = {
  breaching: "#ff4d5a",
  probing: "#f5a623",
  repelled: "#58d688",
  idle: "#7f8798",
};

/**
 * Sleek industrial 3D attacker silhouette that walks along the vault corridor.
 * Moves into the vault (z <= 0) when the password is weak/breached, and is pushed
 * back down the corridor (z >= +3.5) as password strength increases.
 */
export function AttackerFigure({
  targetZ,
  stance,
  x = 0,
}: {
  targetZ: number;
  stance: AttackerStance;
  x?: number;
}) {
  const root = useRef<Group>(null);
  const leftLeg = useRef<Group>(null);
  const rightLeg = useRef<Group>(null);
  const leftArm = useRef<Group>(null);
  const rightArm = useRef<Group>(null);

  const visorColor = STANCE_COLOR[stance];

  useFrame(({ clock }) => {
    if (!root.current) return;
    const dz = targetZ - root.current.position.z;
    root.current.position.z += dz * 0.08;

    const moving = Math.abs(dz) > 0.04 || stance === "probing";
    const t = clock.getElapsedTime();
    const stride = moving ? Math.sin(t * 7.5) * 0.35 : 0;

    if (leftLeg.current) leftLeg.current.rotation.x = stride;
    if (rightLeg.current) rightLeg.current.rotation.x = -stride;
    if (leftArm.current) leftArm.current.rotation.x = -stride * 0.7;
    if (rightArm.current) {
      rightArm.current.rotation.x = stance === "probing" ? -0.65 + Math.sin(t * 6) * 0.15 : stride * 0.7;
    }
    root.current.position.y = -1.18 + (moving ? Math.abs(Math.sin(t * 7.5)) * 0.04 : 0);
  });

  return (
    <group ref={root} position={[x, -1.18, targetZ]}>
      {/* Torso */}
      <RoundedBox args={[0.42, 0.56, 0.24]} radius={0.06} position={[0, 0.28, 0]}>
        <meshStandardMaterial color="#1f2533" metalness={0.78} roughness={0.28} />
      </RoundedBox>

      {/* Head + Visor */}
      <group position={[0, 0.72, 0]}>
        <RoundedBox args={[0.26, 0.26, 0.26]} radius={0.07}>
          <meshStandardMaterial color="#2a3142" metalness={0.85} roughness={0.22} />
        </RoundedBox>
        <mesh position={[0, 0.02, -0.135]}>
          <boxGeometry args={[0.2, 0.065, 0.02]} />
          <meshStandardMaterial color={visorColor} emissive={visorColor} emissiveIntensity={1.1} />
        </mesh>
      </group>

      {/* Arms */}
      <group ref={leftArm} position={[-0.28, 0.48, 0]}>
        <RoundedBox args={[0.11, 0.44, 0.12]} radius={0.04} position={[0, -0.18, 0]}>
          <meshStandardMaterial color="#2d3548" metalness={0.75} roughness={0.3} />
        </RoundedBox>
      </group>
      <group ref={rightArm} position={[0.28, 0.48, 0]}>
        <RoundedBox args={[0.11, 0.44, 0.12]} radius={0.04} position={[0, -0.18, 0]}>
          <meshStandardMaterial color="#2d3548" metalness={0.75} roughness={0.3} />
        </RoundedBox>
      </group>

      {/* Legs */}
      <group ref={leftLeg} position={[-0.11, 0, 0]}>
        <RoundedBox args={[0.14, 0.46, 0.15]} radius={0.04} position={[0, -0.23, 0]}>
          <meshStandardMaterial color="#171c26" metalness={0.7} roughness={0.35} />
        </RoundedBox>
      </group>
      <group ref={rightLeg} position={[0.11, 0, 0]}>
        <RoundedBox args={[0.14, 0.46, 0.15]} radius={0.04} position={[0, -0.23, 0]}>
          <meshStandardMaterial color="#171c26" metalness={0.7} roughness={0.35} />
        </RoundedBox>
      </group>
    </group>
  );
}
