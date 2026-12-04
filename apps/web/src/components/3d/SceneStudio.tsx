import type { ReactNode } from "react";
import { Environment, Lightformer, OrbitControls } from "@react-three/drei";

/**
 * 100% local procedural studio lighting & HDR Lightformer reflection rig.
 * Uses only inline Lightformer geometry—zero external HDRI network fetches.
 */
export function SceneStudio({
  accentColor = "#4d94ff",
  children,
}: {
  accentColor?: string;
  children: ReactNode;
}) {
  return (
    <>
      <fog attach="fog" args={["#0a0d14", 7, 17]} />
      <ambientLight intensity={0.48} />
      <directionalLight position={[5, 8, 6]} intensity={1.8} color="#ffffff" />
      <directionalLight position={[-6, 3, -4]} intensity={0.9} color="#9bc2ff" />
      <pointLight position={[0, -1.6, 3.5]} intensity={1.1} color={accentColor} distance={14} />

      <Environment resolution={256} frames={1}>
        <group rotation={[-Math.PI / 3, 0, 0]}>
          <Lightformer form="rect" intensity={2.2} position={[0, 5, -3]} scale={[10, 4, 1]} color="#ffffff" />
          <Lightformer form="rect" intensity={1.4} position={[-6, 2, 2]} scale={[6, 3, 1]} color="#8ab8ff" />
          <Lightformer form="rect" intensity={1.1} position={[6, -1, 2]} scale={[6, 3, 1]} color="#d8e6ff" />
          <Lightformer form="ring" intensity={0.8} position={[0, -5, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[8, 8, 1]} color={accentColor} />
        </group>
      </Environment>

      {/* Architectural stage floor & corridor perspective grid */}
      <mesh position={[0, -2.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[7.5, 64]} />
        <meshStandardMaterial color="#161b26" metalness={0.85} roughness={0.32} transparent opacity={0.48} />
      </mesh>
      <gridHelper args={[14, 28, "#313b52", "#1c2231"]} position={[0, -2.03, 0]} />

      <OrbitControls
        enablePan={false}
        enableZoom={false}
        minPolarAngle={Math.PI * 0.24}
        maxPolarAngle={Math.PI * 0.62}
        rotateSpeed={0.55}
      />

      {children}
    </>
  );
}
