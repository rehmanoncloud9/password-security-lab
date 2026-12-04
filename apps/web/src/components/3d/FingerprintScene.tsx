import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import type { Group } from "three";

/** 64 bars, one per hex digit; bar height = digit value (0..15). Same hash always gives the same shape. */
function Bars({ hex, marks }: { hex: string; marks: ReadonlySet<number> }) {
  const g = useRef<Group>(null);
  useFrame(({ clock }) => { if (g.current) g.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.4) * 0.35; });
  const vals = useMemo(() => Array.from(hex, (c) => parseInt(c, 16)), [hex]);
  return (
    <group ref={g} position={[-3.15, -0.8, 0]}>
      {vals.map((v, i) => {
        const h = 0.15 + v / 15 * 1.6;
        return (
          <mesh key={i} position={[(i % 32) * 0.2, h / 2 + (i < 32 ? 0 : -2.1), 0]}>
            <boxGeometry args={[0.14, h, 0.14]} />
            <meshStandardMaterial color={marks.has(i) ? "#ff4d5a" : "#6aa8ff"} />
          </mesh>);
      })}
    </group>
  );
}

export default function FingerprintScene({ hex, changed }: { hex: string; changed?: ReadonlySet<number> }) {
  return (
    <Canvas camera={{ position: [0, 0, 5.2], fov: 45 }} dpr={[1, 1.5]} aria-hidden="true">
      <ambientLight intensity={0.9} />
      <directionalLight position={[3, 4, 5]} intensity={1.2} />
      <Bars hex={hex} marks={changed ?? new Set()} />
    </Canvas>
  );
}
