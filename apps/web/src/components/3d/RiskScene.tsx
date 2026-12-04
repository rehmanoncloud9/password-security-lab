import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import { Color, Object3D, type Group, type InstancedMesh } from "three";
import { riskBandFromScore } from "@psa/core";
import { Boxes, type BoxItem } from "./kit/Boxes";
import { roundedBox } from "./kit/geo";
import { SceneStudio } from "./SceneStudio";
import { Stage3D } from "./kit/Stage3D";
import { SpatialMeter3D } from "./SpatialMeter3D";
import { damp, safeDt } from "./kit/math";

const BAND_COLOR = {
  Low: "#30c46b",
  Moderate: "#f5a623",
  High: "#ff724c",
  Critical: "#e5484d",
} as const;

const PITCH = 0.62;
const OFFSET = -2 * PITCH;
const clampLevel = (n: number): number => (Number.isFinite(n) ? Math.min(5, Math.max(1, Math.round(n))) : 1);
const BEAD_GEO = roundedBox(0.06, 0.06, 0.06, 0.025);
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

function RiskTerrain({ likelihood, impact, afterLikelihood }: { likelihood: number; impact: number; afterLikelihood: number }) {
  const group = useRef<Group>(null);
  const mesh = useRef<InstancedMesh>(null);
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

  const arcBeads = useMemo<BoxItem[]>(() => {
    if (!after) return [];
    const y0 = cur.h + 0.34;
    const y1 = after.h + 0.25;
    return Array.from({ length: ARC_STEPS }, (_, idx) => {
      const t = (idx + 1) / (ARC_STEPS + 1);
      const x = cur.x + (after.x - cur.x) * t;
      const z = cur.z + (after.z - cur.z) * t;
      const y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 0.42;
      return { p: [x, y, z] as const };
    });
  }, [cur, after]);

  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    CELLS.forEach((c, i) => {
      const isCur = c === cur;
      tmp.copy(c.color).multiplyScalar(isCur ? 1.25 : after === c ? 0.92 : 0.55);
      m.setColorAt(i, tmp);
    });
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [cur, after, tmp]);

  useFrame(({ clock }, rawDt) => {
    const dt = safeDt(rawDt);
    if (group.current) {
      rot.current = damp(rot.current, Math.sin(clock.elapsedTime * 0.25) * 0.25 + 0.55, 3, dt);
      group.current.rotation.y = rot.current;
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
      dummy.scale.set(1, Math.max(0.001, c.h * next), 1);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    if (settled) allDone.current = true;
  });

  return (
    <group ref={group} position={[0, -0.85, 0]}>
      <mesh geometry={roundedBox(3.5, 0.16, 3.5, 0.05)} position={[0, -0.08, 0]} receiveShadow>
        <meshStandardMaterial color="#1f2533" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh geometry={roundedBox(3.66, 0.07, 3.66, 0.03)} position={[0, -0.13, 0]}>
        <meshStandardMaterial color="#343f56" metalness={0.9} roughness={0.2} />
      </mesh>

      <instancedMesh ref={mesh} args={[undefined, undefined, CELLS.length]} castShadow>
        <boxGeometry args={[0.42, 1, 0.42]} />
        <meshPhysicalMaterial color="#ffffff" metalness={0.4} roughness={0.24} clearcoat={0.8} clearcoatRoughness={0.15} />
      </instancedMesh>

      <Float key={`c${cur.l}-${cur.imp}`} speed={2.2} floatIntensity={0.22}>
        <mesh position={[cur.x, cur.h + 0.34, cur.z]} rotation={[0, 0.6, 0]}>
          <octahedronGeometry args={[0.18, 0]} />
          <meshStandardMaterial color="#ffffff" emissive={cur.color} emissiveIntensity={0.9} />
        </mesh>
      </Float>
      {after && (
        <>
          <mesh position={[after.x, after.h + 0.25, after.z]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.18, 0.03, 12, 32]} />
            <meshStandardMaterial color="#30c46b" emissive="#30c46b" emissiveIntensity={0.75} />
          </mesh>
          <Boxes items={arcBeads} geometry={BEAD_GEO} max={ARC_STEPS}>
            <meshStandardMaterial color="#30c46b" emissive="#30c46b" emissiveIntensity={0.85} />
          </Boxes>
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
