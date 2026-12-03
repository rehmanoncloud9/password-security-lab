import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  analyzePassword,
  analyzeReuse,
  checkLocalBlocklist,
  DEFAULT_PASSPHRASE_WORD_COUNT,
  DEFAULT_RANDOM_LENGTH,
  evaluatePolicy,
  generatePassword,
  PASSPHRASE_WORD_COUNT,
  type AnalysisResult,
  type BlocklistResult,
  type PolicyId,
  type PolicyResult,
  type ReuseResult,
} from "@psa/core";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  Database,
  Dices,
  Download,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Layers,
  Lock,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Trash2,
  Zap,
} from "lucide-react";
import { PageHeading } from "../components/PageHeading.js";
import { SecurityGuardianScene } from "../components/SecurityGuardianScene.js";
import {
  FoundryChamber,
  PolicyBlueprint,
  ReuseObservatoryGraph,
} from "../components/PersonalToolScenes.js";
import {
  analysisReportToCsv,
  buildSanitizedAnalysisReport,
  downloadTextFile,
} from "../app/export.js";
import type { LabEvent, PageId, SafeResultInput } from "../app/types.js";

function formatCompactGuesses(guesses: number): string {
  if (!Number.isFinite(guesses)) return "∞";
  if (guesses < 1e9) return guesses.toLocaleString();
  const exp = Math.floor(Math.log10(guesses));
  const mantissa = (guesses / 10 ** exp).toFixed(1);
  return `${mantissa} × 10^${exp}`;
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  placeholder = "Enter a password...",
  maxLength = 512,
  type = "password",
  hidePrivacyNote = false,
}: {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly placeholder?: string;
  readonly maxLength?: number;
  readonly type?: "password" | "text";
  readonly hidePrivacyNote?: boolean;
}) {
  const [visible, setVisible] = useState(type === "text");
  return (
    <label className="field-label" htmlFor={id}>
      {label}
      <span className="password-field">
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.currentTarget.value)}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          maxLength={maxLength}
          aria-describedby={hidePrivacyNote ? undefined : `${id}-privacy`}
        />
        <button
          className="field-icon-button"
          type="button"
          aria-label={visible ? "Mask value" : "Show value"}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </span>
      {!hidePrivacyNote && (
        <small id={`${id}-privacy`} className="field-hint">
          Personal password tool: executes locally in browser memory. Never sent to the lab API or network.
        </small>
      )}
    </label>
  );
}

function AnalysisEmptyState() {
  return (
    <div className="analysis-empty-container">
      <div className="empty-graphic-card">
        <div className="empty-icon-pill" aria-hidden="true">
          <Shield size={22} />
        </div>
        <h3>Ready for on-device analysis</h3>
        <p>
          Type or paste any password above to inspect strength, estimated entropy in bits, pattern weaknesses,
          local blocklist matches, and NIST policy compliance.
        </p>

        <div className="analysis-process-steps" aria-label="Analysis evaluation stages">
          <div className="process-step">
            <span className="step-icon-circle"><Search size={14} /></span>
            <strong>Analyze</strong>
            <small>Strength &amp; entropy</small>
          </div>
          <span className="step-arrow" aria-hidden="true">→</span>
          <div className="process-step">
            <span className="step-icon-circle"><ShieldCheck size={14} /></span>
            <strong>Check</strong>
            <small>Blocklist &amp; policy</small>
          </div>
          <span className="step-arrow" aria-hidden="true">→</span>
          <div className="process-step">
            <span className="step-icon-circle"><Layers size={14} /></span>
            <strong>Detect</strong>
            <small>Patterns &amp; structure</small>
          </div>
          <span className="step-arrow" aria-hidden="true">→</span>
          <div className="process-step">
            <span className="step-icon-circle"><Dices size={14} /></span>
            <strong>Recommend</strong>
            <small>Actionable fixes</small>
          </div>
        </div>
      </div>
    </div>
  );
}

function StrengthPanel({
  result,
  blocklist,
  error,
  onExportJson,
  onExportCsv,
}: {
  readonly result: AnalysisResult | null;
  readonly blocklist: BlocklistResult | null;
  readonly error: string;
  readonly onExportJson?: () => void;
  readonly onExportCsv?: () => void;
}) {
  if (error) {
    return (
      <div className="inline-alert error-alert" role="alert">
        <AlertTriangle size={16} />
        {error}
      </div>
    );
  }
  if (!result) {
    return <AnalysisEmptyState />;
  }

  const strength = ["Very weak", "Weak", "Moderate", "Strong", "Very strong"][result.score] ?? "Unknown";
  const entropyBits = result.estimatedGuesses > 0 ? Math.log2(result.estimatedGuesses) : 0;
  const meterPercent = ((result.score + 1) / 5) * 100;
  const meterColor =
    result.score <= 1 ? "var(--red)" : result.score === 2 ? "var(--amber)" : "var(--green)";
  const ringRadius = 32;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringProgress = Math.min(1, entropyBits / 100);
  const ringOffset = ringCircumference * (1 - ringProgress);

  function formatDurationRatio(seconds: number): string {
    if (seconds < 1) return "< 1 sec";
    if (seconds < 60) return `${Math.round(seconds)} sec`;
    if (seconds < 3600) return `${Math.round(seconds / 60)} min`;
    if (seconds < 86400) return `${Math.round(seconds / 3600)} hr`;
    if (seconds < 31_536_000) return `${Math.round(seconds / 86400)} days`;
    const years = seconds / 31_536_000;
    if (years > 1e6) return "1M+ yrs";
    if (years > 1000) return `${Math.round(years / 1000)}k+ yrs`;
    return `${Math.round(years)} yrs`;
  }

  return (
    <section className="work-card strength-panel" aria-live="polite">
      <div className="result-heading">
        <div className="result-heading-left">
          <div className="entropy-ring-wrap" aria-hidden="true">
            <svg width="76" height="76" viewBox="0 0 76 76">
              <defs>
                <linearGradient id="entropy-water-ring" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#3E90FF" />
                  <stop offset="55%" stopColor="#22D3EE" />
                  <stop offset="100%" stopColor="#30D158" />
                </linearGradient>
              </defs>
              <circle
                cx="38"
                cy="38"
                r={ringRadius}
                fill="none"
                stroke="var(--border)"
                strokeWidth="6"
              />
              <circle
                cx="38"
                cy="38"
                r={ringRadius}
                fill="none"
                stroke="url(#entropy-water-ring)"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                transform="rotate(-90 38 38)"
                style={{ transition: "stroke-dashoffset 420ms cubic-bezier(0.16, 1, 0.3, 1)" }}
              />
            </svg>
            <span className="entropy-ring-value tabular">{entropyBits.toFixed(0)}b</span>
          </div>
          <div>
            <span className="eyebrow">PATTERN-AWARE ESTIMATE</span>
            <h2>
              {strength} <span className="subtle-text tabular">· {result.score}/4</span>
            </h2>
          </div>
        </div>
        <span className={`status-tag strength-tag-${result.score}`}>{result.band.replaceAll("_", " ")}</span>
      </div>

      <div
        className="strength-meter-track"
        role="img"
        aria-label={`Estimated strength score ${result.score} out of 4`}
      >
        <div
          className="strength-meter-fill"
          style={{ width: `${meterPercent}%`, backgroundColor: meterColor }}
        />
      </div>

      <div className="entropy-hero-grid">
        <div className="entropy-stat-tile">
          <span>Estimated entropy</span>
          <strong className="tabular">{entropyBits.toFixed(1)} bits</strong>
        </div>
        <div className="entropy-stat-tile">
          <span>Estimated guesses</span>
          <strong className="tabular">
            {result.estimatedGuesses.toLocaleString()}
            {result.isGuessesBounded ? "+" : ""}
          </strong>
        </div>
        <div className="entropy-stat-tile">
          <span>Length (code points)</span>
          <strong className="tabular">{result.characterProfile.codePoints}</strong>
        </div>
      </div>

      <div className="kdf-horizon-strip" aria-label="Illustrative model guess ratios across storage algorithms">
        <div className="kdf-horizon-item">
          <span>Fast Hash (SHA-256 @ 10B/s)</span>
          <strong className="tabular">{formatDurationRatio(result.estimatedGuesses / 1e10)}</strong>
        </div>
        <div className="kdf-horizon-item">
          <span>PBKDF2-SHA256 (@ 100k/s)</span>
          <strong className="tabular">{formatDurationRatio(result.estimatedGuesses / 1e5)}</strong>
        </div>
        <div className="kdf-horizon-item">
          <span>Argon2id Tuned (@ 1k/s)</span>
          <strong className="tabular">{formatDurationRatio(result.estimatedGuesses / 1e3)}</strong>
        </div>
      </div>

      <details className="technical-disclosure">
        <summary>What does estimated entropy mean? (Model estimate vs. real-world resistance)</summary>
        <p className="muted-copy">
          Estimated entropy (log₂ of estimated guesses) is a heuristic model output from{" "}
          <code>{result.estimator.name}</code> ({result.estimator.version}), not a cryptographic guarantee or exact
          crack-time prediction. Real-world attack resistance also depends on password hashing (KDF work/memory cost),
          rate limiting, and whether a password appears in external breach corpora.
        </p>
      </details>

      {/* Local Blocklist Alert */}
      {blocklist?.state === "found_in_local_list" && (
        <div className="inline-alert error-alert" role="alert">
          <ShieldAlert size={18} />
          <div>
            <strong>Local Common-Password Blocklist Match</strong>
            <p>{blocklist.message}</p>
          </div>
        </div>
      )}

      <div className="result-columns">
        <div>
          <h3>Detected weaknesses &amp; patterns</h3>
          {result.findings.length ? (
            <ul className="finding-list">
              {result.findings.map((finding) => (
                <li key={finding.id}>
                  <span className={`finding-mark ${finding.severity}`} />
                  <span>
                    <strong>{finding.pattern}</strong>
                    <small>{finding.explanation}</small>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted-copy">
              No familiar patterns were identified in the local dictionaries. This is not proof of safety.
            </p>
          )}
        </div>
        <div>
          <h3>Actionable recommendations</h3>
          {result.suggestions.length ? (
            <ul className="suggestion-list">
              {result.suggestions.map((suggestion) => (
                <li key={suggestion}>{suggestion}</li>
              ))}
            </ul>
          ) : (
            <p className="muted-copy">
              Strong structure detected. Keep this password unique to one account and store it in a password manager.
            </p>
          )}
        </div>
      </div>

      {(onExportJson || onExportCsv) && (
        <div className="card-actions-row">
          {onExportJson && (
            <button type="button" className="secondary-button" onClick={onExportJson}>
              <Download size={14} /> Export secret-free JSON
            </button>
          )}
          {onExportCsv && (
            <button type="button" className="secondary-button" onClick={onExportCsv}>
              <Download size={14} /> Export secret-free CSV
            </button>
          )}
        </div>
      )}

      <div className="result-foot">
        {result.estimator.name} {result.estimator.version} · {result.limitations[0]}
      </div>
    </section>
  );
}

export function AnalysisPage({
  password,
  onPasswordChange,
  visible,
  onToggleVisible,
  onClear,
  policyId = "modern_single_factor",
  onPolicyChange,
  onNavigate,
  onEvent,
  onSafeResult,
}: {
  readonly password: string;
  readonly onPasswordChange: (value: string) => void;
  readonly visible: boolean;
  readonly onToggleVisible: () => void;
  readonly onClear: () => void;
  readonly policyId?: PolicyId;
  readonly onPolicyChange?: (value: PolicyId) => void;
  readonly onNavigate?: (page: PageId) => void;
  readonly onEvent?: (level: LabEvent["level"], message: string) => void;
  readonly onSafeResult?: (result: SafeResultInput) => void;
}) {
  const [exportNotice, setExportNotice] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const typingTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (typingTimer.current !== null) window.clearTimeout(typingTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!password) {
      setIsTyping(false);
      return;
    }
    setIsTyping(true);
    if (typingTimer.current !== null) window.clearTimeout(typingTimer.current);
    typingTimer.current = window.setTimeout(() => setIsTyping(false), 520);
  }, [password]);

  const analysisState = useMemo(() => {
    if (!password) return { result: null, blocklist: null, policy: null, error: "" };
    try {
      const result = analyzePassword(password);
      const blocklist = checkLocalBlocklist(password);
      const policy = evaluatePolicy(password, policyId);
      return { result, blocklist, policy, error: "" };
    } catch (cause) {
      return {
        result: null,
        blocklist: null,
        policy: null,
        error: cause instanceof Error ? cause.message : "Analysis could not be completed.",
      };
    }
  }, [password, policyId]);

  function handleExport(format: "json" | "csv") {
    if (!analysisState.result || !analysisState.blocklist) return;
    const report = buildSanitizedAnalysisReport({
      analysis: analysisState.result,
      blocklistState: analysisState.blocklist.state,
      policy: analysisState.policy,
    });
    if (format === "json") {
      downloadTextFile("password-intelligence-report.json", JSON.stringify(report, null, 2), "application/json");
    } else {
      downloadTextFile("password-intelligence-report.csv", analysisReportToCsv(report), "text/csv;charset=utf-8");
    }
    setExportNotice(`Exported secret-free ${format.toUpperCase()} report (no password values included).`);
    onEvent?.("success", `Exported secret-free ${format.toUpperCase()} Password Intelligence report.`);
    onSafeResult?.({
      category: "policy",
      title: `Password Intelligence ${format.toUpperCase()} export`,
      outcome: `Score ${report.strength.score}/4 (${report.strength.estimatedEntropyBits} bits); policy ${report.policyEvaluation?.overall ?? "n/a"}`,
    });
  }

  const codePoints = Array.from(password).length;

  return (
    <div className="page-container">
      <PageHeading
        eyebrow="PERSONAL TOOLS · ON-DEVICE"
        title="Password Intelligence"
        description="Understand password strength, identify weaknesses, and make better security decisions."
        actions={
          onNavigate && (
            <>
              <button type="button" className="primary-button glow-primary-btn" onClick={() => onNavigate("generator")}>
                <Dices size={14} /> Generate password
              </button>
              <button type="button" className="secondary-button" onClick={() => onNavigate("policy")}>
                <Sliders size={14} /> Policy settings
              </button>
            </>
          )
        }
      />

      <div className="local-processing-bar" role="note">
        <span className="local-processing-badge">
          <Shield size={13} aria-hidden="true" />
          <span>LOCAL PROCESSING</span>
        </span>
        <span id="analysis-privacy" className="local-processing-copy">
          Analysis executes locally in this browser tab. Your password is never sent to a server.
        </span>
      </div>

      <SecurityGuardianScene
        hasInput={Boolean(password)}
        inputLength={codePoints}
        score={analysisState.result?.score ?? null}
        entropyBits={
          analysisState.result
            ? Math.log2(Math.max(1, analysisState.result.estimatedGuesses))
            : null
        }
        weaknessCount={analysisState.result?.findings.length ?? 0}
        topWeaknessLabel={analysisState.result?.findings[0]?.pattern ?? null}
        isTyping={isTyping}
      />

      {/* Middle Row: 2-Column Input & Strength Arc Gauge */}
      <div className="intel-top-bento">
        <section className="work-card candidate-card">
          <div className="card-title-row">
            <div className="title-with-icon">
              <Lock size={15} className="title-icon-blue" aria-hidden="true" />
              <h2>Password to analyze</h2>
            </div>
            <span className="subtle-text tabular">{codePoints} / 256</span>
          </div>

          <div className="password-field candidate-field">
            <input
              id="analysis-candidate"
              type={visible ? "text" : "password"}
              value={password}
              onChange={(event) => {
                onPasswordChange(event.currentTarget.value);
                setExportNotice("");
              }}
              placeholder="Type or paste a password to analyze..."
              autoComplete="off"
              spellCheck={false}
              maxLength={512}
              aria-label="Password to analyze"
              aria-describedby="analysis-privacy"
            />
            <button
              className="field-icon-button"
              type="button"
              onClick={onToggleVisible}
              aria-label={visible ? "Mask password" : "Show password"}
            >
              {visible ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
            {password && (
              <button
                className="field-icon-button"
                type="button"
                onClick={() => {
                  setExportNotice("");
                  onClear();
                }}
                aria-label="Clear password"
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>

          {/* Inline Character Profile Chips (matching reference) */}
          <div className="inline-anatomy-strip">
            <div className="inline-char-pills">
              <span className={`char-pill ${analysisState.result?.characterProfile.hasUppercase ? "is-on" : ""}`}>
                {analysisState.result?.characterProfile.hasUppercase ? <Check size={12} /> : null} Uppercase
              </span>
              <span className={`char-pill ${analysisState.result?.characterProfile.hasLowercase ? "is-on" : ""}`}>
                {analysisState.result?.characterProfile.hasLowercase ? <Check size={12} /> : null} Lowercase
              </span>
              <span className={`char-pill ${analysisState.result?.characterProfile.hasNumber ? "is-on" : ""}`}>
                {analysisState.result?.characterProfile.hasNumber ? <Check size={12} /> : null} Digit
              </span>
              <span className={`char-pill ${analysisState.result?.characterProfile.hasSymbol ? "is-on" : ""}`}>
                {analysisState.result?.characterProfile.hasSymbol ? <Check size={12} /> : null} Symbol
              </span>
            </div>
            <span className={`char-pill length-pill ${codePoints >= 15 ? "is-on" : ""}`}>
              Length: <strong className="tabular">{codePoints}</strong>
            </span>
          </div>

          {!password && (
            <div className="sample-pills-row" aria-label="Try synthetic sample passwords">
              <span className="sample-pills-label">Try synthetic sample:</span>
              <button type="button" className="sample-pill" onClick={() => onPasswordChange("qwerty")}>
                qwerty
              </button>
              <button type="button" className="sample-pill" onClick={() => onPasswordChange("Summer2026!")}>
                Summer2026!
              </button>
              <button type="button" className="sample-pill" onClick={() => onPasswordChange("correct-horse-battery-staple")}>
                correct-horse-battery-staple
              </button>
            </div>
          )}

          {exportNotice && (
            <p className="inline-alert success-alert" role="status">
              <Check size={14} /> {exportNotice}
            </p>
          )}
        </section>

        {/* Right Middle: Password Strength Semi-Circular Arc Gauge + Metrics */}
        <section className="work-card strength-bento-card" aria-live="polite">
          <div className="card-title-row">
            <div>
              <span className="eyebrow">PATTERN-AWARE ESTIMATE</span>
              <div className="title-with-icon">
                <ShieldCheck size={16} className="title-icon-blue" aria-hidden="true" />
                <h2>Password Strength</h2>
              </div>
            </div>
            {analysisState.result && (
              <span className="subtle-text">
                {analysisState.result.estimator.name} {analysisState.result.estimator.version}
              </span>
            )}
          </div>

          {(() => {
            const res = analysisState.result;
            const entropyBits = res ? Math.log2(Math.max(1, res.estimatedGuesses)) : 0;
            const pct = res ? Math.min(100, Math.max(4, Math.round((entropyBits / 90) * 100))) : 0;
            const arcLen = 157; // pi * r (r=50)
            const dashOffset = arcLen - (pct / 100) * arcLen;
            const complexity = !res
              ? "Standby"
              : res.score >= 3
                ? "High"
                : res.score === 2
                  ? "Moderate"
                  : "Low";
            const bandLabel = res ? res.band.replaceAll("_", " ") : "Standby";
            return (
              <div className="strength-arc-layout">
                <div className={`semi-arc-gauge ${res ? `band-${res.band}` : "band-idle"}`}>
                  <svg viewBox="0 0 130 78" className="semi-arc-svg" role="img" aria-label={res ? `Strength ${pct}% (${bandLabel})` : "Ready for on-device analysis"}>
                    <defs>
                      <linearGradient id="arcGlowGrad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="currentColor" stopOpacity="0.82" />
                        <stop offset="100%" stopColor="currentColor" stopOpacity="1" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M 15 66 A 50 50 0 0 1 115 66"
                      fill="none"
                      stroke="var(--border-strong)"
                      strokeWidth="10"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 15 66 A 50 50 0 0 1 115 66"
                      fill="none"
                      stroke="url(#arcGlowGrad)"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={arcLen}
                      strokeDashoffset={dashOffset}
                      className="semi-arc-progress"
                    />
                  </svg>
                  <div className="semi-arc-center">
                    <strong className="tabular">{res ? `${pct}%` : "0%"}</strong>
                    <span className="arc-band-pill">{bandLabel}</span>
                  </div>
                </div>

                <div className="strength-metric-stack">
                  <div className="metric-pill-row">
                    <span>Estimated entropy</span>
                    <strong className="tabular">{res ? `≈ ${entropyBits.toFixed(1)} bits` : "— bits"}</strong>
                  </div>
                  <div className="metric-pill-row">
                    <span>Estimated guesses</span>
                    <strong className="tabular">
                      {res ? `≈ ${formatCompactGuesses(res.estimatedGuesses)}${res.isGuessesBounded ? "+" : ""}` : "—"}
                    </strong>
                  </div>
                  <div className="metric-pill-row">
                    <span>Complexity</span>
                    <strong>{complexity}</strong>
                  </div>
                </div>
              </div>
            );
          })()}

          {analysisState.error && (
            <div className="inline-alert error-alert" role="alert">
              <AlertTriangle size={15} /> {analysisState.error}
            </div>
          )}
        </section>
      </div>

      {/* Bottom Row: 3-Column Bento (Analysis Findings · Policy Evaluation · Recommendations) */}
      <div className="intel-bottom-bento">
        {/* 1. Analysis Findings */}
        <section className="work-card">
          <div className="card-title-row">
            <div className="title-with-icon">
              <Search size={15} className="title-icon-blue" aria-hidden="true" />
              <h2>Analysis Findings</h2>
            </div>
            {analysisState.result && (
              <span className="subtle-text tabular">
                {analysisState.result.findings.length} alert(s)
              </span>
            )}
          </div>

          {analysisState.blocklist?.state === "found_in_local_list" && (
            <div className="inline-alert error-alert" role="alert">
              <ShieldAlert size={16} />
              <span>{analysisState.blocklist.message}</span>
            </div>
          )}

          {analysisState.result ? (
            analysisState.result.findings.length > 0 ? (
              <ul className="finding-list">
                {analysisState.result.findings.map((finding) => (
                  <li key={finding.id}>
                    <span className={`finding-mark ${finding.severity}`} />
                    <span>
                      <strong>{finding.pattern}</strong>
                      <small>{finding.explanation}</small>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="bento-check-list">
                <li><Check size={14} className="check-ok" /> Sufficient length ({codePoints} code points)</li>
                <li><Check size={14} className="check-ok" /> No common dictionary or keyboard patterns detected</li>
                <li><Check size={14} className="check-ok" /> Not matched in local common-password blocklist</li>
              </ul>
            )
          ) : (
            <ul className="bento-check-list standby-list">
              <li><span className="check-dot" /> <span>Length &amp; character diversity diagnostics</span></li>
              <li><span className="check-dot" /> <span>Dictionary, keyboard &amp; date pattern checks</span></li>
              <li><span className="check-dot" /> <span>Local common-password blocklist screening</span></li>
            </ul>
          )}
        </section>

        {/* 2. Policy Evaluation */}
        <section className="work-card">
          <div className="card-title-row">
            <div className="title-with-icon">
              <ShieldCheck size={15} className="title-icon-blue" aria-hidden="true" />
              <h2>Policy Evaluation</h2>
            </div>
            {analysisState.policy && (
              <span className={`status-tag policy-${analysisState.policy.overall}`}>
                {analysisState.policy.checks.filter((c) => c.state === "pass").length} /{" "}
                {analysisState.policy.checks.length}
              </span>
            )}
          </div>

          <label className="field-label" htmlFor="analysis-policy-select">
            Active profile
            <select
              id="analysis-policy-select"
              value={policyId}
              onChange={(event) => onPolicyChange?.(event.currentTarget.value as PolicyId)}
            >
              {POLICIES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          {analysisState.policy ? (
            <ul className="bento-check-list">
              {analysisState.policy.checks.map((check) => (
                <li key={check.id}>
                  <span className={`check-dot state-${check.state}`} />
                  <span>
                    <strong>{check.label}</strong>
                    <small>{check.rationale}</small>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="bento-check-list standby-list">
              <li><span className="check-dot" /> <span>Minimum length threshold ({policyId === "modern_single_factor" ? "15+" : "8+"})</span></li>
              <li><span className="check-dot" /> <span>Whole-value blocklist screening</span></li>
              <li><span className="check-dot" /> <span>NIST SP 800-63B-4 alignment check</span></li>
            </ul>
          )}
        </section>

        {/* 3. Recommendations & Secret-Free Export */}
        <section className="work-card">
          <div className="card-title-row">
            <div className="title-with-icon">
              <Zap size={15} className="title-icon-blue" aria-hidden="true" />
              <h2>Recommendations</h2>
            </div>
          </div>

          {analysisState.result ? (
            <>
              {analysisState.result.suggestions.length > 0 ? (
                <ul className="suggestion-list">
                  {analysisState.result.suggestions.map((suggestion) => (
                    <li key={suggestion}>{suggestion}</li>
                  ))}
                </ul>
              ) : (
                <ul className="bento-check-list">
                  <li><Check size={14} className="check-ok" /> Strong structure detected against local heuristics</li>
                  <li><Check size={14} className="check-ok" /> Store in a password manager and keep unique per account</li>
                  <li><Check size={14} className="check-ok" /> Pair with phishing-resistant MFA (Passkeys / WebAuthn)</li>
                </ul>
              )}

              <div className="card-actions-row">
                <button type="button" className="secondary-button" onClick={() => handleExport("json")}>
                  <Download size={14} /> Export secret-free JSON
                </button>
                <button type="button" className="secondary-button" onClick={() => handleExport("csv")}>
                  <Download size={14} /> Export secret-free CSV
                </button>
              </div>
            </>
          ) : (
            <ul className="bento-check-list standby-list">
              <li><span className="check-dot" /> <span>100% client-side execution · zero telemetry</span></li>
              <li><span className="check-dot" /> <span>Store unique credentials in a password manager</span></li>
              <li><span className="check-dot" /> <span>Export secret-free JSON/CSV reports after analysis</span></li>
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

const POLICIES: readonly { id: PolicyId; label: string; standard: string }[] = [
  { id: "modern_single_factor", label: "Modern single-factor (15+)", standard: "NIST SP 800-63B-4 §5.1.1.2" },
  { id: "modern_mfa", label: "Modern MFA factor (8+)", standard: "NIST SP 800-63B-4 §5.1.1.2" },
  { id: "educational_traditional", label: "Traditional Composition (Legacy)", standard: "Legacy Teaching Profile" },
  { id: "custom_service", label: "Service Compatibility (8–64 chars)", standard: "Practical Interoperability" },
];

function getPolicyComparison(password: string): PolicyResult[] {
  return POLICIES.map((policy) => evaluatePolicy(password, policy.id));
}

export function PolicyPage({
  password,
  onPasswordChange,
  policyId,
  onPolicyChange,
  onEvent,
  onSafeResult,
}: {
  readonly password: string;
  readonly onPasswordChange: (value: string) => void;
  readonly policyId: PolicyId;
  readonly onPolicyChange: (value: PolicyId) => void;
  readonly onEvent: (level: LabEvent["level"], message: string) => void;
  readonly onSafeResult: (result: SafeResultInput) => void;
}) {
  const comparisonState = useMemo(() => {
    if (!password) return { values: [] as PolicyResult[], error: "" };
    try {
      return { values: getPolicyComparison(password), error: "" };
    } catch (cause) {
      return {
        values: [] as PolicyResult[],
        error: cause instanceof Error ? cause.message : "Policy comparison failed.",
      };
    }
  }, [password]);

  const comparison = comparisonState.values;
  const selectedPolicy = comparison.find((item) => item.policyId === policyId) ?? null;

  function recordComparison() {
    if (!comparison.length) return;
    onEvent("success", "Evaluated password candidate against 4 local policy profiles.");
    onSafeResult({
      category: "policy",
      title: "Policy comparison",
      outcome: comparison.map((item) => `${item.label}: ${item.overall}`).join("; "),
    });
  }

  return (
    <>
      <PageHeading
        eyebrow="INDEPENDENT COMPLIANCE CHECKS"
        title="Policy Evaluator"
        description="Evaluate concrete organizational and standard rules separately from guessability estimates. Modern standards emphasize length over character composition."
      />
      <div className="feature-stack">
        <section className="work-card">
          <div className="card-title-row">
            <div>
              <span className="eyebrow">CANDIDATE EVALUATION</span>
              <h2>Evaluate policy rules</h2>
            </div>
            <span className="policy-separation">
              <ShieldCheck size={14} /> Policy compliance ≠ strength
            </span>
          </div>
          <PasswordField id="policy-candidate" label="Password candidate" value={password} onChange={onPasswordChange} />
          <div className="field-row policy-select-row">
            <label className="field-label" htmlFor="policy-profile">
              Selected policy profile
              <select
                id="policy-profile"
                value={policyId}
                onChange={(event) => onPolicyChange(event.currentTarget.value as PolicyId)}
              >
                {POLICIES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label} ({item.standard})
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="primary-button" onClick={recordComparison} disabled={!password}>
              Record comparison summary
            </button>
          </div>
          {selectedPolicy && <PolicyDetails result={selectedPolicy} />}
          <PolicyBlueprint
            policyId={policyId}
            result={selectedPolicy}
            hasPassword={Boolean(password)}
          />
          {comparisonState.error && (
            <div className="inline-alert error-alert" role="alert">
              <AlertTriangle size={15} />
              {comparisonState.error}
            </div>
          )}
          {!password && (
            <div className="empty-state compact-empty">
              <ShieldCheck size={22} />
              <strong>Enter a password candidate above to check policy compliance.</strong>
            </div>
          )}
        </section>

        <section className="work-card">
          <div className="card-title-row">
            <div>
              <span className="eyebrow">LIVE LOCAL EVALUATION</span>
              <h2>Compare policy outcomes</h2>
            </div>
            <span className="measurement-label">Computed client-side by @psa/core</span>
          </div>
          {comparison.length ? (
            <div className="table-scroll">
              <table className="data-table policy-table">
                <caption>Current candidate evaluated against all supported standards</caption>
                <thead>
                  <tr>
                    <th scope="col">Policy Profile</th>
                    <th scope="col">Standard Ref</th>
                    <th scope="col">Min Length</th>
                    <th scope="col">Character Classes</th>
                    <th scope="col">Blocklist Screening</th>
                    <th scope="col">Overall Compliance</th>
                  </tr>
                </thead>
                <tbody>
                  {comparison.map((policy) => {
                    const standard = POLICIES.find((p) => p.id === policy.policyId)?.standard ?? "";
                    return (
                      <tr key={policy.policyId}>
                        <th scope="row">{policy.label}</th>
                        <td><code>{standard}</code></td>
                        <td><StateBadge state={policy.checks.find((item) => item.id === "minimum-length")?.state ?? "not_checked"} /></td>
                        <td><StateBadge state={policy.checks.find((item) => item.id === "composition")?.state ?? "not_checked"} /></td>
                        <td><StateBadge state={policy.checks.find((item) => item.id === "whole-value-blocklist")?.state ?? "not_checked"} /></td>
                        <td><StateBadge state={policy.overall === "compliant" ? "pass" : policy.overall === "non_compliant" ? "fail" : "not_checked"} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state compact-empty">
              <KeyRound size={21} />
              <strong>Policy comparison table will appear here once a candidate is entered.</strong>
            </div>
          )}
          <div className="policy-footnotes">
            <p><strong>NIST SP 800-63B-4 Standard:</strong> Requires at least 15 characters for single-factor passwords, or 8 characters when paired with an independent MFA factor. Modern standards explicitly prohibit arbitrary composition rules because they encourage predictable patterns.</p>
            <p><strong>Periodic Expiration:</strong> NIST recommends against forced periodic password rotation unless an actual compromise is detected.</p>
          </div>
        </section>
      </div>
    </>
  );
}

function StateBadge({ state }: { readonly state: string }) {
  return (
    <span className={`table-state state-${state.replaceAll("_", "-")}`}>
      <span />
      {state.replaceAll("_", " ")}
    </span>
  );
}

function PolicyDetails({ result }: { readonly result: PolicyResult }) {
  return (
    <div className="policy-details" aria-live="polite">
      <div className="result-heading">
        <div>
          <span className="eyebrow">SELECTED PROFILE</span>
          <h3>{result.label}</h3>
        </div>
        <StateBadge state={result.overall} />
      </div>
      <ul className="check-results">
        {result.checks.map((check) => (
          <li key={check.id}>
            <StateBadge state={check.state} />
            <div>
              <strong>{check.label}</strong>
              <p>{check.rationale}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="result-foot">{result.disclaimer}</p>
    </div>
  );
}

export function ReusePage({
  onEvent,
  onSafeResult,
}: {
  readonly onEvent: (level: LabEvent["level"], message: string) => void;
  readonly onSafeResult: (result: SafeResultInput) => void;
}) {
  const [samples, setSamples] = useState<string[]>(["", "", ""]);
  const [result, setResult] = useState<ReuseResult | null>(null);
  const [error, setError] = useState("");
  const visibleEntries = samples.map((value, index) => ({ value, index })).filter((item) => item.value.length > 0);

  function update(index: number, value: string) {
    setSamples((current) => current.map((item, currentIndex) => (currentIndex === index ? value : item)));
    setResult(null);
  }

  function compare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const checked = analyzeReuse(visibleEntries.map((item) => item.value));
      setResult(checked);
      setError("");
      onEvent("success", `Compared ${visibleEntries.length} candidates in browser memory.`);
      onSafeResult({
        category: "reuse",
        title: "Reuse comparison",
        outcome: `${checked.exactDuplicateGroups.length} exact groups; ${checked.similarPairs.length} similar pairs`,
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Reuse comparison could not be completed.");
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="IN-MEMORY SAMPLE SET · ZERO PERSISTENCE"
        title="Reuse Laboratory"
        description="Compare candidate passwords in browser memory for exact duplicates and predictable variations. Data is never persisted or transmitted."
      />
      <div className="feature-stack">
        <section className="work-card">
          <div className="card-title-row">
            <div>
              <span className="eyebrow">SHORT-LIVED INPUT</span>
              <h2>Compare made-up examples</h2>
            </div>
            <span className="local-only-badge">
              <ShieldCheck size={13} /> Browser memory only
            </span>
          </div>
          <form onSubmit={compare}>
            <div className="reuse-input-grid">
              {samples.map((sample, index) => (
                <PasswordField
                  key={index}
                  id={`reuse-${index}`}
                  label={`Example ${index + 1}`}
                  value={sample}
                  onChange={(value) => update(index, value)}
                  maxLength={128}
                  hidePrivacyNote
                />
              ))}
            </div>
            <div className="form-actions">
              <span className="measurement-label">
                {visibleEntries.length} non-empty value(s) · {samples.length} input(s) · maximum 20
              </span>
              <div>
                <button
                  className="secondary-button"
                  type="button"
                  disabled={samples.length >= 20}
                  onClick={() => setSamples((current) => [...current, ""])}
                >
                  Add candidate
                </button>
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => {
                    setSamples(["", "", ""]);
                    setResult(null);
                    setError("");
                  }}
                >
                  Clear all
                </button>
                <button className="primary-button" type="submit" disabled={!visibleEntries.length}>
                  Compare examples
                </button>
              </div>
            </div>
          </form>
          {error && (
            <div className="inline-alert error-alert" role="alert">
              <AlertTriangle size={15} />
              {error}
            </div>
          )}
        </section>

        <section className="work-card">
          <div className="card-title-row">
            <div>
              <span className="eyebrow">EXPLAINABLE HEURISTIC</span>
              <h2>Comparison results</h2>
            </div>
          </div>
          {result ? (
            <div className="reuse-results" aria-live="polite">
              <ReuseObservatoryGraph
                entryCount={visibleEntries.length}
                entryLabels={visibleEntries.map((item) => ({
                  label: `Example ${item.index + 1}`,
                  length: Array.from(item.value).length,
                }))}
                result={result}
              />
              <div className="reuse-summary">
                <div>
                  <strong>{result.exactDuplicateGroups.length}</strong>
                  <span>exact duplicate group(s)</span>
                </div>
                <div>
                  <strong>{result.similarPairs.length}</strong>
                  <span>similar pair(s)</span>
                </div>
                <div>
                  <strong>{visibleEntries.length}</strong>
                  <span>sample(s) checked</span>
                </div>
              </div>
              <div className="comparison-list">
                {result.exactDuplicateGroups.map((group) => (
                  <div className="comparison-row exact-row" key={group.join("-")}>
                    <span className="comparison-type">EXACT</span>
                    <div>
                      <strong>Examples {group.map((index) => (visibleEntries[index]?.index ?? index) + 1).join(", ")}</strong>
                      <p>These values are identical after unicode normalization.</p>
                    </div>
                  </div>
                ))}
                {result.similarPairs.map((pair) => (
                  <div className="comparison-row similar-row" key={`${pair.firstIndex}-${pair.secondIndex}`}>
                    <span className="comparison-type">SIMILAR</span>
                    <div>
                      <strong>
                        Examples {(visibleEntries[pair.firstIndex]?.index ?? pair.firstIndex) + 1} and{" "}
                        {(visibleEntries[pair.secondIndex]?.index ?? pair.secondIndex) + 1} · {Math.round(pair.similarity * 100)}%
                      </strong>
                      <p>{pair.explanation}</p>
                    </div>
                  </div>
                ))}
                {!result.exactDuplicateGroups.length && !result.similarPairs.length && (
                  <p className="muted-copy">No exact duplicates or pairs above the configured similarity threshold were identified.</p>
                )}
              </div>
              <div className="result-foot">
                NFKC normalization, lowercase comparison, code-point Levenshtein similarity; threshold {Math.round(result.limits.threshold * 100)}%, minimum 6 code points. Values never leave memory.
              </div>
            </div>
          ) : (
            <div className="empty-state compact-empty">
              <RefreshCw size={21} aria-hidden="true" />
              <strong>Run a comparison to see duplicates and similarity explanations.</strong>
            </div>
          )}
        </section>
      </div>
    </>
  );
}

export function GeneratorPage({
  onEvent,
  onSafeResult,
  onSendToAnalysis,
}: {
  readonly onEvent: (level: LabEvent["level"], message: string) => void;
  readonly onSafeResult: (result: SafeResultInput) => void;
  readonly onSendToAnalysis?: (password: string) => void;
}) {
  const [mode, setMode] = useState<"random" | "passphrase">("random");
  const [length, setLength] = useState(DEFAULT_RANDOM_LENGTH);
  const [wordCount, setWordCount] = useState(DEFAULT_PASSPHRASE_WORD_COUNT);
  const [separator, setSeparator] = useState("-");
  const [excludeAmbiguous, setExcludeAmbiguous] = useState(true);
  const [sets, setSets] = useState({ lowercase: true, uppercase: true, numbers: true, symbols: true });
  const [generated, setGenerated] = useState<ReturnType<typeof generatePassword> | null>(null);
  const [generatedAnalysis, setGeneratedAnalysis] = useState<AnalysisResult | null>(null);
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const setOptionValue = (key: keyof typeof sets, value: boolean) => {
    setSets((current) => ({ ...current, [key]: value }));
    setGenerated(null);
    setGeneratedAnalysis(null);
  };

  function generate() {
    try {
      const output =
        mode === "random"
          ? generatePassword({ mode, length, ...sets, excludeAmbiguous })
          : generatePassword({ mode, wordCount, separator });
      setGenerated(output);
      setGeneratedAnalysis(analyzePassword(output.password));
      setVisible(false);
      setMessage("");
      setError("");
      onEvent("success", `Generated a local ${mode === "random" ? "random password" : "passphrase"} with CSPRNG; value remains in page memory.`);
      onSafeResult({
        category: "generation",
        title: mode === "random" ? "Random password generated" : "Passphrase generated",
        outcome: `${output.mode}; ${output.theoreticalSelectionBits.toFixed(1)} bits of theoretical selection entropy`,
      });
    } catch (cause) {
      setGenerated(null);
      setGeneratedAnalysis(null);
      setError(cause instanceof Error ? cause.message : "Secure generation could not be completed.");
    }
  }

  async function copyGenerated() {
    if (!generated) return;
    try {
      await navigator.clipboard.writeText(generated.password);
      setMessage("Generated value copied to clipboard. Clear clipboard history when finished.");
      setError("");
    } catch {
      setMessage("");
      setError("Clipboard access unavailable. You can reveal and copy the value manually.");
    }
  }

  function handleSendToAnalysis() {
    if (!generated || !onSendToAnalysis) return;
    onSendToAnalysis(generated.password);
  }

  return (
    <>
      <PageHeading
        eyebrow="WEB CRYPTO CSPRNG · LOCAL GENERATION"
        title="Password Generator"
        description="Generate cryptographically secure passwords and passphrases in browser memory using rejection sampling. Ephemeral, zero persistence, zero telemetry."
      />

      <div className="generator-layout">
        <section className="work-card generator-controls">
          <div className="card-title-row">
            <div>
              <span className="eyebrow">GENERATION PROFILE</span>
              <h2>Configure output</h2>
            </div>
            <Dices size={18} className="accent-icon" />
          </div>

          <fieldset className="segmented-control animated-segmented">
            <legend>Generation mode</legend>
            <label className={mode === "random" ? "selected" : ""}>
              <input
                className="sr-only"
                type="radio"
                name="generation-mode"
                value="random"
                checked={mode === "random"}
                onChange={() => {
                  setMode("random");
                  setGenerated(null);
                  setGeneratedAnalysis(null);
                }}
              />
              <Dices size={14} aria-hidden="true" />
              <span>Random password</span>
            </label>
            <label className={mode === "passphrase" ? "selected" : ""}>
              <input
                className="sr-only"
                type="radio"
                name="generation-mode"
                value="passphrase"
                checked={mode === "passphrase"}
                onChange={() => {
                  setMode("passphrase");
                  setGenerated(null);
                  setGeneratedAnalysis(null);
                }}
              />
              <BookOpen size={14} aria-hidden="true" />
              <span>Passphrase</span>
            </label>
          </fieldset>

          {mode === "random" ? (
            <>
              <label className="field-label" htmlFor="random-length">
                Length <strong>{length} characters</strong>
                <input
                  id="random-length"
                  type="range"
                  min={8}
                  max={128}
                  value={length}
                  onChange={(event) => {
                    setLength(event.currentTarget.valueAsNumber);
                    setGenerated(null);
                    setGeneratedAnalysis(null);
                  }}
                />
                <span className="field-hint">Configurable range: 8–128 characters. Default: 20.</span>
              </label>

              <fieldset className="checkbox-fieldset">
                <legend>Character pool</legend>
                {(["lowercase", "uppercase", "numbers", "symbols"] as const).map((key) => (
                  <label key={key}>
                    <input
                      type="checkbox"
                      checked={sets[key]}
                      onChange={(event) => setOptionValue(key, event.currentTarget.checked)}
                    />
                    {key[0]?.toUpperCase()}{key.slice(1)}
                  </label>
                ))}
                <label>
                  <input
                    type="checkbox"
                    checked={excludeAmbiguous}
                    onChange={(event) => {
                      setExcludeAmbiguous(event.currentTarget.checked);
                      setGenerated(null);
                      setGeneratedAnalysis(null);
                    }}
                  />
                  Exclude ambiguous characters (i, l, 1, L, o, 0, O)
                </label>
                <p className="field-hint">
                  Rejection sampling is applied to guarantee zero modulo bias across the combined alphabet.
                </p>
              </fieldset>
            </>
          ) : (
            <>
              <label className="field-label" htmlFor="phrase-count">
                Word count <strong>{wordCount} words</strong>
                <input
                  id="phrase-count"
                  type="range"
                  min={4}
                  max={20}
                  value={wordCount}
                  onChange={(event) => {
                    setWordCount(event.currentTarget.valueAsNumber);
                    setGenerated(null);
                    setGeneratedAnalysis(null);
                  }}
                />
                <span className="field-hint">
                  Uniform independent selections from the EFF Large Wordlist ({PASSPHRASE_WORD_COUNT} distinct entries).
                </span>
              </label>

              <label className="field-label" htmlFor="passphrase-separator">
                Word Separator
                <select
                  id="passphrase-separator"
                  value={separator}
                  onChange={(e) => {
                    setSeparator(e.currentTarget.value);
                    setGenerated(null);
                    setGeneratedAnalysis(null);
                  }}
                >
                  <option value="-">Hyphen (-)</option>
                  <option value=" ">Space ( )</option>
                  <option value=".">Period (.)</option>
                  <option value="_">Underscore (_)</option>
                </select>
              </label>

              <div className="privacy-callout">
                <ShieldCheck size={16} />
                <p>
                  Words are sampled with replacement using unbiased 16-bit rejection sampling over the 7,776-entry EFF list (~12.92 bits per word). 6 words provide ~77.5 bits of theoretical selection entropy.
                </p>
              </div>
            </>
          )}

          <button type="button" className="primary-button generate-button" onClick={generate}>
            <RefreshCw size={16} />
            Generate securely
          </button>
        </section>

        <section className="work-card generated-output-card">
          <FoundryChamber
            mode={mode}
            length={length}
            wordCount={wordCount}
            separator={separator}
            excludeAmbiguous={excludeAmbiguous}
            sets={sets}
            hasGenerated={Boolean(generated)}
            theoreticalBits={generated?.theoreticalSelectionBits ?? null}
            score={generatedAnalysis?.score ?? null}
          />
          <div className="card-title-row">
            <div>
              <span className="eyebrow">EPHEMERAL OUTPUT</span>
              <h2>Generated value</h2>
            </div>
            {generated && (
              <button
                type="button"
                className="icon-action inline-icon-action"
                onClick={() => {
                  setGenerated(null);
                  setGeneratedAnalysis(null);
                  setMessage("");
                  setError("");
                }}
                aria-label="Clear generated value"
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>

          {generated ? (
            <>
              <div className="generated-value-row">
                <output className={`generated-value ${visible ? "is-visible" : ""}`} aria-label="Generated password">
                  {visible ? generated.password : "•".repeat(Math.min(48, generated.password.length))}
                </output>
                <button
                  type="button"
                  className="field-icon-button"
                  onClick={() => setVisible(!visible)}
                  aria-label={visible ? "Mask generated value" : "Show generated value"}
                >
                  {visible ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
                <button type="button" className="secondary-button copy-button" onClick={copyGenerated}>
                  <Copy size={15} />
                  Copy
                </button>
              </div>

              <div className="generated-facts">
                <div>
                  <span>Theoretical selection entropy</span>
                  <strong>{generated.theoreticalSelectionBits.toFixed(1)} bits</strong>
                </div>
                <div>
                  <span>Output length</span>
                  <strong>{Array.from(generated.password).length} code points</strong>
                </div>
                <div>
                  <span>Estimator score</span>
                  <strong>{generatedAnalysis?.score ?? "Unavailable"}/4</strong>
                </div>
              </div>

              {onSendToAnalysis && (
                <div className="send-to-analysis-row">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={handleSendToAnalysis}
                  >
                    Analyze with local estimator
                    <ArrowRight size={15} />
                  </button>
                </div>
              )}

              <p className="result-foot">
                Source: {generated.source}. Theoretical entropy ({generated.theoreticalSelectionBits.toFixed(1)} bits) describes the generation search space, while pattern-aware score evaluates model-based guessability.
              </p>

              <div className="privacy-callout warning-callout">
                <AlertTriangle size={16} />
                <p>
                  Generated passwords exist exclusively in React state memory. Reloading or navigating away clears the secret immediately.
                </p>
              </div>

              {message && (
                <p className="success-message" role="status">
                  <Check size={15} />
                  {message}
                </p>
              )}
            </>
          ) : (
            <div className="empty-state generator-empty">
              <KeyRound size={24} aria-hidden="true" />
              <strong>No password generated yet</strong>
              <p>Select your desired parameters and generate a value. Uses Web Crypto CSPRNG with unbiased rejection sampling.</p>
            </div>
          )}

          {error && (
            <div className="inline-alert error-alert" role="alert">
              <AlertTriangle size={15} />
              {error}
            </div>
          )}

          {/* Security Best Practices Guidance Card */}
          <div className="security-guidance-card">
            <div className="guidance-header">
              <Lock size={15} />
              <h3>Password Security Best Practices</h3>
            </div>
            <ul className="guidance-list">
              <li>
                <strong>Use a Password Manager:</strong> Store long, unique credentials in an encrypted manager so you only need to remember one master passphrase.
              </li>
              <li>
                <strong>Never Reuse Passwords:</strong> A breach at one service exposes all other services sharing the same credential.
              </li>
              <li>
                <strong>Enable Phishing-Resistant MFA:</strong> Use FIDO2/WebAuthn/Passkeys or authenticator apps to protect against credential stuffing and interception.
              </li>
              <li>
                <strong>Passphrase vs. Random:</strong> Use 6+ word passphrases for memorable master keys; use 20+ character random strings for password manager auto-fill.
              </li>
            </ul>
          </div>
        </section>
      </div>
    </>
  );
}
