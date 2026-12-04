import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import type { Group } from "three";
import { SceneStudio } from "./SceneStudio";
import { AttackerFigure } from "./AttackerFigure";
import { SpatialMeter3D } from "./SpatialMeter3D";

function KineticShield({ score }: { score: number }) {
  const ring1 = useRef<Group>(null);
  const ring2 = useRef<Group>(null);
  const ring3 = useRef<Group>(null);
  const layers = score >= 80 ? 3 : score >= 50 ? 2 : 1;
  const color = score >= 70 ? "#30c46b" : score >= 40 ? "#f5a623" : "#e5484d";

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (ring1.current) ring1.current.rotation.z = t * 0.4;
    if (ring2.current) ring2.current.rotation.y = -t * 0.5;
    if (ring3.current) ring3.current.rotation.x = t * 0.35;
  });

  return (
    <Float speed={1.1} floatIntensity={0.2}>
      <group position={[0, 0.1, 0]}>
        <mesh>
          <icosahedronGeometry args={[0.68, 1]} />
          <meshPhysicalMaterial
            color={color}
            emissive={color}
            emissiveIntensity={0.35}
            metalness={0.3}
            roughness={0.12}
            clearcoat={1}
          />
        </mesh>

        <group ref={ring1}>
          <mesh>
            <torusGeometry args={[1.05, 0.045, 18, 64]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} />
          </mesh>
        </group>

        {layers >= 2 && (
          <group ref={ring2} rotation={[0.6, 0, 0]}>
            <mesh>
              <torusGeometry args={[1.38, 0.04, 18, 72]} />
              <meshStandardMaterial color="#a6c8ff" metalness={0.85} roughness={0.18} />
            </mesh>
          </group>
        )}

        {layers >= 3 && (
          <group ref={ring3} rotation={[0, 0.7, 0.4]}>
            <mesh>
              <torusGeometry args={[1.7, 0.045, 20, 84]} />
              <meshStandardMaterial color="#8ae8ad" metalness={0.85} roughness={0.18} />
            </mesh>
          </group>
        )}
      </group>
    </Float>
  );
}

export default function GeneratorScene({ score }: { score: number }) {
  const accent = score >= 70 ? "#30c46b" : score >= 40 ? "#f5a623" : "#e5484d";
  const attackerZ = score >= 70 ? 4.0 : score >= 40 ? 2.1 : 0.4;
  const stance = score >= 70 ? "repelled" : score >= 40 ? "probing" : "breaching";
  return (
    <Canvas camera={{ position: [0.65, 0.45, 5.1], fov: 42 }} dpr={[1, 1.5]} aria-hidden="true">
      <SceneStudio accentColor={accent}>
        <KineticShield score={score} />
        <AttackerFigure targetZ={attackerZ} stance={stance} />
        <SpatialMeter3D ratio={score / 100} color={accent} position={[0, -1.98, 1.45]} />
      </SceneStudio>
    </Canvas>
  );
}
