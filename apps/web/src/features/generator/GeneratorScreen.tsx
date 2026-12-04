import { useState } from "react";
import { analyze, generatePassword } from "@psa/core";

export function GeneratorScreen() {
  const [mode, setMode] = useState<"random" | "passphrase">("random");
  const [len, setLen] = useState(20);
  const [words, setWords] = useState(6);
  const [out, setOut] = useState("");
  const [copied, setCopied] = useState(false);
  const make = () => {
    setCopied(false);
    setOut(generatePassword(mode === "random" ? { mode, length: len, lowercase: true, uppercase: true, numbers: true, symbols: true } : { mode, wordCount: words, separator: "-" }).password);
  };
  const r = out ? analyze(out) : null;
  return (
    <section aria-labelledby="h-gen">
      <h1 id="h-gen">Generate a stronger password</h1>
      <p className="lead">Uses the browser's secure random generator. Store the result in a trusted password manager.</p>
      <div className="inputrow">
        <button type="button" className={mode === "random" ? "pill on" : "pill"} onClick={() => setMode("random")}>Random</button>
        <button type="button" className={mode === "passphrase" ? "pill on" : "pill"} onClick={() => setMode("passphrase")}>Passphrase</button>
      </div>
      {mode === "random"
        ? <label>Length {len}<input type="range" min={8} max={64} value={len} onChange={(e) => setLen(+e.target.value)} /></label>
        : <label>Words {words}<input type="range" min={4} max={10} value={words} onChange={(e) => setWords(+e.target.value)} /></label>}
      <button type="button" className="primary" onClick={make}>Generate</button>
      {out && (
        <div className="result" data-tone={r && r.score >= 70 ? "green" : "amber"}>
          <code className="gen">{out}</code>
          <button type="button" className="ghost" onClick={async () => { await navigator.clipboard.writeText(out); setCopied(true); }}>{copied ? "Copied" : "Copy"}</button>
          {r && <p>Score {r.score}/100, {r.label}, {r.entropy.bits.toFixed(0)} bits theoretical.</p>}
        </div>)}
    </section>
  );
}
