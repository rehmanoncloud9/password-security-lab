import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import {
  AdditiveBlending,
  BoxGeometry,
  Color,
  Object3D,
  type Group,
  type InstancedMesh,
  type Mesh,
  type MeshBasicMaterial,
  type MeshPhysicalMaterial,
  type MeshStandardMaterial,
} from "three";
import { Boxes, type BoxItem } from "./kit/Boxes";
import { roundedBox } from "./kit/geo";
import { damp, safeDt } from "./kit/math";
import { SceneStudio } from "./SceneStudio";
import { Stage3D } from "./kit/Stage3D";
import { AttackerFigure, type AttackerStance } from "./AttackerFigure";
import { SpatialMeter3D } from "./SpatialMeter3D";
import { TONE_COLOR, type Tone } from "./palette";

const MAX = 22;
const KEY_GEO = roundedBox(0.18, 1, 0.18, 0.04);
const BLADE_GEO = new BoxGeometry(0.11, 0.025, 0.06);
const PILLAR_GEO = roundedBox(0.28, 1, 0.28, 0.035);
const EMPTY_SET = new Set<number>();
const LATTICE_VIEW = [0, 2.65, 5.25] as const;
const SCANNER_VIEW = [0.85, 0.55, 5.35] as const;
const LATTICE_TARGET = [0, -0.15, 0.5] as const;
const SCANNER_TARGET = [0, -0.2, 0.5] as const;

function CharacterArc({ chars, bad }: { chars: string[]; bad: ReadonlySet<number> }) {
  const n = Math.min(chars.length, MAX);
  const radius = 2.55;
  const span = Math.min(n * 0.14, 1.9);
  const flaggedMat = useRef<MeshPhysicalMaterial>(null);

  const { good, flagged } = useMemo(() => {
    const good: BoxItem[] = [];
    const flagged: BoxItem[] = [];
    for (let i = 0; i < n; i++) {
      const isBad = bad.has(i);
      const angle = n === 1 ? 0 : (i / (n - 1) - 0.5) * span;
      const h = isBad ? 0.38 : 0.24;
      const item: BoxItem = {
        p: [Math.sin(angle) * radius, isBad ? 0.1 : 0, Math.cos(angle) * radius - radius + 0.4],
        ry: -angle,
        s: [1, h, 1],
      };
      (isBad ? flagged : good).push(item);
    }
    return { good, flagged };
  }, [n, bad, span]);

  useFrame(({ clock }) => {
    if (flaggedMat.current) {
      flaggedMat.current.emissiveIntensity = 0.55 + Math.sin(clock.elapsedTime * 5) * 0.22;
    }
  });

  return (
    <group position={[0, -1.3, 0.2]}>
      {/* Curved brushed-metal docking rail beneath character crystals */}
      <mesh position={[0, -0.15, -radius + 0.4]} rotation={[Math.PI / 2, 0, Math.PI / 2 - 1.05]}>
        <torusGeometry args={[radius, 0.038, 12, 64, 2.1]} />
        <meshStandardMaterial color="#2a3245" metalness={0.88} roughness={0.22} />
      </mesh>
      <Boxes items={good} geometry={KEY_GEO} max={MAX}>
        <meshPhysicalMaterial
          color="#c9d4e8"
          emissive="#1d2940"
          emissiveIntensity={0.14}
          metalness={0.55}
          roughness={0.18}
          clearcoat={0.8}
        />
      </Boxes>
      <Boxes items={flagged} geometry={KEY_GEO} max={MAX}>
        <meshPhysicalMaterial
          ref={flaggedMat}
          color={TONE_COLOR.red}
          emissive={TONE_COLOR.red}
          emissiveIntensity={0.6}
          metalness={0.55}
          roughness={0.18}
          clearcoat={0.8}
        />
      </Boxes>
    </group>
  );
}

function GyroscopeVaultGate({ tone, active, score }: { tone: Tone; active: boolean; score: number }) {
  const gimbalA = useRef<Group>(null);
  const gimbalB = useRef<Group>(null);
  const outer = useRef<Group>(null);
  const coreGroup = useRef<Group>(null);
  const beam = useRef<Mesh>(null);
  const bladeMat = useRef<MeshStandardMaterial>(null);
  const ringAMat = useRef<MeshStandardMaterial>(null);
  const coreMat = useRef<MeshPhysicalMaterial>(null);
  const beamMat = useRef<MeshBasicMaterial>(null);
  const goalColor = useMemo(() => new Color(TONE_COLOR[tone]), [tone]);
  const motion = useRef({
    speed: 0.2,
    outerZ: 0,
    phase: 0,
    gap: 0,
    coreScale: 1,
  });

  const blades = useMemo<BoxItem[]>(
    () =>
      Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * Math.PI * 2;
        return { p: [Math.cos(a) * 1.68, Math.sin(a) * 1.68, 0] as const, s: [1, 1, 1] as const, rz: a };
      }),
    [],
  );

  useFrame((_, rawDt) => {
    const dt = safeDt(rawDt);
    const m = motion.current;
    const speedTarget = active ? (tone === "red" ? 1.55 : 0.68) : 0.22;
    m.speed = damp(m.speed, speedTarget, 3.5, dt);
    m.outerZ += dt * 0.18;
    m.phase += dt * m.speed;

    const collapsed = active && score < 30;
    m.gap = damp(m.gap, collapsed ? 0.48 : 0, 5, dt);
    m.coreScale = damp(m.coreScale, collapsed ? 0 : 1, 6, dt);

    if (outer.current) outer.current.rotation.z = m.outerZ;
    if (gimbalA.current) {
      gimbalA.current.position.x = -m.gap;
      gimbalA.current.rotation.x = Math.sin(m.phase) * 0.35;
      gimbalA.current.rotation.y = m.phase * 0.55;
    }
    if (gimbalB.current) {
      gimbalB.current.position.x = m.gap;
      gimbalB.current.rotation.y = -m.phase * 0.8;
      gimbalB.current.rotation.z = Math.cos(m.phase * 0.7) * 0.3;
    }
    if (coreGroup.current) {
      coreGroup.current.visible = m.coreScale > 0.02;
      coreGroup.current.scale.setScalar(Math.max(0.001, m.coreScale));
      coreGroup.current.rotation.y += dt * 0.4;
    }
    if (beam.current) {
      const targetY = active ? Math.sin(m.phase * 2.6) * 1.05 : 0;
      beam.current.position.y = damp(beam.current.position.y, targetY, 8, dt);
    }

    const colorStep = 1 - Math.exp(-6 * dt);
    bladeMat.current?.color.lerp(goalColor, colorStep);
    bladeMat.current?.emissive.lerp(goalColor, colorStep);
    ringAMat.current?.color.lerp(goalColor, colorStep);
    ringAMat.current?.emissive.lerp(goalColor, colorStep);
    coreMat.current?.color.lerp(goalColor, colorStep);
    coreMat.current?.emissive.lerp(goalColor, colorStep);
    beamMat.current?.color.lerp(goalColor, colorStep);
  });

  return (
    <group position={[0, 0.2, -0.75]}>
      {/* Machined dark outer bezel housing */}
      <mesh>
        <torusGeometry args={[1.62, 0.045, 16, 96]} />
        <meshStandardMaterial color="#1c2230" metalness={0.92} roughness={0.28} />
      </mesh>

      <group ref={outer}>
        <mesh>
          <torusGeometry args={[1.52, 0.055, 24, 96]} />
          <meshStandardMaterial color="#8f9bb2" metalness={0.9} roughness={0.18} />
        </mesh>
        <Boxes items={blades} geometry={BLADE_GEO} max={24}>
          <meshStandardMaterial ref={bladeMat} color={TONE_COLOR[tone]} emissive={TONE_COLOR[tone]} emissiveIntensity={0.75} />
        </Boxes>
      </group>

      <group ref={gimbalA}>
        <mesh>
          <torusGeometry args={[1.24, 0.045, 20, 80]} />
          <meshStandardMaterial
            ref={ringAMat}
            color={TONE_COLOR[tone]}
            emissive={TONE_COLOR[tone]}
            emissiveIntensity={0.55}
            metalness={0.6}
            roughness={0.22}
          />
        </mesh>
      </group>

      <group ref={gimbalB}>
        <mesh>
          <torusGeometry args={[0.92, 0.035, 18, 64]} />
          <meshStandardMaterial color="#d2dcf0" metalness={0.85} roughness={0.15} />
        </mesh>
      </group>

      <group ref={coreGroup}>
        <mesh>
          <icosahedronGeometry args={[0.52, 1]} />
          <meshPhysicalMaterial
            ref={coreMat}
            color={TONE_COLOR[tone]}
            emissive={TONE_COLOR[tone]}
            emissiveIntensity={active ? 0.35 : 0.15}
            metalness={0.15}
            roughness={0.08}
            clearcoat={1}
            transmission={0.45}
            thickness={0.8}
            ior={1.45}
            iridescence={0.45}
          />
        </mesh>
        <mesh>
          <icosahedronGeometry args={[0.55, 1]} />
          <meshBasicMaterial color="#ffffff" wireframe transparent opacity={0.16} />
        </mesh>
      </group>

      <mesh ref={beam} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.68, 1.48, 64]} />
        <meshBasicMaterial
          ref={beamMat}
          color={TONE_COLOR[tone]}
          transparent
          opacity={active ? 0.32 : 0.12}
          side={2}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

const CALM_COLOR = new Color("#5d9eff");
const HIT_COLOR = new Color("#ff4d5a");

function Sha256Lattice({ hex, changed }: { hex: string; changed: ReadonlySet<number> }) {
  const group = useRef<Group>(null);
  const mesh = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const curHeights = useRef<Float32Array>(new Float32Array(64).fill(0.2));

  const targets = useMemo(() => {
    const norm = (hex || "0".repeat(64)).padEnd(64, "0").slice(0, 64);
    return Array.from(norm, (c) => 0.2 + ((parseInt(c, 16) || 0) / 15) * 1.65);
  }, [hex]);

  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    for (let i = 0; i < 64; i++) {
      m.setColorAt(i, changed.has(i) ? HIT_COLOR : CALM_COLOR);
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [changed, hex]);

  useFrame(({ clock }, rawDt) => {
    const dt = safeDt(rawDt);
    if (group.current) group.current.rotation.y = Math.sin(clock.elapsedTime * 0.25) * 0.28 + 0.45;
    const m = mesh.current;
    if (!m) return;
    const pitch = 0.44;
    const offset = -3.5 * pitch;
    for (let i = 0; i < 64; i++) {
      const targetH = targets[i] ?? 0.2;
      const h = damp(curHeights.current[i]!, targetH, 8, dt);
      curHeights.current[i] = h;
      dummy.position.set(offset + (i % 8) * pitch, h / 2, offset + Math.floor(i / 8) * pitch);
      dummy.scale.set(1, h, 1);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });

  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const pitch = 0.44;
    const offset = -3.5 * pitch;
    for (let i = 0; i < 64; i++) {
      const h = curHeights.current[i] ?? 0.2;
      dummy.position.set(offset + (i % 8) * pitch, h / 2, offset + Math.floor(i / 8) * pitch);
      dummy.scale.set(1, h, 1);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, [dummy]);

  return (
    <group ref={group} position={[0, -0.7, 0]}>
      <mesh geometry={roundedBox(3.9, 0.18, 3.9, 0.05)} position={[0, -0.09, 0]}>
        <meshStandardMaterial color="#1f2533" metalness={0.85} roughness={0.24} />
      </mesh>
      <mesh geometry={roundedBox(4.06, 0.08, 4.06, 0.03)} position={[0, -0.14, 0]}>
        <meshStandardMaterial color="#343f56" metalness={0.9} roughness={0.2} />
      </mesh>
      <instancedMesh ref={mesh} args={[PILLAR_GEO, undefined, 64]} frustumCulled={false}>
        <meshPhysicalMaterial color="#ffffff" metalness={0.45} roughness={0.2} clearcoat={0.75} />
      </instancedMesh>
    </group>
  );
}

export default function ScannerScene({
  password,
  tone,
  badIndexes,
  score = 0,
  visualMode = "scanner",
  digestHex = "",
  changedIndexes,
}: {
  password: string;
  tone: Tone;
  badIndexes: ReadonlySet<number>;
  score?: number;
  visualMode?: "scanner" | "lattice";
  digestHex?: string;
  changedIndexes?: ReadonlySet<number>;
}) {
  const chars = Array.from(password);
  const active = chars.length > 0;
  const accent = visualMode === "lattice" ? "#5d9eff" : TONE_COLOR[tone];

  const attackerZ = !active ? 2.9 : score < 30 ? -0.35 : score < 70 ? 1.45 : 3.9;
  const stance: AttackerStance = !active
    ? "idle"
    : score < 30
      ? "breaching"
      : score < 70
        ? "probing"
        : "repelled";

  return (
    <Stage3D camera={{ position: [0.85, 0.55, 5.35] }}>
      <SceneStudio
        accentColor={accent}
        cameraPosition={visualMode === "lattice" ? LATTICE_VIEW : SCANNER_VIEW}
        target={visualMode === "lattice" ? LATTICE_TARGET : SCANNER_TARGET}
      >
        {visualMode === "lattice" ? (
          <>
            <Sha256Lattice hex={digestHex} changed={changedIndexes ?? EMPTY_SET} />
            <SpatialMeter3D
              ratio={(changedIndexes?.size ?? 0) / 64}
              color="#ff4d5a"
              position={[0, -1.98, 2.25]}
            />
          </>
        ) : (
          <>
            <Float speed={1.0} rotationIntensity={0.05} floatIntensity={0.12}>
              <GyroscopeVaultGate tone={tone} active={active} score={score} />
            </Float>
            <CharacterArc chars={chars} bad={badIndexes} />
            <AttackerFigure targetZ={attackerZ} stance={stance} />
            <SpatialMeter3D ratio={active ? score / 100 : 0} color={TONE_COLOR[tone]} />
          </>
        )}
      </SceneStudio>
    </Stage3D>
  );
}
