import { MathUtils } from "three";

export const FLOOR_Y = -2;
export const damp = MathUtils.damp;
export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
/** Cap huge frame gaps (hidden tab, GC) so animation never teleports. */
export const safeDt = (dt: number): number => (dt > 0.05 ? 0.05 : dt);
/** Deterministic pseudo-noise in [0,1) so renders are reproducible. */
export const hash01 = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
