import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  Color,
  CylinderGeometry,
  Object3D,
  type Group,
  type InstancedMesh,
  type MeshBasicMaterial,
  type MeshPhysicalMaterial,
  type MeshStandardMaterial,
  type PointLight,
} from "three";
import { roundedBox } from "./kit/geo";
import { damp, safeDt } from "./kit/math";
import { SceneStudio } from "./SceneStudio";
import { Stage3D } from "./kit/Stage3D";
import { AttackerFigure, type AttackerStance } from "./AttackerFigure";
import { SpatialMeter3D } from "./SpatialMeter3D";
import { TONE_COLOR, type Tone } from "./palette";

export type VaultState = "idle" | "probing" | "breached" | "resisted";

const BOLT_COUNT = 8;
const BOLT_GEO = new CylinderGeometry(0.075, 0.075, 0.42, 16);
const CARD_GEO = roundedBox(0.36, 0.22, 0.055, 0.03);
const PULSE_GEO = roundedBox(0.85, 0.14, 0.24, 0.04);

function ArmoredVault({
  state,
  mode,
}: {
  state: VaultState;
  mode: "dictionary" | "brute-force" | "pattern";
}) {
  const dialOuter = useRef<Group>(null);
  const dialInner = useRef<Group>(null);
  const hingePivot = useRef<Group>(null);
  const boltsMesh = useRef<InstancedMesh>(null);
  const probeGroup = useRef<Group>(null);
  const cardsMesh = useRef<InstancedMesh>(null);
  const shieldMat = useRef<MeshBasicMaterial>(null);
  const rimMat = useRef<MeshStandardMaterial>(null);
  const dialMat = useRef<MeshStandardMaterial>(null);
  const coreMat = useRef<MeshPhysicalMaterial>(null);
  const cavityLight = useRef<PointLight>(null);

  const dummy = useMemo(() => new Object3D(), []);
  const bolts = useMemo(() => Array.from({ length: BOLT_COUNT }, (_, i) => (i / BOLT_COUNT) * Math.PI * 2), []);

  const tone: Tone =
    state === "breached" ? "red" : state === "probing" ? "amber" : state === "resisted" ? "green" : "blue";
  const color = TONE_COLOR[tone];
  const goalColor = useMemo(() => new Color(color), [color]);
  const cavityGoal = useMemo(() => new Color(state === "breached" ? "#ff3b4a" : "#1d355e"), [state]);

  const anim = useRef({
    speed: 0.22,
    angle: 0,
    phase: 0,
    radius: 1.44,
    shieldOpacity: 0,
  });

  useEffect(() => {
    const m = cardsMesh.current;
    if (!m) return;
    [-0.45, 0, 0.45].forEach((x, idx) => {
      dummy.position.set(x, 0, idx * -0.22);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      m.setMatrixAt(idx, dummy.matrix);
    });
    m.count = 3;
    m.instanceMatrix.needsUpdate = true;
  }, [dummy, mode]);

  useFrame((_, rawDt) => {
    const dt = safeDt(rawDt);
    const s = anim.current;
    const spinTarget = state === "probing" ? 3.2 : state === "idle" ? 0.22 : 0;
    s.speed = damp(s.speed, spinTarget, 3, dt);
    s.angle += s.speed * dt;

    if (dialOuter.current) dialOuter.current.rotation.z = s.angle;
    if (dialInner.current) dialInner.current.rotation.z = -s.angle * 1.7;

    if (hingePivot.current) {
      const targetRot = state === "breached" ? -0.82 : 0;
      hingePivot.current.rotation.y = damp(hingePivot.current.rotation.y, targetRot, 4, dt);
    }

    s.radius = damp(s.radius, state === "breached" ? 0.92 : 1.44, 5, dt);
    const bm = boltsMesh.current;
    if (bm) {
      for (let i = 0; i < BOLT_COUNT; i++) {
        const ang = bolts[i]!;
        dummy.position.set(1.55 + Math.cos(ang) * s.radius, Math.sin(ang) * s.radius, 0.07);
        dummy.rotation.set(0, 0, ang + Math.PI / 2);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        bm.setMatrixAt(i, dummy.matrix);
      }
      bm.instanceMatrix.needsUpdate = true;
    }

    if (probeGroup.current) {
      if (state === "probing") s.phase += dt * 2.2;
      const z = state === "probing" ? 2.4 - (s.phase % 2.1) : state === "breached" ? 0.3 : 2.35;
      probeGroup.current.position.z = damp(probeGroup.current.position.z, z, state === "probing" ? 30 : 5, dt);
    }

    s.shieldOpacity = damp(s.shieldOpacity, state === "resisted" ? 0.24 : 0, 5, dt);
    if (shieldMat.current) shieldMat.current.opacity = s.shieldOpacity;

    const cStep = 1 - Math.exp(-6 * dt);
    rimMat.current?.color.lerp(goalColor, cStep);
    rimMat.current?.emissive.lerp(goalColor, cStep);
    dialMat.current?.color.lerp(goalColor, cStep);
    dialMat.current?.emissive.lerp(goalColor, cStep);
    coreMat.current?.color.lerp(goalColor, cStep);
    coreMat.current?.emissive.lerp(goalColor, cStep);
    cavityLight.current?.color.lerp(cavityGoal, cStep);
  });

  return (
    <group position={[0, 0.15, -0.85]}>
      {/* Dark recessed vault interior cavity behind the bulkhead */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.78]}>
        <cylinderGeometry args={[1.42, 1.42, 0.9, 32]} />
        <meshStandardMaterial color="#0b0e15" metalness={0.5} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, -1.16]}>
        <circleGeometry args={[1.38, 32]} />
        <meshBasicMaterial color={state === "breached" ? "#3b1016" : "#0e1624"} />
      </mesh>
      <pointLight ref={cavityLight} position={[0, 0, -0.65]} intensity={state === "breached" ? 2.4 : 0.7} distance={4.5} color="#1d355e" />

      {/* Octagonal Heavy Steel Bulkhead */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.35]}>
        <cylinderGeometry args={[1.95, 2.05, 0.34, 8]} />
        <meshStandardMaterial color="#1f2533" metalness={0.88} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0, -0.15]}>
        <torusGeometry args={[1.66, 0.06, 20, 64]} />
        <meshStandardMaterial ref={rimMat} color={color} emissive={color} emissiveIntensity={0.6} />
      </mesh>

      {/* Heavy left-side steel hinge bracket */}
      <mesh geometry={roundedBox(0.24, 0.85, 0.32, 0.04)} position={[-1.58, 0, -0.05]}>
        <meshStandardMaterial color="#424c63" metalness={0.9} roughness={0.22} />
      </mesh>

      {/* Articulated Vault Door swinging from left hinge pivot [-1.55, 0, -0.05] */}
      <group ref={hingePivot} position={[-1.55, 0, -0.05]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[1.55, 0, 0]}>
          <cylinderGeometry args={[1.55, 1.55, 0.2, 48]} />
          <meshStandardMaterial color="#2f374a" metalness={0.85} roughness={0.24} />
        </mesh>

        {/* Instanced 8 radial steel locking bolts */}
        <instancedMesh ref={boltsMesh} args={[BOLT_GEO, undefined, BOLT_COUNT]} frustumCulled={false}>
          <meshStandardMaterial color="#d2dbe9" metalness={0.92} roughness={0.16} />
        </instancedMesh>

        <group ref={dialOuter} position={[1.55, 0, 0.15]}>
          <mesh>
            <torusGeometry args={[0.98, 0.065, 20, 64]} />
            <meshStandardMaterial color="#9aa6bc" metalness={0.88} roughness={0.2} />
          </mesh>
          {/* 4-spoke vault handwheel */}
          {[0, Math.PI / 2].map((rz) => (
            <mesh key={rz} rotation={[0, 0, rz]}>
              <boxGeometry args={[1.86, 0.06, 0.05]} />
              <meshStandardMaterial color="#9aa6bc" metalness={0.9} roughness={0.2} />
            </mesh>
          ))}
        </group>

        <group ref={dialInner} position={[1.55, 0, 0.19]}>
          <mesh>
            <torusGeometry args={[0.56, 0.055, 18, 48]} />
            <meshStandardMaterial ref={dialMat} color={color} emissive={color} emissiveIntensity={0.6} />
          </mesh>
        </group>

        <mesh rotation={[Math.PI / 2, 0, 0]} position={[1.55, 0, 0.17]}>
          <cylinderGeometry args={[0.28, 0.28, 0.16, 32]} />
          <meshPhysicalMaterial
            ref={coreMat}
            color={color}
            emissive={color}
            emissiveIntensity={0.45}
            metalness={0.2}
            roughness={0.1}
            clearcoat={1}
          />
        </mesh>
      </group>

      {/* Translucent Emerald Deflection Shield when resisted */}
      <mesh position={[0, 0, 0.42]}>
        <circleGeometry args={[1.72, 6]} />
        <meshBasicMaterial
          ref={shieldMat}
          color="#30c46b"
          transparent
          opacity={0}
          blending={AdditiveBlending}
          depthWrite={false}
          side={2}
        />
      </mesh>

      {/* Live Probe Stream */}
      <group ref={probeGroup} position={[0, -0.95, 2.2]}>
        {mode === "brute-force" ? (
          <mesh geometry={PULSE_GEO}>
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.65} />
          </mesh>
        ) : (
          <instancedMesh ref={cardsMesh} args={[CARD_GEO, undefined, 3]} frustumCulled={false}>
            <meshPhysicalMaterial
              color={state === "breached" ? TONE_COLOR.red : "#6aa8ff"}
              emissive={state === "breached" ? TONE_COLOR.red : "#1f3d73"}
              emissiveIntensity={0.4}
              metalness={0.4}
              roughness={0.25}
              clearcoat={0.6}
            />
          </instancedMesh>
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
    <Stage3D camera={{ position: [0.95, 0.55, 5.35] }}>
      <SceneStudio accentColor={accent}>
        <ArmoredVault state={state} mode={mode} />
        <AttackerFigure targetZ={attackerZ} stance={stance} />
        <SpatialMeter3D ratio={ratio} color={accent} position={[0, -1.98, 1.35]} />
      </SceneStudio>
    </Stage3D>
  );
}
