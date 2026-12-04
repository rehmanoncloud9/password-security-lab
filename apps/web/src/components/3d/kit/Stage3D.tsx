import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Canvas, type RootState } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { ACESFilmicToneMapping } from "three";
import { initialTier, TierContext, type Tier } from "./quality";

type Cam = { position: [number, number, number]; fov?: number };

/**
 * Shared <Canvas> wrapper for every scene:
 *  - adaptive quality tier (DPR + effects) driven by live frame-rate
 *  - pauses rendering while the tab is hidden
 *  - recovers from WebGL context loss by remounting the canvas
 */
export function Stage3D({ camera, children }: { camera: Cam; children: ReactNode }) {
  const [tier, setTier] = useState<Tier>(initialTier);
  const [epoch, setEpoch] = useState(0);
  const [visible, setVisible] = useState(() => typeof document === "undefined" || !document.hidden);
  const epochRef = useRef(0);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    const onVis = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      alive.current = false;
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const onCreated = useCallback(({ gl }: RootState) => {
    const mine = epochRef.current;
    gl.domElement.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      // Ignore losses caused by our own remount / unmount teardown.
      if (!alive.current || mine !== epochRef.current) return;
      epochRef.current += 1;
      window.setTimeout(() => alive.current && setEpoch(epochRef.current), 200);
    });
  }, []);

  const dpr: [number, number] = tier === 2 ? [1, 2] : tier === 1 ? [1, 1.5] : [1, 1];

  return (
    <Canvas
      key={epoch}
      camera={{ fov: 42, ...camera }}
      dpr={dpr}
      frameloop={visible ? "always" : "never"}
      gl={{ antialias: tier > 0, powerPreference: "high-performance", toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.08 }}
      onCreated={onCreated}
      aria-hidden="true"
    >
      <TierContext.Provider value={tier}>
        <PerformanceMonitor flipflops={3} onDecline={() => setTier((t) => (t > 0 ? ((t - 1) as Tier) : t))} />
        {children}
      </TierContext.Provider>
    </Canvas>
  );
}
