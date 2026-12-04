/** Progressive enhancement gate: 3D only when WebGL works and the user allows motion. */
export function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch { return false; }
}
export const prefersReducedMotion = (): boolean =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export const canUse3D = (): boolean => !prefersReducedMotion() && hasWebGL();
