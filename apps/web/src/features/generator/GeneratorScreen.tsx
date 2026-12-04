import { lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { analyze, generatePassword } from "@psa/core";
import { Safe3D } from "../../components/ui/Safe3D";
import { MeterHud } from "../../components/ui/MeterHud";
import { Shield2DFallback } from "../../components/ui/VisualFallbacks";
import { ArrowRightIcon, CheckIcon, CopyIcon } from "../../components/ui/Icons";

const Generator3D = lazy(() => import("../../components/3d/GeneratorScene"));

export function GeneratorScreen({
  originalPassword,
  onUseInAnalyzer,
  onNavigate,
}: {
  originalPassword: string;
  onUseInAnalyzer: (next: string) => void;
  onNavigate?: (screenId: string) => void;
}) {
  const [mode, setMode] = useState<"random" | "passphrase">("random");
  const [len, setLen] = useState(20);
  const [words, setWords] = useState(6);
  const [lower, setLower] = useState(true);
  const [upper, setUpper] = useState(true);
  const [numbers, setNumbers] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [excludeAmbiguous, setExcludeAmbiguous] = useState(false);
  const [separator, setSeparator] = useState("-");
  const [generated, setGenerated] = useState(() =>
    generatePassword({ mode: "random", length: 20, lowercase: true, uppercase: true, numbers: true, symbols: true }),
  );
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const didMount = useRef(false);
  useEffect(() => () => clearTimeout(copyTimer.current), []);

  const hasAtLeastOnePool = lower || upper || numbers || symbols;

  const regenerate = useCallback(
    (
      nextMode: "random" | "passphrase",
      opts: { len: number; lower: boolean; upper: boolean; numbers: boolean; symbols: boolean; excludeAmbiguous: boolean; words: number; separator: string },
    ) => {
      setCopied(false);
      setCopyError(false);
      if (nextMode === "random" && !(opts.lower || opts.upper || opts.numbers || opts.symbols)) return;
      try {
        setGenerated(
          generatePassword(
            nextMode === "random"
              ? {
                  mode: "random",
                  length: opts.len,
                  lowercase: opts.lower,
                  uppercase: opts.upper,
                  numbers: opts.numbers,
                  symbols: opts.symbols,
                  excludeAmbiguous: opts.excludeAmbiguous,
                }
              : { mode: "passphrase", wordCount: opts.words, separator: opts.separator },
          ),
        );
        setError(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Generation failed.");
      }
    },
    [],
  );

  useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      return;
    }
    regenerate(mode, { len, lower, upper, numbers, symbols, excludeAmbiguous, words, separator });
  }, [mode, len, lower, upper, numbers, symbols, excludeAmbiguous, words, separator, regenerate]);

  const copy = useCallback(async () => {
    clearTimeout(copyTimer.current);
    try {
      if (!navigator.clipboard?.writeText) throw new Error("unavailable");
      await navigator.clipboard.writeText(generated.password);
      setCopied(true);
      setCopyError(false);
    } catch {
      setCopied(false);
      setCopyError(true);
    }
    copyTimer.current = setTimeout(() => {
      setCopied(false);
      setCopyError(false);
    }, 2500);
  }, [generated.password]);

  const make = () => {
    regenerate(mode, { len, lower, upper, numbers, symbols, excludeAmbiguous, words, separator });
  };

  const beforeReport = useMemo(() => (originalPassword ? analyze(originalPassword) : null), [originalPassword]);
  const afterReport = useMemo(() => analyze(generated.password), [generated.password]);
  const scoreDelta = beforeReport ? afterReport.score - beforeReport.score : null;

  return (
    <section aria-labelledby="h-gen" className="cockpit">
      <div className="cockpit-panel">
        <div className="cockpit-body">
          <div>
            <span className="eyebrow">06 · Improve Password</span>
            <h1 id="h-gen">Generate a stronger credential</h1>
            <p className="lead">Web Crypto CSPRNG with unbiased rejection sampling. Store in a password manager.</p>
          </div>

          <div className="segmented" role="group" aria-label="Generation mode">
            <button type="button" aria-pressed={mode === "random"} className={mode === "random" ? "on" : undefined} onClick={() => setMode("random")}>
              Random
            </button>
            <button type="button" aria-pressed={mode === "passphrase"} className={mode === "passphrase" ? "on" : undefined} onClick={() => setMode("passphrase")}>
              EFF Passphrase
            </button>
          </div>

          {mode === "random" ? (
            <div className="card-subtle" style={{ display: "grid", gap: 8 }}>
              <label style={{ fontSize: "0.84rem", fontWeight: 600 }}>
                Length: <span className="num">{len} chars</span>
                <input type="range" min={8} max={64} value={len} aria-valuetext={`${len} characters`} onChange={(e) => setLen(+e.target.value)} />
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, fontSize: "0.8rem" }}>
                {[
                  ["a–z", lower, setLower],
                  ["A–Z", upper, setUpper],
                  ["0–9", numbers, setNumbers],
                  ["Symbols", symbols, setSymbols],
                ].map(([label, checked, setter]) => (
                  <label key={label as string} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <input type="checkbox" checked={checked as boolean} onChange={(e) => (setter as (v: boolean) => void)(e.target.checked)} />
                    {label as string}
                  </label>
                ))}
              </div>
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.8rem" }}>
                <input type="checkbox" checked={excludeAmbiguous} onChange={(e) => setExcludeAmbiguous(e.target.checked)} />
                Exclude ambiguous (i, l, 1, o, 0)
              </label>
            </div>
          ) : (
            <div className="card-subtle" style={{ display: "grid", gap: 8 }}>
              <label style={{ fontSize: "0.84rem", fontWeight: 600 }}>
                Words: <span className="num">{words} words (7,776-word EFF list)</span>
                <input type="range" min={4} max={10} value={words} aria-valuetext={`${words} words`} onChange={(e) => setWords(+e.target.value)} />
              </label>
              <select aria-label="Word separator" className="select-input" value={separator} onChange={(e) => setSeparator(e.target.value)}>
                <option value="-">Hyphen (-)</option>
                <option value=".">Period (.)</option>
                <option value="_">Underscore (_)</option>
                <option value=" ">Space ( )</option>
              </select>
            </div>
          )}

          {mode === "random" && !hasAtLeastOnePool && (
            <p role="alert" className="note" style={{ color: "var(--amber)" }}>Select at least one character set to generate.</p>
          )}
          {error && <p role="alert" className="note" style={{ color: "var(--red)" }}>{error}</p>}

          <button type="button" className="primary" onClick={make} disabled={mode === "random" && !hasAtLeastOnePool}>
            Generate new {mode}
          </button>

          <code className="gen" aria-label="Generated password" style={{ overflowWrap: "anywhere", userSelect: "all" }}>{generated.password}</code>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            <button type="button" className="ghost" onClick={copy}>
              {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
              {copied ? "Copied" : copyError ? "Copy failed – select text" : "Copy"}
            </button>
            <span className="sr" role="status" aria-live="polite">
              {copied ? "Password copied to clipboard" : copyError ? "Copy failed" : ""}
            </span>
            <button type="button" className="ghost" onClick={() => onUseInAnalyzer(generated.password)}>
              Test in Analyzer <ArrowRightIcon />
            </button>
            {scoreDelta !== null && scoreDelta > 0 && (
              <span className="tag" data-tone="green">+{scoreDelta} pts</span>
            )}
          </div>

          <dl className="facts">
            <div><dt>Before (Original)</dt><dd>{beforeReport ? `${beforeReport.score}/100` : "—"}</dd></div>
            <div><dt>After (Generated)</dt><dd style={{ color: "var(--green)" }}>{afterReport.score}/100 ({generated.theoreticalSelectionBits.toFixed(0)}b)</dd></div>
          </dl>
          <p className="note" style={{ fontSize: "0.75rem" }}>
            {generated.mode === "random"
              ? `Uniform draw from ${generated.alphabetSize} characters via Web Crypto.`
              : `Uniform draw from ${generated.wordlistSize?.toLocaleString("en-US")} EFF diceware words.`}
          </p>
        </div>

        <div className="story-footer">
          <span className="note">Step 6 of 6 · Academic defense reference</span>
          {onNavigate && (
            <button type="button" className="primary" onClick={() => onNavigate("algorithms")}>
              Algorithms <ArrowRightIcon />
            </button>
          )}
        </div>
      </div>

      <div className="cockpit-stage" role="img" aria-label="3D Kinetic Security Shield">
        <div className="stage-canvas">
          <Safe3D fallback={<Shield2DFallback score={afterReport.score} />}>
            <Generator3D score={afterReport.score} />
          </Safe3D>
        </div>
        <div className="stage-hud-top">
          <div className="hud-chip"><strong>Security Forge · Multi-Ring Shield</strong></div>
          <MeterHud
            label="Generated Strength"
            valueText={`${afterReport.score} / 100`}
            percent={afterReport.score}
            tone={afterReport.score >= 70 ? "green" : "amber"}
            statusText={`${generated.theoreticalSelectionBits.toFixed(1)} selection bits`}
          />
        </div>
        <div className="stage-hud-bottom">
          <div className="hud-chip">Store generated passwords in a trusted password manager</div>
          <div className="hud-chip">Drag to rotate</div>
        </div>
      </div>
    </section>
  );
}
