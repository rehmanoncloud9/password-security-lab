import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import {
  AdditiveBlending,
  Color,
  CylinderGeometry,
  type Group,
  type MeshBasicMaterial,
  type MeshPhysicalMaterial,
  type MeshStandardMaterial,
} from "three";
import { Boxes, type BoxItem } from "./kit/Boxes";
import { roundedBox } from "./kit/geo";
import { damp, safeDt } from "./kit/math";
import type { RepairKind } from "@psa/core";
import { SceneStudio } from "./SceneStudio";
import { Stage3D } from "./kit/Stage3D";
import { SpatialMeter3D } from "./SpatialMeter3D";

const LINK_GEO = new CylinderGeometry(0.4, 0.4, 0.34, 24);
const REPEAT_GEO = roundedBox(0.34, 0.72, 0.4, 0.05);
const SLAB_GEO = roundedBox(1.55, 0.9, 0.12, 0.05);
const PIN_GEO = roundedBox(0.06, 0.22, 0.06, 0.02);

function InspectionArtifact({ kind, clean }: { kind: RepairKind | "clean"; clean: boolean }) {
  const root = useRef<Group>(null);
  const laser = useRef<Group>(null);
  const dominoRefs = useRef<(Group | null)[]>([]);
  const ghostRefs = useRef<(Group | null)[]>([]);
  const repeatRefs = useRef<(Group | null)[]>([]);
  const breachPlateRef = useRef<Group>(null);
  const ringMatRef = useRef<MeshStandardMaterial>(null);
  const laserCoreMat = useRef<MeshBasicMaterial>(null);
  const laserFanMat = useRef<MeshBasicMaterial>(null);
  const prismMat = useRef<MeshPhysicalMaterial>(null);

  const isClean = clean || kind === "clean";
  const accentHex = isClean
    ? "#30c46b"
    : kind === "break-sequence" || kind === "replace-walk"
      ? "#f5a623"
      : "#e5484d";
  const goalColor = useMemo(() => new Color(accentHex), [accentHex]);
  const phase = useRef(0);

  const cleanPins = useMemo<BoxItem[]>(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return { p: [Math.cos(a) * 1.45, 0, Math.sin(a) * 1.45] as const, ry: -a };
      }),
    [],
  );

  useFrame((_, delta) => {
    const dt = safeDt(delta);
    phase.current += dt;
    const t = phase.current;

    if (root.current) root.current.rotation.y = damp(root.current.rotation.y, Math.sin(t * 0.45) * 0.32, 6, dt);
    if (laser.current) laser.current.position.x = damp(laser.current.position.x, Math.sin(t * 1.8) * 1.25, 10, dt);

    const cStep = 1 - Math.exp(-6 * dt);
    ringMatRef.current?.color.lerp(goalColor, cStep);
    ringMatRef.current?.emissive.lerp(goalColor, cStep);
    laserCoreMat.current?.color.lerp(goalColor, cStep);
    laserFanMat.current?.color.lerp(goalColor, cStep);

    if (prismMat.current && isClean) {
      prismMat.current.emissiveIntensity = 0.25 + Math.sin(t * 2) * 0.1;
    }

    // Animate extend-length ghost cylinders pulsing
    for (let i = 0; i < ghostRefs.current.length; i++) {
      const g = ghostRefs.current[i];
      if (g) g.scale.setScalar(0.92 + Math.sin(t * 3 + i * 0.8) * 0.08);
    }

    // Animate break-repeat synchronized oscillation
    for (let i = 0; i < repeatRefs.current.length; i++) {
      const g = repeatRefs.current[i];
      if (g) g.position.y = Math.sin(t * 3.4) * 0.14;
    }

    // Animate cascading domino/walk tiles
    for (let i = 0; i < dominoRefs.current.length; i++) {
      const g = dominoRefs.current[i];
      if (g) g.rotation.z = -0.24 + Math.sin(t * 2.8 - i * 0.6) * 0.14;
    }

    // Animate breached plate sliding out under the laser
    if (breachPlateRef.current) {
      breachPlateRef.current.position.y = 0.28 + Math.sin(t * 2.4) * 0.09;
    }
  });

  return (
    <group>
      {/* Forensic Turntable Pedestal + Twin Laser Emitter Pylons */}
      <group position={[0, -1.25, 0]}>
        <mesh position={[0, -0.06, 0]}>
          <cylinderGeometry args={[1.62, 1.78, 0.16, 48]} />
          <meshStandardMaterial color="#1f2533" metalness={0.88} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.56, 0.028, 12, 72]} />
          <meshStandardMaterial ref={ringMatRef} color={accentHex} emissive={accentHex} emissiveIntensity={0.65} />
        </mesh>
        {[-1.45, 1.45].map((px) => (
          <group key={px} position={[px, 1.05, 0]}>
            <mesh geometry={roundedBox(0.1, 2.05, 0.14, 0.025)}>
              <meshStandardMaterial color="#2a3245" metalness={0.86} roughness={0.24} />
            </mesh>
            <mesh position={[0, 0.98, 0]}>
              <boxGeometry args={[0.04, 0.08, 0.08]} />
              <meshBasicMaterial color={accentHex} />
            </mesh>
          </group>
        ))}
      </group>

      {isClean ? (
        <Float speed={1.2} floatIntensity={0.22}>
          <group ref={root}>
            <mesh>
              <icosahedronGeometry args={[0.92, 1]} />
              <meshPhysicalMaterial
                ref={prismMat}
                color="#30c46b"
                emissive="#124a28"
                emissiveIntensity={0.3}
                metalness={0.25}
                roughness={0.1}
                clearcoat={1}
                iridescence={0.4}
              />
            </mesh>
            <mesh>
              <icosahedronGeometry args={[0.96, 1]} />
              <meshBasicMaterial color="#8fdba9" wireframe transparent opacity={0.2} />
            </mesh>
            <mesh rotation={[Math.PI / 3, 0, 0]}>
              <torusGeometry args={[1.45, 0.04, 18, 72]} />
              <meshStandardMaterial color="#8fdba9" metalness={0.85} roughness={0.18} />
            </mesh>
            <mesh rotation={[-Math.PI / 4, 0.5, 0]}>
              <torusGeometry args={[1.22, 0.025, 16, 64]} />
              <meshStandardMaterial color="#30c46b" emissive="#30c46b" emissiveIntensity={0.5} metalness={0.7} roughness={0.2} />
            </mesh>
            <Boxes items={cleanPins} geometry={PIN_GEO} max={12}>
              <meshStandardMaterial color="#b4e8c7" emissive="#30c46b" emissiveIntensity={0.45} metalness={0.8} roughness={0.2} />
            </Boxes>
          </group>
        </Float>
      ) : (
        <group ref={root}>
          {kind === "extend-length" && (
            <group>
              {[-0.96, -0.48, 0].map((x, idx) => (
                <mesh key={idx} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]} geometry={LINK_GEO}>
                  <meshPhysicalMaterial color="#e5484d" emissive="#4d1216" emissiveIntensity={0.35} metalness={0.8} roughness={0.22} clearcoat={0.7} />
                </mesh>
              ))}
              {[0.48, 0.96].map((x, idx) => (
                <group key={x} ref={(el) => { ghostRefs.current[idx] = el; }} position={[x, 0, 0]}>
                  <mesh rotation={[0, 0, Math.PI / 2]} geometry={LINK_GEO}>
                    <meshBasicMaterial color="#8f9bb2" wireframe transparent opacity={0.45} />
                  </mesh>
                </group>
              ))}
            </group>
          )}

          {kind === "break-repeat" && (
            <group>
              {[-0.84, -0.42, 0, 0.42, 0.84].map((x, idx) => (
                <group key={idx} ref={(el) => { repeatRefs.current[idx] = el; }} position={[x, 0, 0]}>
                  <mesh geometry={REPEAT_GEO}>
                    <meshPhysicalMaterial color="#e5484d" emissive="#591216" emissiveIntensity={0.38} metalness={0.45} roughness={0.22} clearcoat={0.7} />
                  </mesh>
                </group>
              ))}
              <mesh geometry={roundedBox(2.1, 0.08, 0.1, 0.02)} position={[0, -0.46, 0]}>
                <meshStandardMaterial color="#ff4d5a" emissive="#ff4d5a" emissiveIntensity={0.7} />
              </mesh>
            </group>
          )}

          {(kind === "break-sequence" || kind === "replace-walk") && (
            <group>
              {[-1.12, -0.56, 0, 0.56, 1.12].map((x, idx) => (
                <group key={idx} ref={(el) => { dominoRefs.current[idx] = el; }} position={[x, -0.22 + idx * 0.11, 0]}>
                  <mesh geometry={roundedBox(0.42, 0.72, 0.24, 0.045)}>
                    <meshPhysicalMaterial color="#f5a623" emissive="#4d2e00" emissiveIntensity={0.35} metalness={0.6} roughness={0.22} clearcoat={0.6} />
                  </mesh>
                </group>
              ))}
            </group>
          )}

          {(kind === "replace-common" || kind === "remove-year" || kind === "randomize-words" || kind === "add-variety") && (
            <group>
              {[-0.54, -0.18, 0.18].map((z, idx) => (
                <mesh key={z} geometry={SLAB_GEO} position={[idx * 0.12 - 0.18, 0, z]}>
                  <meshStandardMaterial color="#58637a" metalness={0.65} roughness={0.24} />
                </mesh>
              ))}
              <group ref={breachPlateRef} position={[0.18, 0.28, 0.54]}>
                <mesh geometry={SLAB_GEO}>
                  <meshPhysicalMaterial
                    color="#e5484d"
                    emissive="#e5484d"
                    emissiveIntensity={0.48}
                    metalness={0.45}
                    roughness={0.18}
                    clearcoat={0.85}
                  />
                </mesh>
              </group>
            </group>
          )}

          {/* Sweeping inspection beam: bright core + additive volumetric fan */}
          <group ref={laser}>
            <mesh>
              <boxGeometry args={[0.02, 1.95, 1.95]} />
              <meshBasicMaterial
                ref={laserFanMat}
                color={accentHex}
                transparent
                opacity={0.16}
                blending={AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[0, 0, 0.98]}>
              <boxGeometry args={[0.025, 1.95, 0.025]} />
              <meshBasicMaterial ref={laserCoreMat} color={accentHex} />
            </mesh>
          </group>
        </group>
      )}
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
    <Stage3D camera={{ position: [0.4, 0.65, 4.4] }}>
      <SceneStudio accentColor={color}>
        <InspectionArtifact kind={kind} clean={clean} />
        <SpatialMeter3D ratio={score / 100} color={color} position={[0, -1.98, 1.35]} />
      </SceneStudio>
    </Stage3D>
  );
}
