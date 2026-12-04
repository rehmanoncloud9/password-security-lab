import { lazy, useEffect, useMemo, useState } from "react";
import { motion, MotionConfig } from "framer-motion";
import { analyze, type Finding } from "@psa/core";
import { useDebounced } from "../../hooks/useDebounced";
import { Safe3D } from "../../components/ui/Safe3D";
import { HashPanel } from "./HashPanel";

const Scanner = lazy(() => import("../../components/3d/ScannerScene"));

const ICON: Record<Finding["severity"], string> = { critical: "✖", high: "▲", medium: "●", info: "ℹ" };

function Highlighted({ pw, findings }: { pw: string; findings: readonly Finding[] }) {
  const bad = new Set<number>();
  for (const f of findings) for (let i = 0; i < f.match.length; i++) bad.add(f.start + i);
  return (
    <p className="chars" aria-label="Password with weak parts marked">
      {Array.from(pw).map((c, i) => <span key={i} className={bad.has(i) ? "ch bad" : "ch"}>{c}</span>)}
    </p>
  );
}

export function AnalyzerScreen() {
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const live = useDebounced(pw);
  // Password lives only in this component's memory; cleared on unmount.
  useEffect(() => () => setPw(""), []);
  const r = useMemo(() => (live ? analyze(live) : null), [live]);
  const bad = useMemo(() => { const b = new Set<number>(); r?.findings.forEach((f) => { for (let i = 0; i < f.match.length; i++) b.add(f.start + i); }); return b; }, [r]);
  const tone = !r ? "idle" : r.score < 40 ? "red" : r.score < 70 ? "amber" : "green";
  return (
    <MotionConfig reducedMotion="user">
    <section aria-labelledby="h-analyzer">
      <h1 id="h-analyzer">How secure is your password?</h1>
      <p className="lead">Analysis runs in this tab. Nothing is sent, saved or logged.</p>
      <div className="inputrow">
        <label htmlFor="pw" className="sr">Password to analyze</label>
        <input id="pw" type={show ? "text" : "password"} value={pw} onChange={(e) => setPw(e.target.value)}
          autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} placeholder="Type a password to test" />
        <button type="button" className="ghost" onClick={() => setShow((s) => !s)} aria-pressed={show}>{show ? "Hide" : "Show"}</button>
      </div>
      <Safe3D>
        <div className="stage" role="img" aria-label={r ? `Scanner showing a ${r.label} password` : "Scanner waiting for a password"}>
          <Scanner password={live} tone={tone} badIndexes={bad} />
        </div>
      </Safe3D>
      {r && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 24 }}
          className="result" data-tone={tone} aria-live="polite">
          <div className="score"><strong>{r.score}</strong><span>/100</span><em>{tone === "green" ? "✔" : tone === "amber" ? "▲" : "✖"} {r.label}</em></div>
          {show && <Highlighted pw={live} findings={r.findings} />}
          <dl className="facts">
            <div><dt>Length</dt><dd>{r.entropy.length}</dd></div>
            <div><dt>Character set size N</dt><dd>{r.entropy.charsetSize}</dd></div>
            <div><dt>Theoretical entropy H = L x log2(N)</dt><dd>{r.entropy.bits.toFixed(1)} bits</dd></div>
          </dl>
          <p className="note">Entropy assumes random characters. Real passwords follow patterns, so the score also looks for them.</p>
          {r.findings.length === 0 ? <p className="ok">✔ No predictable patterns found by our rules.</p> : (
            <ul className="findings">
              {r.findings.map((f, i) => (
                <li key={i} data-sev={f.severity}>
                  <b><span aria-hidden>{ICON[f.severity]}</span> {f.severity}: {f.id}</b>
                  <span>{f.explanation}</span><span className="fix">Fix: {f.fix}</span>
                </li>))}
            </ul>)}
        </motion.div>)}
      <HashPanel password={live} />
    </section>
    </MotionConfig>
  );
}
