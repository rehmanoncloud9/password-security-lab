/** Progressive enhancement gate: 3D only when WebGL works and the user allows motion. */
let cached: boolean | undefined;

/**
 * Probes WebGL support once and releases the probe context immediately.
 * (Previously a new context was created on every call, leaking one per render until the
 * browser's ~16 context cap killed the real canvas -> blank white 3D panel.)
 */
export function hasWebGL(): boolean {
  if (cached !== undefined) return cached;
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | WebGL2RenderingContext | null;
    cached = !!gl;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    cached = false;
  }
  return cached;
}
export const prefersReducedMotion = (): boolean =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export const canUse3D = (): boolean => !prefersReducedMotion() && hasWebGL();
