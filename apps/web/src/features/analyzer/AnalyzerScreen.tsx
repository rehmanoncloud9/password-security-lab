import { lazy, useEffect, useMemo, useState } from "react";
import { analyze, bitDifference, sha256Hex, type Finding } from "@psa/core";
import { useDebounced } from "../../hooks/useDebounced";
import { Safe3D } from "../../components/ui/Safe3D";
import { MeterHud } from "../../components/ui/MeterHud";
import { Fingerprint2DFallback, Scanner2DFallback } from "../../components/ui/VisualFallbacks";
import {
  AlertIcon,
  ArrowRightIcon,
  CheckIcon,
  CriticalIcon,
  EyeIcon,
  EyeOffIcon,
} from "../../components/ui/Icons";

const Scanner = lazy(() => import("../../components/3d/ScannerScene"));

const SAMPLES = [
  { label: "Password1!", value: "Password1!" },
  { label: "qwerty2024", value: "qwerty2024" },
  { label: "correcthorse...", value: "correcthorsebatterystaple" },
  { label: "kT9#vQ2$...", value: "kT9#vQ2$mZx7!pLw" },
];

type Tab = "overview" | "details" | "sha256" | "how";

function StatusIcon({ status }: { status: "pass" | "warn" | "fail" }) {
  if (status === "pass") return <CheckIcon size={13} />;
  if (status === "warn") return <AlertIcon size={13} />;
  return <CriticalIcon size={13} />;
}

function Highlighted({ pw, findings }: { pw: string; findings: readonly Finding[] }) {
  const bad = new Set<number>();
  for (const f of findings) for (let i = 0; i < f.match.length; i++) bad.add(f.start + i);
  return (
    <div className="chars" aria-label="Password with weak parts marked">
      {Array.from(pw).map((c, i) => (
        <span key={i} className={bad.has(i) ? "ch bad" : "ch"}>
          {c === " " ? "\u2423" : c}
        </span>
      ))}
    </div>
  );
}

export function AnalyzerScreen({
  password,
  onPasswordChange,
  onNavigate,
}: {
  password: string;
  onPasswordChange: (next: string) => void;
  onNavigate: (screenId: string) => void;
}) {
  const [show, setShow] = useState(false);
  const [tab, setTab] = useState<Tab>("overview");
  const [digest, setDigest] = useState("");
  const [other, setOther] = useState("");
  const [tweaked, setTweaked] = useState(false);

  const live = useDebounced(password, 80);
  const r = useMemo(() => (live ? analyze(live) : null), [live]);
  const bad = useMemo(() => {
    const b = new Set<number>();
    r?.findings.forEach((f) => {
      for (let i = 0; i < f.match.length; i++) b.add(f.start + i);
    });
    return b;
  }, [r]);

  useEffect(() => {
    setTweaked(false);
    setOther("");
    if (!live) {
      setDigest("");
      return;
    }
    let active = true;
    sha256Hex(live).then((h) => active && setDigest(h));
    return () => {
      active = false;
    };
  }, [live]);

  const flipChar = async () => {
    if (!live) return;
    const last = Array.from(live).pop() ?? "a";
    const flipped =
      live.slice(0, live.length - last.length) +
      String.fromCodePoint((last.codePointAt(0)! ^ 1) || 97);
    setOther(await sha256Hex(flipped));
    setTweaked(true);
  };

  const diff = useMemo(
    () => (tweaked && other && digest ? bitDifference(digest, other) : 0),
    [tweaked, other, digest],
  );
  const changed = useMemo(
    () => new Set(tweaked ? [...digest].flatMap((c, i) => (c !== other[i] ? [i] : [])) : []),
    [tweaked, digest, other],
  );

  const tone = !r ? "idle" : r.score < 40 ? "red" : r.score < 70 ? "amber" : "green";
  const barColor = tone === "green" ? "var(--green)" : tone === "amber" ? "var(--amber)" : "var(--red)";
  const visualMode = tab === "sha256" && live ? "lattice" : "scanner";

  return (
    <section aria-labelledby="h-analyzer" className="cockpit">
      <div className="cockpit-panel">
        <div className="cockpit-body">
          <div>
            <span className="eyebrow">01 · Analyze</span>
            <h1 id="h-analyzer">How secure is your password?</h1>
            <p className="lead">Runs locally in memory. Nothing is sent, saved, or logged.</p>
          </div>

          <form className="inputrow" onSubmit={(e) => e.preventDefault()}>
            <label htmlFor="pw" className="sr">Password to analyze</label>
            <input
              id="pw"
              name="password-input"
              className="pw-input"
              type={show ? "text" : "password"}
              value={password}
              onChange={(e) => onPasswordChange(e.target.value)}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              placeholder="Type a password to test"
            />
            <button type="button" className="ghost" onClick={() => setShow((s) => !s)} aria-pressed={show}>
              {show ? <EyeOffIcon size={15} /> : <EyeIcon size={15} />}
              {show ? "Hide" : "Show"}
            </button>
            {password && (
              <button type="button" className="ghost" onClick={() => onPasswordChange("")}>
                Clear
              </button>
            )}
          </form>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {SAMPLES.map((s) => (
              <button
                key={s.label}
                type="button"
                className="ghost"
                style={{ padding: "4px 9px", fontSize: "0.76rem" }}
                onClick={() => onPasswordChange(s.value)}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="segmented" role="tablist" aria-label="Analysis views">
            {(
              [
                ["overview", "Overview"],
                ["details", "Details"],
                ["sha256", "SHA-256"],
                ["how", "How it works"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                className={tab === id ? "on" : undefined}
                onClick={() => setTab(id)}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === "overview" && r && (
            <div className="cockpit-body" style={{ gap: 10 }} aria-live="polite">
              <div className="score-hero">
                <div className="score-main">
                  <strong>{r.score}</strong>
                  <span>/ 100</span>
                </div>
                <span className="tag" data-tone={tone === "idle" ? undefined : tone}>
                  <StatusIcon status={tone === "green" ? "pass" : tone === "amber" ? "warn" : "fail"} />
                  {r.label.toUpperCase()}
                </span>
              </div>

              <div className="score-bar" aria-hidden="true">
                <div className="score-bar-fill" style={{ width: `${r.score}%`, background: barColor }} />
              </div>

              <div className="stations-compact" aria-label="Four analysis stations">
                {r.stations.map((st) => {
                  const stTone = st.status === "pass" ? "green" : st.status === "warn" ? "amber" : "red";
                  return (
                    <div key={st.id} className="station">
                      <div className="station-head">
                        <span style={{ fontWeight: 600, fontSize: "0.8rem" }}>{st.title}</span>
                        <span className="tag" data-tone={stTone}>
                          <StatusIcon status={st.status} />
                          {st.metric}
                        </span>
                      </div>
                      <p className="note" style={{ fontSize: "0.76rem" }}>{st.summary}</p>
                    </div>
                  );
                })}
              </div>

              <p className="note">
                Theoretical entropy is <strong className="num">{r.entropy.bits.toFixed(1)} bits</strong> (H = L x log2 N), assuming random selection. Our rules adjust for human patterns.
              </p>
            </div>
          )}

          {tab === "overview" && !r && (
            <div className="card-subtle">
              <p className="note">
                Type a password or pick a sample above to watch the 3D optical scanner inspect length, character set size N, blocklist exposure, and predictable patterns.
              </p>
            </div>
          )}

          {tab === "details" && r && (
            <div className="cockpit-body" style={{ gap: 10 }}>
              {show && <Highlighted pw={live} findings={r.findings} />}
              <dl className="facts">
                <div><dt>Length (L)</dt><dd>{r.entropy.length} chars</dd></div>
                <div><dt>Charset Size (N)</dt><dd>{r.entropy.charsetSize}</dd></div>
                <div><dt>Entropy H = L log2 N</dt><dd>{r.entropy.bits.toFixed(1)} bits</dd></div>
                <div><dt>Search Space N^L</dt><dd>{r.searchSpaceLabel}</dd></div>
              </dl>
              {r.findings.length === 0 ? (
                <p className="ok"><CheckIcon size={15} /> No predictable patterns found by our rules.</p>
              ) : (
                <ul className="findings">
                  {r.findings.map((f, i) => (
                    <li key={`${f.id}-${i}`} data-sev={f.severity}>
                      <b>{f.severity.toUpperCase()}: {f.id}</b>
                      <span>{f.explanation}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {tab === "sha256" && (
            <div className="cockpit-body" style={{ gap: 10 }}>
              {!live ? (
                <p className="note">Enter a password first to inspect its 256-bit SHA-256 fingerprint and 3D nibble lattice.</p>
              ) : (
                <>
                  <code className="digest" aria-label="SHA-256 digest">
                    {[...digest].map((c, i) => (
                      <span key={i} className={changed.has(i) ? "dx" : undefined}>{c}</span>
                    ))}
                  </code>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                    <button type="button" className="ghost" onClick={flipChar}>
                      Change one character
                    </button>
                    {tweaked && (
                      <span className="note num" style={{ color: "var(--text)" }}>
                        <strong>{diff} / 256 bits</strong> flipped ({Math.round((diff / 256) * 100)}%)
                      </span>
                    )}
                  </div>
                  <p className="note">
                    Avalanche effect: modifying 1 character alters ~50% of the 64-digit hex lattice. Fast SHA-256 alone is still unsafe for storage.
                  </p>
                </>
              )}
            </div>
          )}

          {tab === "how" && (
            <ol className="pipeline">
              <li><b>1. Input</b><span>Password string held strictly in browser RAM.</span></li>
              <li><b>2. Process</b><span>Evaluates H = L log2(N), 1,000-entry blocklist Set, walks, sequences, repeats, years, and EFF word splits.</span></li>
              <li><b>3. Output</b><span>0–100 score, 4 station checks, and 256-bit SHA-256 fingerprint.</span></li>
            </ol>
          )}
        </div>

        <div className="story-footer">
          <span className="note">Step 1 of 6 · Understand weaknesses next</span>
          <button type="button" className="primary" onClick={() => onNavigate("inspection")}>
            Inspect <ArrowRightIcon />
          </button>
        </div>
      </div>

      <div className="cockpit-stage" role="img" aria-label={r ? `3D Scanner showing a ${r.label} password` : "3D Scanner awaiting input"}>
        <div className="stage-canvas">
          <Safe3D
            fallback={
              visualMode === "lattice" ? (
                <Fingerprint2DFallback hex={digest || "0".repeat(64)} changed={changed} />
              ) : (
                <Scanner2DFallback tone={tone} length={Array.from(live).length} badIndexes={bad} />
              )
            }
          >
            <Scanner
              password={live}
              tone={tone}
              badIndexes={bad}
              score={r?.score ?? 0}
              visualMode={visualMode}
              digestHex={digest}
              changedIndexes={changed}
            />
          </Safe3D>
        </div>

        <div className="stage-hud-top">
          <div className="hud-chip">
            <strong>{visualMode === "lattice" ? "SHA-256 8x8 Lattice" : "Vault Gate & Attacker Proximity"}</strong>
          </div>
          {visualMode === "lattice" ? (
            <MeterHud
              label="Avalanche"
              valueText={`${diff} / 256 bits`}
              percent={(diff / 256) * 100}
              tone={tweaked ? "green" : "idle"}
              statusText={tweaked ? `${Math.round((diff / 256) * 100)}% bits flipped` : "Click Change 1 char"}
            />
          ) : (
            <MeterHud
              label="Vault Meter"
              valueText={r ? `${r.score} / 100` : "Standby"}
              percent={r ? r.score : 0}
              tone={tone}
              statusText={
                !r
                  ? "Awaiting input"
                  : r.score < 30
                    ? "Attacker Inside Vault"
                    : r.score < 70
                      ? "Attacker At Threshold"
                      : "Attacker Repelled"
              }
            />
          )}
        </div>

        <div className="stage-hud-bottom">
          <div className="hud-chip">
            {visualMode === "lattice"
              ? tweaked
                ? `${diff} of 256 bits flipped (avalanche)`
                : "64 hexadecimal nibbles (256 bits)"
              : live
                ? `${r?.findings.length ?? 0} pattern issue(s) highlighted in crystal rail`
                : "Drag to orbit 3D apparatus"}
          </div>
          <div className="hud-chip">Drag to rotate</div>
        </div>
      </div>
    </section>
  );
}
