import { createContext, useContext } from "react";

/** 0 = lean (phones / weak GPUs), 1 = balanced, 2 = full fidelity. Adapts live via PerformanceMonitor. */
export type Tier = 0 | 1 | 2;

export const TierContext = createContext<Tier>(1);
export const useTier = (): Tier => useContext(TierContext);

export function initialTier(): Tier {
  try {
    if (typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches) return 0;
    const cores = typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 4 : 4;
    return cores >= 8 ? 2 : 1;
  } catch {
    return 1;
  }
}
