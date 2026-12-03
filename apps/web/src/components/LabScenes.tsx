import { Cpu, Crosshair, Layers, ShieldAlert, ShieldCheck } from "lucide-react";
import type { AttackExperiment, AttackJob, LabAlgorithm } from "../app/types.js";

/* -------------------------------------------------------------------------- */
/* 1. Cryptographic Process Model (HashingPage)                               */
/* -------------------------------------------------------------------------- */

interface CryptoProcessModelProps {
  readonly algorithm: LabAlgorithm;
  readonly iterations: number;
  readonly workFactor: number;
  readonly memoryKiB: number;
  readonly timeCost: number;
  readonly parallelism: number;
}

export function CryptoProcessModel({
  algorithm,
  iterations,
  workFactor,
  memoryKiB,
  timeCost,
  parallelism,
}: CryptoProcessModelProps) {
  const memoryMiB = (memoryKiB / 1024).toFixed(1);
  // Illustrative memory grid cells scaled cleanly from actual memoryKiB (max 32 cells)
  const memoryCells =
    algorithm === "argon2id"
      ? Math.min(32, Math.max(4, Math.round(memoryKiB / 2048)))
      : 0;

  const iterationBars =
    algorithm === "pbkdf2_sha256"
      ? Math.min(16, Math.max(2, Math.round(iterations / 50_000)))
      : algorithm === "bcrypt"
        ? Math.min(16, Math.max(4, workFactor))
        : algorithm === "argon2id"
          ? Math.min(12, Math.max(2, timeCost * 2))
          : 1;

  return (
    <section
      className={`crypto-model algo-${algorithm}`}
      aria-label="Illustrative cryptographic process model"
    >
      <div className="crypto-model-head">
        <div className="crypto-model-title">
          <Cpu size={15} aria-hidden="true" />
          <span>
            {algorithm === "sha256"
              ? "SHA-256 · Unkeyed Fast Digest"
              : algorithm === "pbkdf2_sha256"
                ? "PBKDF2-HMAC-SHA256 · CPU-Bound Iteration"
                : algorithm === "bcrypt"
                  ? "bcrypt · Blowfish Cost Expansion"
                  : "Argon2id · Memory-Hard Lattice"}
          </span>
        </div>
        <span className="crypto-model-tag">Illustrative model · Actual timing measured below</span>
      </div>

      <div className="crypto-pipeline">
        <div className="pipeline-stage">
          <span className="stage-label">INPUT + SALT</span>
          <div className="stage-box">
            {algorithm === "sha256" ? "Optional / Unkeyed" : "128-bit CSPRNG Salt"}
          </div>
        </div>

        <span className="pipeline-arrow" aria-hidden="true">→</span>

        <div className="pipeline-stage stage-work">
          <span className="stage-label">
            {algorithm === "sha256"
              ? "SINGLE COMPRESSION"
              : algorithm === "pbkdf2_sha256"
                ? `${iterations.toLocaleString()} HMAC ROUNDS`
                : algorithm === "bcrypt"
                  ? `2^${workFactor} (${(2 ** workFactor).toLocaleString()}) ROUNDS`
                  : `${memoryMiB} MiB × ${timeCost} PASS(ES) · ${parallelism} LANE(S)`}
          </span>

          {algorithm === "argon2id" ? (
            <div className="argon-memory-grid" role="img" aria-label={`Memory matrix: ${memoryMiB} MiB across ${parallelism} lane(s)`}>
              {Array.from({ length: memoryCells }, (_, idx) => (
                <span
                  key={idx}
                  className={`argon-cell lane-${idx % Math.max(1, parallelism)}`}
                />
              ))}
            </div>
          ) : (
            <div className="iteration-pulse-bar" role="img" aria-label={`Work units: ${iterationBars}`}>
              {Array.from({ length: iterationBars }, (_, idx) => (
                <span key={idx} className="iteration-unit" />
              ))}
            </div>
          )}
        </div>

        <span className="pipeline-arrow" aria-hidden="true">→</span>

        <div className="pipeline-stage">
          <span className="stage-label">VERIFIER</span>
          <div className="stage-box">
            {algorithm === "sha256" ? "Fast 256-bit digest" : "PHC-encoded KDF string"}
          </div>
        </div>
      </div>

      <p className="crypto-model-foot">
        {algorithm === "sha256"
          ? "SHA-256 executes in a single fast pass and offers negligible brute-force resistance for passwords."
          : algorithm === "pbkdf2_sha256"
            ? "PBKDF2 scales CPU work linearly with iteration count, but uses minimal RAM."
            : algorithm === "bcrypt"
              ? "bcrypt doubles internal Blowfish key-schedule work for each +1 increment of work factor."
              : "Argon2id fills a large RAM matrix across parallel lanes, binding GPU/ASIC attackers to memory bandwidth."}
      </p>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Synthetic Security Arena (AttackPage)                                   */
/* -------------------------------------------------------------------------- */

interface AttackArenaVisualProps {
  readonly experiment: AttackExperiment;
  readonly algorithm: LabAlgorithm;
  readonly targetLabel: string;
  readonly searchSpace: number;
  readonly job: AttackJob | null;
  readonly onSelectScenario: (scenario: {
    experiment: AttackExperiment;
    algorithm: LabAlgorithm;
  }) => void;
}

const SCENARIOS: readonly {
  id: string;
  title: string;
  note: string;
  experiment: AttackExperiment;
  algorithm: LabAlgorithm;
}[] = [
  {
    id: "dict-fast",
    title: "Scenario 1: Dictionary vs Fast Hash",
    note: "Observe how an early wordlist entry is checked against SHA-256.",
    experiment: "dictionary",
    algorithm: "sha256",
  },
  {
    id: "brute-bounded",
    title: "Scenario 2: Bounded Brute Force",
    note: "Traverse a tiny 2-symbol alphabet to see exponential search-space growth.",
    experiment: "bruteforce",
    algorithm: "sha256",
  },
  {
    id: "kdf-resistance",
    title: "Scenario 3: Slow KDF Friction",
    note: "Compare candidate throughput when the verifier uses Argon2id instead of SHA-256.",
    experiment: "word_combination",
    algorithm: "argon2id",
  },
];

export function AttackArenaVisual({
  experiment,
  algorithm,
  targetLabel,
  searchSpace,
  job,
  onSelectScenario,
}: AttackArenaVisualProps) {
  const isRunning = Boolean(job && ["queued", "running"].includes(job.state));
  const isRecovered = job?.state === "recovered";
  const isResisted = Boolean(
    job && ["not_found_within_budget", "time_limit", "attempt_limit", "cancelled"].includes(job.state),
  );

  const progressRatio = job
    ? Math.min(100, Math.max(4, (job.attempts / Math.max(1, job.searchSpace ?? searchSpace)) * 100))
    : 0;

  return (
    <section className="attack-arena" aria-label="Synthetic Security Arena">
      <div className="arena-stage">
        <div className="arena-target-card">
          <div className="arena-badge-row">
            <span className="arena-pill">
              <Crosshair size={13} aria-hidden="true" />
              SYNTHETIC TARGET
            </span>
            <span className={`arena-state-tag state-${job?.state ?? "standby"}`}>
              {isRunning
                ? "Active Probe"
                : isRecovered
                  ? "Target Recovered"
                  : isResisted
                    ? "Held Within Budget"
                    : "Arena Standby"}
            </span>
          </div>
          <h3>{targetLabel}</h3>
          <p className="arena-meta">
            Strategy: <strong>{experiment.replaceAll("_", " ")}</strong> · Verifier:{" "}
            <strong>{algorithm}</strong> · Space: <strong className="tabular">{searchSpace.toLocaleString()}</strong>
          </p>

          <div className="arena-progress-track" aria-label="Bounded candidate traversal">
            <div
              className={`arena-progress-fill ${isRunning ? "is-running" : ""} ${isRecovered ? "is-recovered" : ""}`}
              style={{ width: `${progressRatio}%` }}
            />
          </div>

          <div className="arena-telemetry-strip">
            <span>
              Attempts:{" "}
              <strong className="tabular">{job ? job.attempts.toLocaleString() : "0"}</strong>
            </span>
            <span>
              Throughput:{" "}
              <strong className="tabular">
                {job ? `${job.candidateThroughputPerSecond.toLocaleString()} /s` : "—"}
              </strong>
            </span>
            <span>
              Posture:{" "}
              <strong>
                {isRecovered ? (
                  <span className="inline-status-bad"><ShieldAlert size={13} /> Guessed</span>
                ) : (
                  <span className="inline-status-good"><ShieldCheck size={13} /> Bounded</span>
                )}
              </strong>
            </span>
          </div>
        </div>

        <div className="arena-scenarios">
          <div className="scenarios-title">
            <Layers size={14} aria-hidden="true" />
            <span>Guided Synthetic Scenarios</span>
          </div>
          <div className="scenario-list">
            {SCENARIOS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                className={`scenario-chip ${
                  experiment === sc.experiment && algorithm === sc.algorithm ? "is-active" : ""
                }`}
                onClick={() =>
                  onSelectScenario({ experiment: sc.experiment, algorithm: sc.algorithm })
                }
              >
                <strong>{sc.title}</strong>
                <small>{sc.note}</small>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
