import { Component, Suspense, type ReactNode } from "react";
import { canUse3D } from "../../utils/webgl";

class Boundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

/** Renders 3D only if supported; any failure (lazy load, WebGL context) falls back to the 2D content. */
export function Safe3D({ children, fallback = null }: { children: ReactNode; fallback?: ReactNode }) {
  if (!canUse3D()) return <>{fallback}</>;
  return <Boundary fallback={fallback}><Suspense fallback={fallback}>{children}</Suspense></Boundary>;
}
