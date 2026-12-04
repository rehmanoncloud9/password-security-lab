import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import {
  AdditiveBlending,
  Color,
  Object3D,
  type Group,
  type InstancedMesh,
  type Mesh,
  type MeshBasicMaterial,
  type MeshPhysicalMaterial,
  type MeshStandardMaterial,
} from "three";
import { roundedBox } from "./kit/geo";
import { SceneStudio } from "./SceneStudio";
import { Stage3D } from "./kit/Stage3D";
import { AttackerFigure } from "./AttackerFigure";
import { SpatialMeter3D } from "./SpatialMeter3D";
import { damp, safeDt } from "./kit/math";

const toneFor = (score: number) => (score >= 70 ? "#30c46b" : score >= 40 ? "#f5a623" : "#e5484d");
const NODE_GEO = roundedBox(0.055, 0.055, 0.055, 0.02);
const NODE_COUNT = 24;

function KineticShield({ score }: { score: number }) {
  const ring1 = useRef<Group>(null);
  const ring2 = useRef<Group>(null);
  const ring3 = useRef<Group>(null);
  const core = useRef<Mesh>(null);
  const coreMat = useRef<MeshPhysicalMaterial>(null);
  const ringMat = useRef<MeshStandardMaterial>(null);
  const ring2Group = useRef<Group>(null);
  const ring3Group = useRef<Group>(null);
  const domeMat = useRef<MeshBasicMaterial>(null);
  const nodes = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);

  const layers = score >= 80 ? 3 : score >= 50 ? 2 : 1;
  const initialHex = useMemo(() => toneFor(score), []);
  const target = useMemo(() => new Color(toneFor(score)), [score]);
  const speed = 0.3 + (score / 100) * 0.5;
  const speedRef = useRef(speed);
  const s23 = useRef({ s2: layers >= 2 ? 1 : 0, s3: layers >= 3 ? 1 : 0, dome: score >= 70 ? 0.14 : 0 });

  useEffect(() => {
    const m = nodes.current;
    if (!m) return;
    for (let i = 0; i < NODE_COUNT; i++) {
      const a = (i / NODE_COUNT) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 1.18, Math.sin(a) * 1.18, 0);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, [dummy]);

  useFrame(({ clock }, rawDt) => {
    const dt = safeDt(rawDt);
    const t = clock.elapsedTime;
    speedRef.current = damp(speedRef.current, speed, 3, dt);
    const sp = speedRef.current;
    if (ring1.current) ring1.current.rotation.z += dt * sp * 1.2;
    if (ring2.current) ring2.current.rotation.y -= dt * sp * 1.4;
    if (ring3.current) ring3.current.rotation.x += dt * sp * 1.0;

    // smooth colour transition (no allocation)
    const cStep = 1 - Math.exp(-4 * dt);
    coreMat.current?.color.lerp(target, cStep);
    coreMat.current?.emissive.lerp(target, cStep);
    ringMat.current?.color.lerp(target, cStep);
    ringMat.current?.emissive.lerp(target, cStep);

    if (core.current) core.current.scale.setScalar(1 + Math.sin(t * 1.6) * 0.025);

    const s = s23.current;
    s.s2 = damp(s.s2, layers >= 2 ? 1 : 0, 5, dt);
    s.s3 = damp(s.s3, layers >= 3 ? 1 : 0, 5, dt);
    s.dome = damp(s.dome, score >= 70 ? 0.14 : 0, 4, dt);
    ring2Group.current?.scale.setScalar(Math.max(s.s2, 0.0001));
    ring3Group.current?.scale.setScalar(Math.max(s.s3, 0.0001));
    if (ring2Group.current) ring2Group.current.visible = s.s2 > 0.01;
    if (ring3Group.current) ring3Group.current.visible = s.s3 > 0.01;
    if (domeMat.current) domeMat.current.opacity = s.dome;

    const nm = nodes.current;
    if (nm) {
      for (let i = 0; i < NODE_COUNT; i++) {
        const a = (i / NODE_COUNT) * Math.PI * 2 + t * sp * 0.65;
        const r = i % 2 === 0 ? 1.18 : 1.52;
        const yTilt = Math.sin(a * 2 + t * 0.8) * 0.25;
        dummy.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.85, yTilt);
        dummy.rotation.set(a, a * 0.5, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        nm.setMatrixAt(i, dummy.matrix);
      }
      nm.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <Float speed={1.1} floatIntensity={0.2}>
      <group position={[0, 0.1, 0]}>
        <mesh ref={core}>
          <icosahedronGeometry args={[0.68, 2]} />
          <meshPhysicalMaterial
            ref={coreMat}
            color={initialHex}
            emissive={initialHex}
            emissiveIntensity={0.4}
            metalness={0.35}
            roughness={0.1}
            clearcoat={1}
            clearcoatRoughness={0.05}
            iridescence={0.4}
            flatShading
          />
        </mesh>

        {/* Delicate wireframe lattice cage around core */}
        <mesh>
          <icosahedronGeometry args={[0.74, 1]} />
          <meshBasicMaterial color="#ffffff" wireframe transparent opacity={0.18} />
        </mesh>

        {/* Translucent emerald deflection dome for strong credentials */}
        <mesh>
          <icosahedronGeometry args={[1.82, 2]} />
          <meshBasicMaterial
            ref={domeMat}
            color="#30c46b"
            wireframe
            transparent
            opacity={score >= 70 ? 0.14 : 0}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </mesh>

        <instancedMesh ref={nodes} args={[NODE_GEO, undefined, NODE_COUNT]} frustumCulled={false}>
          <meshStandardMaterial color="#cfe2ff" emissive="#6aa8ff" emissiveIntensity={0.65} metalness={0.7} roughness={0.2} />
        </instancedMesh>

        <group ref={ring1}>
          <mesh>
            <torusGeometry args={[1.05, 0.045, 18, 64]} />
            <meshStandardMaterial ref={ringMat} color={initialHex} emissive={initialHex} emissiveIntensity={0.6} metalness={0.5} roughness={0.25} />
          </mesh>
        </group>

        <group ref={ring2Group}>
          <group ref={ring2} rotation={[0.6, 0, 0]}>
            <mesh>
              <torusGeometry args={[1.38, 0.04, 18, 72]} />
              <meshStandardMaterial color="#a6c8ff" metalness={0.9} roughness={0.2} envMapIntensity={1.2} />
            </mesh>
          </group>
        </group>

        <group ref={ring3Group}>
          <group ref={ring3} rotation={[0, 0.7, 0.4]}>
            <mesh>
              <torusGeometry args={[1.7, 0.045, 20, 84]} />
              <meshStandardMaterial color="#8ae8ad" metalness={0.9} roughness={0.2} envMapIntensity={1.2} />
            </mesh>
          </group>
        </group>
      </group>
    </Float>
  );
}

export default function GeneratorScene({ score }: { score: number }) {
  const s = Number.isFinite(score) ? Math.min(100, Math.max(0, score)) : 0;
  const accent = toneFor(s);
  const attackerZ = s >= 70 ? 4.0 : s >= 40 ? 2.1 : 0.4;
  const stance = s >= 70 ? "repelled" : s >= 40 ? "probing" : "breaching";
  return (
    <Stage3D camera={{ position: [0.65, 0.45, 5.1] }}>
      <SceneStudio accentColor={accent}>
        <KineticShield score={s} />
        <AttackerFigure targetZ={attackerZ} stance={stance} />
        <SpatialMeter3D ratio={s / 100} color={accent} position={[0, -1.98, 1.45]} />
      </SceneStudio>
    </Stage3D>
  );
}
