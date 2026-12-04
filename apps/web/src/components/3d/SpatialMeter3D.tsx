import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Object3D, type InstancedMesh } from "three";
import { clamp01, damp, safeDt } from "./kit/math";

const N = 20;
const R = 1.45;

/**
 * Floor-mounted calibrated arc gauge. Two instanced meshes (dim track + lit fill)
 * = 2 draw calls instead of 20 meshes/materials; the fill eases smoothly to the value.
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
  const track = useRef<InstancedMesh>(null);
  const fill = useRef<InstancedMesh>(null);
  const shown = useRef(0);
  const target = clamp01(ratio) * N;

  const mats = useMemo(() => {
    const o = new Object3D();
    return Array.from({ length: N }, (_, i) => {
      const angle = Math.PI * 0.85 - (i / (N - 1)) * Math.PI * 0.7;
      o.position.set(Math.cos(angle) * R, Math.sin(angle) * R, 0);
      o.rotation.set(0, 0, angle);
      o.updateMatrix();
      return o.matrix.clone();
    });
  }, []);

  useLayoutEffect(() => {
    mats.forEach((m, i) => {
      track.current?.setMatrixAt(i, m);
      fill.current?.setMatrixAt(i, m);
    });
    if (track.current) track.current.instanceMatrix.needsUpdate = true;
    if (fill.current) fill.current.instanceMatrix.needsUpdate = true;
  }, [mats]);

  useFrame((_, dt) => {
    shown.current = damp(shown.current, target, 6, safeDt(dt));
    if (fill.current) fill.current.count = Math.max(0, Math.min(N, Math.round(shown.current)));
  });

  return (
    <group position={position} rotation={[-Math.PI / 2, 0, 0]}>
      <instancedMesh ref={track} args={[undefined, undefined, N]} frustumCulled={false}>
        <boxGeometry args={[0.14, 0.055, 0.04]} />
        <meshStandardMaterial color="#2a3142" metalness={0.6} roughness={0.3} />
      </instancedMesh>
      <instancedMesh ref={fill} args={[undefined, undefined, N]} frustumCulled={false} position={[0, 0, 0.012]}>
        <boxGeometry args={[0.14, 0.055, 0.05]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.9} metalness={0.5} roughness={0.25} />
      </instancedMesh>
      {/* faint arc track */}
      <mesh position={[0, 0, -0.012]}>
        <ringGeometry args={[R - 0.13, R + 0.13, 64, 1, Math.PI * 0.12, Math.PI * 0.76]} />
        <meshBasicMaterial color={color} transparent opacity={0.07} depthWrite={false} />
      </mesh>
    </group>
  );
}
