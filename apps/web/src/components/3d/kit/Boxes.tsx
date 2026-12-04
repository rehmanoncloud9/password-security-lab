import { useLayoutEffect, useRef, type ReactNode } from "react";
import { Object3D, type BufferGeometry, type InstancedMesh } from "three";

export interface BoxItem {
  p: readonly [number, number, number];
  /** Y rotation (radians) */
  ry?: number;
  /** Z rotation (radians) */
  rz?: number;
  /** Non-uniform scale */
  s?: readonly [number, number, number];
}

const tmp = new Object3D();

/** One draw call for N identical-geometry items. Pass a material as children. */
export function Boxes({ items, geometry, max, children }: { items: readonly BoxItem[]; geometry: BufferGeometry; max: number; children: ReactNode }) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const n = Math.min(items.length, max);
    for (let i = 0; i < n; i++) {
      const it = items[i]!;
      tmp.position.set(it.p[0], it.p[1], it.p[2]);
      tmp.rotation.set(0, it.ry ?? 0, it.rz ?? 0);
      tmp.scale.set(it.s?.[0] ?? 1, it.s?.[1] ?? 1, it.s?.[2] ?? 1);
      tmp.updateMatrix();
      m.setMatrixAt(i, tmp.matrix);
    }
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
  }, [items, max]);
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, max]} frustumCulled={false}>
      {children}
    </instancedMesh>
  );
}

