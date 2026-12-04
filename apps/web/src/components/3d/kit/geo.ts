import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { BufferGeometry } from "three";

const cache = new Map<string, BufferGeometry>();

/** Shared rounded-box geometry (one GPU buffer per unique size across all scenes). */
export function roundedBox(w: number, h: number, d: number, r = 0.04, seg = 3): BufferGeometry {
  const k = `${w}|${h}|${d}|${r}|${seg}`;
  let g = cache.get(k);
  if (!g) {
    g = new RoundedBoxGeometry(w, h, d, seg, r);
    cache.set(k, g);
  }
  return g;
}
