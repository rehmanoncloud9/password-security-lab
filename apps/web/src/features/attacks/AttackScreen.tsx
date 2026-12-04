import { lazy, useEffect, useMemo, useRef, useState } from "react";
import {
  ATTACK_CHARSETS,
  DEMO_ATTACK_TARGETS,
  MAX_BRUTE_FORCE_ATTEMPTS,
  charsetSize,
  computeSearchSpace,
  estimateCrackingTime,
  runBruteForceAttack,
  runDictionaryAttack,
  runPatternAttack,
  type AttackCharset,
  type AttackMode,
  type AttackResult,
} from "@psa/core";
import { Safe3D } from "../../components/ui/Safe3D";
import { MeterHud } from "../../components/ui/MeterHud";
import { Vault2DFallback } from "../../components/ui/VisualFallbacks";
import { ArrowRightIcon, CheckIcon, CriticalIcon, LockIcon } from "../../components/ui/Icons";
import type { VaultState } from "../../components/3d/VaultAttackScene";

const VaultAttack = lazy(() => import("../../components/3d/VaultAttackScene"));

function executeBoundedSync(mode: AttackMode, target: string, charset: AttackCharset, maxAttempts: number): AttackResult {
  if (mode === "dictionary") return runDictionaryAttack(target, { maxAttempts });
  if (mode === "pattern") return runPatternAttack(target);
  return runBruteForceAttack(target, { charset, maxAttempts });
}

function runInWorker(
  mode: AttackMode,
  target: string,
  charset: AttackCharset,
  maxAttempts: number,
  onProgress: (attempts: number) => void,
  workerRef: React.MutableRefObject<Worker | null>,
): Promise<AttackResult | null> {
  if (typeof Worker === "undefined") {
    return Promise.resolve(executeBoundedSync(mode, target, charset, maxAttempts));
  }
  return new Promise((resolve, reject) => {
    try {
      workerRef.current?.terminate();
      const w = new Worker(new URL("../../workers/attackWorker.ts", import.meta.url), { type: "module" });
      workerRef.current = w;
      const id = Date.now();
      w.onmessage = (e: MessageEvent<{ type: string; attempts?: number; result?: AttackResult; message?: string }>) => {
        if (e.data.type === "progress" && typeof e.data.attempts === "number") {
          onProgress(e.data.attempts);
        } else if (e.data.type === "done" && e.data.result) {
          w.terminate();
          if (workerRef.current === w) workerRef.current = null;
          resolve(e.data.result);
        } else if (e.data.type === "error") {
          w.terminate();
          if (workerRef.current === w) workerRef.current = null;
          reject(new Error(e.data.message || "Worker simulation failed."));
        }
      };
      w.onerror = () => {
        w.terminate();
        if (workerRef.current === w) workerRef.current = null;
        resolve(executeBoundedSync(mode, target, charset, maxAttempts));
      };
      w.postMessage({ id, mode, target, charset, maxAttempts });
    } catch {
      resolve(executeBoundedSync(mode, target, charset, maxAttempts));
    }
  });
}

export function AttackScreen({
  password,
  onNavigate,
}: {
  password: string;
  onNavigate?: (screenId: string) => void;
}) {
  const [mode, setMode] = useState<AttackMode>("dictionary");
  const [charset, setCharset] = useState<AttackCharset>("lower-digits");
  const [maxAttempts, setMaxAttempts] = useState(60_000);
  const [targetChoice, setTargetChoice] = useState<string>(password ? "current" : DEMO_ATTACK_TARGETS[0]!.id);
  const [compareMode, setCompareMode] = useState(false);
  const [compareTargetId, setCompareTargetId] = useState<string>(DEMO_ATTACK_TARGETS[4]!.id);

  const [running, setRunning] = useState(false);
  const [liveAttempts, setLiveAttempts] = useState(0);
  const [resultA, setResultA] = useState<AttackResult | null>(null);
  const [resultB, setResultB] = useState<AttackResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const runIdRef = useRef(0);

  useEffect(() => {
    return () => {
      runIdRef.current += 1;
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, []);

  const resolvedChoice = targetChoice === "current" && !password ? DEMO_ATTACK_TARGETS[0]!.id : targetChoice;
  const targetA =
    resolvedChoice === "current"
      ? password
      : DEMO_ATTACK_TARGETS.find((t) => t.id === resolvedChoice)?.value ?? "123456";
  const targetB =
    compareTargetId === "current" && password
      ? password
      : DEMO_ATTACK_TARGETS.find((t) => t.id === compareTargetId)?.value ?? "kT9#vQ2$mZx7!pLw";

  const targetLen = Array.from(targetA).length;
  const selectedN = ATTACK_CHARSETS[charset].chars.length;
  const inferredN = Math.max(charsetSize(targetA), 1);

  const spacePreview = useMemo(
    () => computeSearchSpace(selectedN, targetLen),
    [selectedN, targetLen],
  );

  const mathEstimate = useMemo(() => {
    const n = mode === "brute-force" ? selectedN : inferredN;
    return {
      n,
      offlineGpu: estimateCrackingTime(n, targetLen, 1e10),
      onlineLimited: estimateCrackingTime(n, targetLen, 10),
    };
  }, [mode, selectedN, inferredN, targetLen]);

  const vaultState: VaultState = running ? "probing" : !resultA ? "idle" : resultA.matched ? "breached" : "resisted";

  const handleStop = () => {
    runIdRef.current += 1;
    workerRef.current?.terminate();
    workerRef.current = null;
    setRunning(false);
  };

  const handleLaunch = async () => {
    const runId = ++runIdRef.current;
    setError(null);
    setRunning(true);
    setLiveAttempts(0);
    setResultB(null);
    try {
      const resA = await runInWorker(
        mode,
        targetA,
        charset,
        mode === "dictionary" ? 5000 : maxAttempts,
        (attempts) => {
          if (runId === runIdRef.current) setLiveAttempts(attempts);
        },
        workerRef,
      );
      if (runId !== runIdRef.current || !resA) return;
      setResultA(resA);
      if (compareMode) {
        const resB = await runInWorker(
          mode,
          targetB,
          charset,
          mode === "dictionary" ? 5000 : maxAttempts,
          () => {},
          workerRef,
        );
        if (runId !== runIdRef.current) return;
        setResultB(resB);
      }
    } catch (err) {
      if (runId === runIdRef.current) {
        setError(err instanceof Error ? err.message : "Simulation failed.");
      }
    } finally {
      if (runId === runIdRef.current) setRunning(false);
    }
  };

  return (
    <section aria-labelledby="h-attacks" className="cockpit">
      <div className="cockpit-panel">
        <div className="cockpit-body">
          <div>
            <span className="eyebrow">03 · Simulate Attack</span>
            <h1 id="h-attacks">Test against the vault</h1>
            <p className="lead">Bounded local Web Worker simulations against toy or in-memory targets.</p>
          </div>

          <div className="segmented" role="group" aria-label="Attack mode">
            {(
              [
                ["dictionary", "Dictionary"],
                ["brute-force", "Brute-force"],
                ["pattern", "Pattern"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={mode === id}
                className={mode === id ? "on" : undefined}
                onClick={() => {
                  if (running) handleStop();
                  setMode(id);
                  setResultA(null);
                  setResultB(null);
                  setError(null);
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="attack-target" className="eyebrow">Target credential</label>
            <select
              id="attack-target"
              className="select-input"
              value={resolvedChoice}
              onChange={(e) => {
                if (running) handleStop();
                setTargetChoice(e.target.value);
                setResultA(null);
                setResultB(null);
                setError(null);
              }}
            >
              {password && <option value="current">Current in-memory password ({Array.from(password).length} chars)</option>}
              {DEMO_ATTACK_TARGETS.map((t) => (
                <option key={t.id} value={t.id}>{t.label}: {t.value}</option>
              ))}
            </select>
          </div>

          {mode === "brute-force" && (
            <div className="card-subtle" style={{ display: "grid", gap: 8 }}>
              <label htmlFor="bf-charset" className="eyebrow" style={{ marginBottom: 0 }}>Charset N &amp; Bounded Cap</label>
              <select
                id="bf-charset"
                className="select-input"
                value={charset}
                onChange={(e) => setCharset(e.target.value as AttackCharset)}
              >
                {Object.entries(ATTACK_CHARSETS).map(([k, info]) => (
                  <option key={k} value={k}>{info.label} (N={info.chars.length})</option>
                ))}
              </select>
              <label style={{ fontSize: "0.8rem" }}>
                Max attempts: <strong className="num">{maxAttempts.toLocaleString("en-US")}</strong>
                <input type="range" min={10_000} max={MAX_BRUTE_FORCE_ATTEMPTS} step={10_000} value={maxAttempts} onChange={(e) => setMaxAttempts(+e.target.value)} />
              </label>
              <span className="note num">N^L = {spacePreview.scientific} ≈ {spacePreview.exact}</span>
            </div>
          )}

          <div className="card-subtle" style={{ display: "grid", gap: 4 }}>
            <span className="eyebrow" style={{ marginBottom: 0 }}>Theoretical Exhaustive Time (N={mathEstimate.n}, L={targetLen})</span>
            <dl className="facts">
              <div><dt>Offline GPU (10^10/s)</dt><dd style={{ fontSize: "0.86rem" }}>{mathEstimate.offlineGpu}</dd></div>
              <div><dt>Online Rate-Limited (10/s)</dt><dd style={{ fontSize: "0.86rem" }}>{mathEstimate.onlineLimited}</dd></div>
            </dl>
            <span className="note" style={{ fontSize: "0.74rem" }}>Mathematical N^L estimate only; patterns &amp; dictionaries bypass brute force.</span>
          </div>

          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.82rem", cursor: "pointer" }}>
            <input type="checkbox" checked={compareMode} onChange={(e) => setCompareMode(e.target.checked)} />
            Compare two targets side-by-side
          </label>

          {compareMode && (
            <select
              aria-label="Comparison target B"
              className="select-input"
              value={compareTargetId}
              onChange={(e) => setCompareTargetId(e.target.value)}
            >
              {password && <option value="current">Current in-memory password</option>}
              {DEMO_ATTACK_TARGETS.map((t) => (
                <option key={t.id} value={t.id}>Target B: {t.value}</option>
              ))}
            </select>
          )}

          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className="primary" style={{ flex: 1 }} onClick={handleLaunch} disabled={running}>
              <LockIcon size={15} />
              {running ? `Testing (${liveAttempts.toLocaleString("en-US")})...` : "Run bounded simulation"}
            </button>
            {running && (
              <button type="button" className="ghost" onClick={handleStop}>
                Stop
              </button>
            )}
          </div>

          {error && (
            <p role="alert" className="note" style={{ color: "var(--red)" }}>{error}</p>
          )}

          {resultA && (
            <div className="card-subtle" style={{ display: "grid", gap: 8 }} aria-live="polite">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong>{resultA.matched ? "Target Matched" : "Target Resisted"}</strong>
                <span className="tag" data-tone={resultA.matched ? "red" : "green"}>
                  {resultA.matched ? <CriticalIcon size={12} /> : <CheckIcon size={12} />}
                  {resultA.difficultyLabel}
                </span>
              </div>
              <dl className="facts">
                <div><dt>Attempts</dt><dd>{resultA.attempts.toLocaleString("en-US")}</dd></div>
                <div><dt>Search Space</dt><dd>{resultA.searchSpaceExact}</dd></div>
              </dl>
              <p className="note">{resultA.explanation}</p>
              {resultB && (
                <div className="note num" style={{ color: "var(--text)" }}>
                  <strong>Target B:</strong> {resultB.matched ? "Matched" : "Resisted"} in {resultB.attempts.toLocaleString("en-US")} attempts.
                </div>
              )}
            </div>
          )}
        </div>

        <div className="story-footer">
          <span className="note">Step 3 of 6 · How servers store it next</span>
          {onNavigate && (
            <button type="button" className="primary" onClick={() => onNavigate("storage")}>
              Storage Lab <ArrowRightIcon />
            </button>
          )}
        </div>
      </div>

      <div className="cockpit-stage" role="img" aria-label={`3D Vault showing ${vaultState} state`}>
        <div className="stage-canvas">
          <Safe3D fallback={<Vault2DFallback state={vaultState} />}>
            <VaultAttack
              state={vaultState}
              mode={mode}
              attempts={running ? liveAttempts : resultA?.attempts ?? 0}
              maxAttempts={mode === "dictionary" ? 5000 : maxAttempts}
            />
          </Safe3D>
        </div>

        <div className="stage-hud-top">
          <div className="hud-chip">
            <strong>Siege Arena · {mode.toUpperCase()}</strong>
          </div>
          <MeterHud
            label="Vault Defense"
            valueText={
              running
                ? `${liveAttempts.toLocaleString("en-US")} guesses`
                : resultA
                  ? `${resultA.attempts.toLocaleString("en-US")} attempts`
                  : "Locked"
            }
            percent={
              vaultState === "breached"
                ? 5
                : vaultState === "resisted"
                  ? 100
                  : vaultState === "probing"
                    ? 50
                    : 85
            }
            tone={
              vaultState === "breached"
                ? "red"
                : vaultState === "probing"
                  ? "amber"
                  : vaultState === "resisted"
                    ? "green"
                    : "idle"
            }
            statusText={
              vaultState === "breached"
                ? "Breached: Attacker Inside"
                : vaultState === "resisted"
                  ? "Resisted: Attacker Repelled"
                  : vaultState === "probing"
                    ? "Probing Vault Door"
                    : "Ready"
            }
          />
        </div>

        <div className="stage-hud-bottom">
          <div className="hud-chip">
            {resultA ? resultA.sampledGuesses.slice(-4).join(" -> ") : "Bounded local demo (never a GPU benchmark)"}
          </div>
          <div className="hud-chip">Drag to rotate</div>
        </div>
      </div>
    </section>
  );
}
