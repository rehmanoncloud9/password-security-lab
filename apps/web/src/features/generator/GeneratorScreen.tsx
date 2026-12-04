import { lazy, useMemo, useState } from "react";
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

  const hasAtLeastOnePool = lower || upper || numbers || symbols;

  const switchMode = (nextMode: "random" | "passphrase") => {
    setMode(nextMode);
    setCopied(false);
    if (nextMode === "passphrase") {
      setGenerated(generatePassword({ mode: "passphrase", wordCount: words, separator }));
    } else if (hasAtLeastOnePool) {
      setGenerated(
        generatePassword({
          mode: "random",
          length: len,
          lowercase: lower,
          uppercase: upper,
          numbers,
          symbols,
          excludeAmbiguous,
        }),
      );
    }
  };

  const make = () => {
    setCopied(false);
    if (mode === "random" && !hasAtLeastOnePool) return;
    setGenerated(
      generatePassword(
        mode === "random"
          ? { mode, length: len, lowercase: lower, uppercase: upper, numbers, symbols, excludeAmbiguous }
          : { mode, wordCount: words, separator },
      ),
    );
  };

  const beforeReport = useMemo(() => (originalPassword ? analyze(originalPassword) : null), [originalPassword]);
  const afterReport = useMemo(() => analyze(generated.password), [generated.password]);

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
            <button type="button" className={mode === "random" ? "on" : undefined} onClick={() => switchMode("random")}>
              Random
            </button>
            <button type="button" className={mode === "passphrase" ? "on" : undefined} onClick={() => switchMode("passphrase")}>
              EFF Passphrase
            </button>
          </div>

          {mode === "random" ? (
            <div className="card-subtle" style={{ display: "grid", gap: 8 }}>
              <label style={{ fontSize: "0.84rem", fontWeight: 600 }}>
                Length: <span className="num">{len} chars</span>
                <input type="range" min={8} max={64} value={len} onChange={(e) => setLen(+e.target.value)} />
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
                <input type="range" min={4} max={10} value={words} onChange={(e) => setWords(+e.target.value)} />
              </label>
              <select aria-label="Word separator" className="select-input" value={separator} onChange={(e) => setSeparator(e.target.value)}>
                <option value="-">Hyphen (-)</option>
                <option value=".">Period (.)</option>
                <option value="_">Underscore (_)</option>
                <option value=" ">Space ( )</option>
              </select>
            </div>
          )}

          <button type="button" className="primary" onClick={make} disabled={mode === "random" && !hasAtLeastOnePool}>
            Generate new {mode}
          </button>

          <code className="gen" aria-label="Generated password">{generated.password}</code>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <button
              type="button"
              className="ghost"
              onClick={async () => {
                await navigator.clipboard?.writeText(generated.password);
                setCopied(true);
              }}
            >
              {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
              {copied ? "Copied" : "Copy"}
            </button>
            <button type="button" className="ghost" onClick={() => onUseInAnalyzer(generated.password)}>
              Test in Analyzer <ArrowRightIcon />
            </button>
          </div>

          <dl className="facts">
            <div><dt>Before (Original)</dt><dd>{beforeReport ? `${beforeReport.score}/100` : "—"}</dd></div>
            <div><dt>After (Generated)</dt><dd style={{ color: "var(--green)" }}>{afterReport.score}/100 ({generated.theoreticalSelectionBits.toFixed(0)}b)</dd></div>
          </dl>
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
