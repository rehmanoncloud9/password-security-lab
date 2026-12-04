import { useEffect, useRef, type ComponentRef, type ReactNode } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls, Sparkles } from "@react-three/drei";
import { AdditiveBlending, Color, type MeshBasicMaterial, type PointLight } from "three";
import { damp, FLOOR_Y, safeDt } from "./kit/math";
import { useTier } from "./kit/quality";

type Vec3 = readonly [number, number, number];
type Controls = ComponentRef<typeof OrbitControls>;

/**
 * Glides the camera + orbit target to a new view, then lets go so the user's
 * drag is never fought. Any user interaction cancels the glide immediately.
 */
function CameraDirector({ position, target }: { position: Vec3; target: Vec3 }) {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as Controls | null;
  const busy = useRef(false);
  const key = `${position.join()}|${target.join()}`;
  const first = useRef(true);

  useEffect(() => {
    // Initial view is set by the Canvas/OrbitControls props, so only glide on later changes.
    if (first.current) {
      first.current = false;
      return;
    }
    busy.current = true;
  }, [key]);

  useEffect(() => {
    if (!controls) return;
    const stop = () => {
      busy.current = false;
    };
    controls.addEventListener("start", stop);
    return () => controls.removeEventListener("start", stop);
  }, [controls]);

  useFrame((_, rawDt) => {
    if (!busy.current || !controls) return;
    const dt = safeDt(rawDt);
    let delta = 0;
    for (let i = 0; i < 3; i++) {
      const a = (["x", "y", "z"] as const)[i]!;
      const p = damp(camera.position[a], position[i]!, 4, dt);
      const t = damp(controls.target[a], target[i]!, 4, dt);
      delta += Math.abs(p - position[i]!) + Math.abs(t - target[i]!);
      camera.position[a] = p;
      controls.target[a] = t;
    }
    controls.update();
    if (delta < 0.003) busy.current = false;
  });
  return null;
}

/** Accent light + floor calibration ring whose colour eases toward the current tone instead of snapping. */
function AccentRig({ color }: { color: string }) {
  const light = useRef<PointLight>(null);
  const ringMat = useRef<MeshBasicMaterial>(null);
  const goal = useRef(new Color(color));
  useEffect(() => {
    goal.current.set(color);
  }, [color]);
  useFrame((_, dt) => {
    const k = 1 - Math.exp(-6 * safeDt(dt));
    light.current?.color.lerp(goal.current, k);
    ringMat.current?.color.lerp(goal.current, k);
  });
  return (
    <>
      <pointLight ref={light} position={[0, -1.6, 3.5]} intensity={1.45} color={color} distance={14} />
      <mesh position={[0, FLOOR_Y - 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.55, 2.62, 96]} />
        <meshBasicMaterial
          ref={ringMat}
          color={color}
          transparent
          opacity={0.28}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </>
  );
}

/**
 * 100% local procedural studio lighting & HDR Lightformer reflection rig.
 * Zero external HDRI network fetches.
 */
export function SceneStudio({
  accentColor = "#4d94ff",
  cameraPosition,
  target = [0, -0.2, 0.5],
  children,
}: {
  accentColor?: string;
  /** When this changes the camera glides there (and releases to the user afterwards). */
  cameraPosition?: Vec3;
  target?: Vec3;
  children: ReactNode;
}) {
  const tier = useTier();
  return (
    <>
      <color attach="background" args={["#0a0d14"]} />
      <fog attach="fog" args={["#0a0d14", 8, 18]} />
      <ambientLight intensity={0.42} />
      <directionalLight position={[5, 8, 6]} intensity={1.9} color="#ffffff" />
      <directionalLight position={[-6, 3, -4]} intensity={0.9} color="#9bc2ff" />
      <directionalLight position={[0, 4, -6]} intensity={0.65} color="#88b4ff" />
      <AccentRig color={accentColor} />

      <Environment resolution={tier === 0 ? 128 : 256} frames={1}>
        <group rotation={[-Math.PI / 3, 0, 0]}>
          <Lightformer form="rect" intensity={2.2} position={[0, 5, -3]} scale={[10, 4, 1]} color="#ffffff" />
          <Lightformer form="rect" intensity={1.4} position={[-6, 2, 2]} scale={[6, 3, 1]} color="#8ab8ff" />
          <Lightformer form="rect" intensity={1.1} position={[6, -1, 2]} scale={[6, 3, 1]} color="#d8e6ff" />
          <Lightformer form="ring" intensity={0.8} position={[0, -5, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[8, 8, 1]} color={accentColor} />
        </group>
      </Environment>

      {/* Stage floor: dark glossy disc + brushed rim + perspective grid, with soft real contact shadows */}
      <mesh position={[0, FLOOR_Y - 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[7.5, 64]} />
        <meshStandardMaterial color="#161b26" metalness={0.85} roughness={0.32} transparent opacity={0.55} />
      </mesh>
      <mesh position={[0, FLOOR_Y - 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[5.4, 0.045, 16, 96]} />
        <meshStandardMaterial color="#2a3245" metalness={0.88} roughness={0.22} />
      </mesh>
      <gridHelper args={[14, 28, "#313b52", "#1c2231"]} position={[0, FLOOR_Y - 0.03, 0]} />
      {tier > 0 && (
        <ContactShadows
          position={[0, FLOOR_Y - 0.01, 0]}
          opacity={0.6}
          scale={12}
          blur={2.4}
          far={4}
          resolution={tier === 2 ? 512 : 256}
          color="#000000"
        />
      )}
      {tier === 2 && (
        <Sparkles count={45} scale={[9, 4, 9]} size={2.2} speed={0.25} opacity={0.45} color={accentColor} position={[0, 0.5, 0]} />
      )}

      <OrbitControls
        makeDefault
        enablePan={false}
        enableZoom={false}
        enableDamping
        dampingFactor={0.08}
        target={[target[0], target[1], target[2]]}
        minPolarAngle={Math.PI * 0.24}
        maxPolarAngle={Math.PI * 0.62}
        rotateSpeed={0.55}
      />
      {cameraPosition && <CameraDirector position={cameraPosition} target={target} />}

      {children}
    </>
  );
}
