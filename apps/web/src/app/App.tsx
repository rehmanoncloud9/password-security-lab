import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { SCREENS } from "./screens";
import { AnalyzerScreen } from "../features/analyzer/AnalyzerScreen";
import { InspectionScreen } from "../features/inspection/InspectionScreen";
import { AttackScreen } from "../features/attacks/AttackScreen";
import { StorageLabScreen } from "../features/storage/StorageLabScreen";
import { RiskScreen } from "../features/risk/RiskScreen";
import { GeneratorScreen } from "../features/generator/GeneratorScreen";
import { AlgorithmsScreen } from "../features/education/AlgorithmsScreen";
import { MoonIcon, ShieldIcon, SunIcon } from "../components/ui/Icons";
import { canUse3D, hasWebGL, prefersReducedMotion } from "../utils/webgl";

class ScreenBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="screen-error" role="alert">
        <h2>This screen hit a problem</h2>
        <p>Your password was not stored or sent anywhere. Try again or switch to another screen.</p>
        <button type="button" onClick={() => this.setState({ failed: false })}>Try again</button>
      </div>
    );
  }
}

const fromHash = () => SCREENS.find((s) => s.id === location.hash.slice(1))?.id ?? "analyzer";

export function App() {
  const [id, setId] = useState(fromHash);
  const mainRef = useRef<HTMLElement>(null);
  const [mode3D, setMode3D] = useState(() => canUse3D());
  const first = useRef(true);
  // Password lives strictly in React memory; never persisted or put in URL.
  const [password, setPassword] = useState("");
  const [dark, setDark] = useState<boolean>(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
      : true,
  );

  useEffect(() => {
    if (typeof matchMedia !== "function") return;
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setMode3D(!prefersReducedMotion() && hasWebGL());
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  useEffect(() => {
    const onHash = () => setId(fromHash());
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("theme-dark", dark);
    root.classList.toggle("theme-light", !dark);
  }, [dark]);

  useEffect(() => {
    const s = SCREENS.find((x) => x.id === id);
    document.title = s ? `${s.title} · Password Security Analyzer` : "Password Security Analyzer";
    if (first.current) { first.current = false; return; }
    window.scrollTo?.({ top: 0 });
    mainRef.current?.focus({ preventScroll: true });
  }, [id]);

  const navigate = (screenId: string) => {
    location.hash = screenId;
    setId(screenId);
  };

  return (
    <div className="shell">
      <a href="#main" className="skip-link" onClick={(e) => { e.preventDefault(); mainRef.current?.focus(); }}>Skip to content</a>
      <header className="topbar">
        <div className="topbar-inner">
          <a
            href="#analyzer"
            className="brand"
            onClick={(e) => {
              e.preventDefault();
              navigate("analyzer");
            }}
          >
            <span className="brand-mark">
              <ShieldIcon size={15} />
            </span>
            <span>Password Security Analyzer</span>
          </a>

          <nav className="nav-track" aria-label="Screens">
            {SCREENS.map((s) => (
              <a key={s.id} href={`#${s.id}`} aria-current={s.id === id ? "page" : undefined}>
                {s.title}
              </a>
            ))}
          </nav>

          <div className="header-actions">
            <span className="privacy-badge" title="100% browser-local execution with zero network calls or storage writes">
              <ShieldIcon size={13} />
              Your password stays on this device.
            </span>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setDark((d) => !d)}
              aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
              title={dark ? "Switch to light theme" : "Switch to dark theme"}
            >
              {dark ? <SunIcon size={15} /> : <MoonIcon size={15} />}
            </button>
          </div>
        </div>
      </header>

      <main id="main" ref={mainRef} tabIndex={-1}>
        <ScreenBoundary key={id}>
        {id === "analyzer" && (
          <AnalyzerScreen password={password} onPasswordChange={setPassword} onNavigate={navigate} />
        )}
        {id === "inspection" && (
          <InspectionScreen password={password} onPasswordChange={setPassword} onNavigate={navigate} />
        )}
        {id === "attacks" && <AttackScreen password={password} onNavigate={navigate} />}
        {id === "storage" && <StorageLabScreen password={password} onNavigate={navigate} />}
        {id === "risk" && <RiskScreen password={password} onNavigate={navigate} />}
        {id === "improve" && (
          <GeneratorScreen
            originalPassword={password}
            onUseInAnalyzer={(next) => {
              setPassword(next);
              navigate("analyzer");
            }}
            onNavigate={navigate}
          />
        )}
        {id === "algorithms" && <AlgorithmsScreen onNavigate={navigate} />}
      </ScreenBoundary>
      </main>

      <footer className="site-footer">
        <span>NUST SEECS · 3rd Semester Information Security Project · Local Web Crypto Engine</span>
        <span>{mode3D ? "3D WebGL active (2D fallback ready)" : "2D accessible mode"} · Zero telemetry, zero storage</span>
      </footer>
    </div>
  );
}

