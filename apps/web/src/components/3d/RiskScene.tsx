import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import { Color, Object3D, type Group, type InstancedMesh, type Mesh } from "three";
import { riskBandFromScore } from "@psa/core";
import { Boxes, type BoxItem } from "./kit/Boxes";
import { roundedBox } from "./kit/geo";
import { SceneStudio } from "./SceneStudio";
import { Stage3D } from "./kit/Stage3D";
import { SpatialMeter3D } from "./SpatialMeter3D";
import { damp, FLOOR_Y, safeDt } from "./kit/math";

const BAND_COLOR = {
  Low: "#30c46b",
  Moderate: "#f5a623",
  High: "#ff724c",
  Critical: "#e5484d",
} as const;

const PITCH = 0.62;
const OFFSET = -2 * PITCH;
const clampLevel = (n: number): number => (Number.isFinite(n) ? Math.min(5, Math.max(1, Math.round(n))) : 1);
const BEAD_GEO = roundedBox(0.065, 0.065, 0.065, 0.025);
const PAD_GEO = roundedBox(0.48, 0.02, 0.48, 0.008);
const TICK_GEO = roundedBox(0.14, 0.03, 0.06, 0.01);
const ARC_STEPS = 10;

interface Cell {
  l: number;
  imp: number;
  x: number;
  z: number;
  h: number;
  color: Color;
}

const CELLS: readonly Cell[] = (() => {
  const out: Cell[] = [];
  for (let l = 1; l <= 5; l++)
    for (let imp = 1; imp <= 5; imp++) {
      const score = l * imp;
      out.push({
        l,
        imp,
        x: OFFSET + (imp - 1) * PITCH,
        z: OFFSET + (5 - l) * PITCH,
        h: 0.18 + (score / 25) * 1.9,
        color: new Color(BAND_COLOR[riskBandFromScore(score)]),
      });
    }
  return out;
})();

const CELL_PADS: readonly BoxItem[] = CELLS.map((c) => ({ p: [c.x, 0.01, c.z] as const }));

function RiskTerrain({ likelihood, impact, afterLikelihood }: { likelihood: number; impact: number; afterLikelihood: number }) {
  const group = useRef<Group>(null);
  const mesh = useRef<InstancedMesh>(null);
  const arcMesh = useRef<InstancedMesh>(null);
  const targetRing = useRef<Mesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const tmp = useMemo(() => new Color(), []);
  const grow = useRef(CELLS.map(() => 0));
  const allDone = useRef(false);
  const rot = useRef(0.55);
  const l0 = clampLevel(likelihood);
  const i0 = clampLevel(impact);
  const a0 = clampLevel(afterLikelihood);
  const cur = CELLS.find((c) => c.l === l0 && c.imp === i0)!;
  const after = a0 !== l0 ? CELLS.find((c) => c.l === a0 && c.imp === i0) : undefined;

  const impactTicks = useMemo<BoxItem[]>(
    () => [1, 2, 3, 4, 5].map((imp) => ({ p: [OFFSET + (imp - 1) * PITCH, 0.015, 1.62] as const, s: [1, 1, imp === i0 ? 1.8 : 1] as const })),
    [i0],
  );
  const likelihoodTicks = useMemo<BoxItem[]>(
    () => [1, 2, 3, 4, 5].map((l) => ({ p: [-1.62, 0.015, OFFSET + (5 - l) * PITCH] as const, ry: Math.PI / 2, s: [1, 1, l === l0 ? 1.8 : 1] as const })),
    [l0],
  );

  const arcPoints = useMemo(() => {
    if (!after) return [];
    const y0 = cur.h + 0.36;
    const y1 = after.h + 0.24;
    return Array.from({ length: ARC_STEPS }, (_, idx) => {
      const t = (idx + 1) / (ARC_STEPS + 1);
      return {
        x: cur.x + (after.x - cur.x) * t,
        z: cur.z + (after.z - cur.z) * t,
        y: y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 0.44,
      };
    });
  }, [cur, after]);

  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    CELLS.forEach((c, i) => {
      const isCur = c === cur;
      const isAfter = c === after;
      const sameCol = c.imp === i0;
      const mult = isCur ? 1.35 : isAfter ? 1.05 : sameCol ? 0.78 : 0.42;
      tmp.copy(c.color).multiplyScalar(mult);
      m.setColorAt(i, tmp);
    });
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [cur, after, i0, tmp]);

  useFrame(({ clock }, rawDt) => {
    const dt = safeDt(rawDt);
    const t = clock.elapsedTime;
    if (group.current) {
      rot.current = damp(rot.current, Math.sin(t * 0.25) * 0.25 + 0.55, 3, dt);
      group.current.rotation.y = rot.current;
    }

    if (targetRing.current) {
      targetRing.current.rotation.z = t * 1.1;
      const s = 1 + Math.sin(t * 3) * 0.08;
      targetRing.current.scale.setScalar(s);
    }

    const am = arcMesh.current;
    if (am && arcPoints.length > 0) {
      for (let i = 0; i < arcPoints.length; i++) {
        const pt = arcPoints[i]!;
        const wave = 0.7 + 0.45 * Math.max(0, Math.sin(t * 4.5 - i * 0.55));
        dummy.position.set(pt.x, pt.y, pt.z);
        dummy.rotation.set(t * 0.8, i * 0.4, 0);
        dummy.scale.setScalar(wave);
        dummy.updateMatrix();
        am.setMatrixAt(i, dummy.matrix);
      }
      am.instanceMatrix.needsUpdate = true;
    }

    if (allDone.current) return;
    const m = mesh.current;
    if (!m) return;
    let settled = true;
    CELLS.forEach((c, i) => {
      const next = damp(grow.current[i]!, 1, 4 + i * 0.15, dt);
      grow.current[i] = next;
      if (next < 0.999) settled = false;
      dummy.position.set(c.x, (c.h * next) / 2, c.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, Math.max(0.001, c.h * next), 1);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    if (settled) allDone.current = true;
  });

  return (
    <group ref={group} position={[0, -0.85, 0]}>
      {/* Grounded podium pedestal column down to stage floor */}
      <mesh position={[0, (FLOOR_Y + 0.85) / 2 - 0.08, 0]}>
        <cylinderGeometry args={[0.95, 1.35, Math.abs(FLOOR_Y + 0.85), 32]} />
        <meshStandardMaterial color="#181d29" metalness={0.86} roughness={0.28} />
      </mesh>

      <mesh geometry={roundedBox(3.5, 0.16, 3.5, 0.05)} position={[0, -0.08, 0]} receiveShadow>
        <meshStandardMaterial color="#1f2533" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh geometry={roundedBox(3.66, 0.07, 3.66, 0.03)} position={[0, -0.13, 0]}>
        <meshStandardMaterial color="#343f56" metalness={0.9} roughness={0.2} />
      </mesh>

      {/* Recessed cell pads + Impact & Likelihood edge axis ticks */}
      <Boxes items={CELL_PADS} geometry={PAD_GEO} max={25}>
        <meshStandardMaterial color="#141824" metalness={0.7} roughness={0.35} />
      </Boxes>
      <Boxes items={impactTicks} geometry={TICK_GEO} max={5}>
        <meshStandardMaterial color="#6aa8ff" emissive="#2a5299" emissiveIntensity={0.6} />
      </Boxes>
      <Boxes items={likelihoodTicks} geometry={TICK_GEO} max={5}>
        <meshStandardMaterial color="#f5a623" emissive="#7a4c00" emissiveIntensity={0.6} />
      </Boxes>

      <instancedMesh ref={mesh} args={[undefined, undefined, CELLS.length]} castShadow>
        <boxGeometry args={[0.42, 1, 0.42]} />
        <meshPhysicalMaterial color="#ffffff" metalness={0.4} roughness={0.24} clearcoat={0.8} clearcoatRoughness={0.15} />
      </instancedMesh>

      {/* Vertical stem + floating diamond marker on current risk */}
      <mesh position={[cur.x, cur.h + 0.17, cur.z]}>
        <cylinderGeometry args={[0.015, 0.015, 0.34, 8]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.55} />
      </mesh>
      <Float key={`c${cur.l}-${cur.imp}`} speed={2.2} floatIntensity={0.18}>
        <mesh position={[cur.x, cur.h + 0.38, cur.z]} rotation={[0, 0.6, 0]}>
          <octahedronGeometry args={[0.18, 0]} />
          <meshStandardMaterial color="#ffffff" emissive={cur.color} emissiveIntensity={0.95} />
        </mesh>
      </Float>

      {after && (
        <>
          <mesh ref={targetRing} position={[after.x, after.h + 0.24, after.z]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.19, 0.032, 12, 32]} />
            <meshStandardMaterial color="#30c46b" emissive="#30c46b" emissiveIntensity={0.85} />
          </mesh>
          <instancedMesh ref={arcMesh} args={[BEAD_GEO, undefined, ARC_STEPS]} frustumCulled={false}>
            <meshStandardMaterial color="#30c46b" emissive="#30c46b" emissiveIntensity={0.95} />
          </instancedMesh>
        </>
      )}
    </group>
  );
}

export default function RiskScene({ likelihood, impact, afterLikelihood }: { likelihood: number; impact: number; afterLikelihood: number }) {
  const score = clampLevel(likelihood) * clampLevel(impact);
  const color = BAND_COLOR[riskBandFromScore(score)];
  return (
    <Stage3D camera={{ position: [0, 2.35, 4.7] }}>
      <SceneStudio accentColor={color}>
        <RiskTerrain likelihood={likelihood} impact={impact} afterLikelihood={afterLikelihood} />
        <SpatialMeter3D ratio={score / 25} color={color} position={[0, -1.98, 2.1]} />
      </SceneStudio>
    </Stage3D>
  );
}
