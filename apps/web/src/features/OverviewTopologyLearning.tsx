import { useState } from "react";
import {
  Activity,
  ArrowRight,
  BookOpen,
  CircleCheck,
  CircleX,
  Cpu,
  Crosshair,
  ExternalLink,
  FlaskConical,
  Gauge,
  HardDrive,
  KeyRound,
  Lock,
  Network,
  Repeat2,
  Dices,
  ScanSearch,
  ShieldCheck,
  Terminal,
  Workflow,
} from "lucide-react";
import { PageHeading } from "../components/PageHeading.js";
import type { ApiHealth, AttackJob, PageId, SafeResult } from "../app/types.js";
import { formatBytes } from "../components/AppShell.js";

interface PageProps {
  readonly api: ApiHealth | null;
  readonly job: AttackJob | null;
  readonly results: readonly SafeResult[];
  readonly onNavigate: (page: PageId) => void;
}

const OVERVIEW_MODULES: readonly {
  id: PageId;
  title: string;
  domain: "Personal Tools · On-Device" | "Research Lab · Synthetic";
  summary: string;
  preview: string;
  icon: typeof ScanSearch;
}[] = [
  {
    id: "analysis",
    title: "Password Intelligence",
    domain: "Personal Tools · On-Device",
    summary: "Real-time entropy, pattern diagnostics, and Security Guardian.",
    preview: "Evaluates real passwords in browser memory using @psa/core and zxcvbn without network transmission.",
    icon: ScanSearch,
  },
  {
    id: "generator",
    title: "Password Foundry",
    domain: "Personal Tools · On-Device",
    summary: "Unbiased CSPRNG passwords & EFF Diceware passphrases.",
    preview: "Uses Web Crypto rejection sampling over configurable character pools or the 7,776-entry EFF wordlist.",
    icon: Dices,
  },
  {
    id: "hashing",
    title: "Hashing Laboratory",
    domain: "Personal Tools · On-Device",
    summary: "Browser Web Crypto (SHA-256, PBKDF2) & Python KDFs.",
    preview: "Run PBKDF2-SHA256 locally in-browser or test Argon2id & bcrypt against synthetic fixtures.",
    icon: KeyRound,
  },
  {
    id: "attack",
    title: "Attack Simulator",
    domain: "Research Lab · Synthetic",
    summary: "Bounded synthetic guessing against fixed internal targets.",
    preview: "Demonstrates dictionary, brute-force, and mutation limits with server-enforced caps (10k / 10s).",
    icon: Crosshair,
  },
];

export function OverviewPage({ api, results, onNavigate }: PageProps) {
  const [hoveredModule, setHoveredModule] = useState<PageId>("analysis");
  const activePreview =
    OVERVIEW_MODULES.find((m) => m.id === hoveredModule) ?? OVERVIEW_MODULES[0]!;

  return (
    <div className="home-dashboard">
      {/* 1. Command Center Hero with Dimensional Secure Core */}
      <section className="command-center-hero" role="region" aria-label="Security Command Center">
        <div className="command-hero-copy">
          <div className="command-domain-pills">
            <span className="domain-pill domain-personal">Personal Tools · On-Device</span>
            <span className="domain-pill domain-research">Research Lab · Synthetic</span>
          </div>
          <h1>
            Password Security <em>Workbench</em>
          </h1>
          <p>
            A privacy-first security engineering environment. Analyze real passwords entirely in browser memory, or run bounded cryptographic experiments against synthetic targets.
          </p>
          <div className="hero-cta-row">
            <button
              type="button"
              className="primary-button"
              onClick={() => onNavigate("analysis")}
            >
              Open Password Intelligence <ArrowRight size={15} />
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => onNavigate("topology")}
            >
              Inspect Privacy Boundaries
            </button>
          </div>
        </div>

        {/* Precision-Engineered Secure Core Aperture */}
        <div className="command-core-visual" aria-hidden="true">
          <svg viewBox="0 0 240 240" className="command-core-svg">
            <defs>
              <radialGradient id="coreHalo" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="var(--blue-action)" stopOpacity="0.32" />
                <stop offset="70%" stopColor="var(--cyan)" stopOpacity="0.08" />
                <stop offset="100%" stopColor="var(--cyan)" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="120" cy="120" r="106" fill="url(#coreHalo)" />
            <circle cx="120" cy="120" r="88" fill="none" stroke="var(--border-strong)" strokeDasharray="4 6" />
            <circle cx="120" cy="120" r="68" fill="none" stroke="var(--blue-action)" strokeOpacity="0.45" strokeWidth="1.5" />
            <circle cx="120" cy="120" r="46" fill="var(--surface-blue)" stroke="var(--cyan)" strokeWidth="1.75" />
            <path d="M120 96 L138 104 V119 C138 131, 129 140, 120 144 C111 140, 102 131, 102 119 V104 Z" fill="var(--blue-action)" fillOpacity="0.22" stroke="var(--blue-action)" strokeWidth="1.75" />
            <circle cx="120" cy="118" r="4.5" fill="var(--cyan)" />
          </svg>
        </div>
      </section>

      {/* 2. Interactive Module Grid + Live Hover Preview */}
      <section className="quick-launch-grid" aria-label="Primary workbench environments">
        {OVERVIEW_MODULES.map((mod) => {
          const Icon = mod.icon;
          return (
            <button
              key={mod.id}
              type="button"
              className={`quick-card ${hoveredModule === mod.id ? "is-hovered" : ""}`}
              onMouseEnter={() => setHoveredModule(mod.id)}
              onFocus={() => setHoveredModule(mod.id)}
              onClick={() => onNavigate(mod.id)}
            >
              <div className="quick-card-icon">
                <Icon size={18} />
              </div>
              <div className="quick-card-info">
                <div className="quick-card-title-row">
                  <h3>{mod.title}</h3>
                  <ArrowRight size={14} className="card-arrow" />
                </div>
                <p>{mod.summary}</p>
              </div>
            </button>
          );
        })}
      </section>

      <div className="module-preview-strip" role="status" aria-live="polite">
        <span className="preview-domain-tag">{activePreview.domain}</span>
        <strong>{activePreview.title}:</strong>
        <span>{activePreview.preview}</span>
      </div>

      {/* 3. Lower Grid: Real Session Activity (only when available) + Honest Environment Status */}
      <div className="dashboard-split-grid">
        <section className="work-card recent-experiments-card">
          <div className="card-title-row">
            <div>
              <h2>Current Session Activity</h2>
              <span className="card-subtitle">Secret-free summaries recorded in this browser tab.</span>
            </div>
            <button
              type="button"
              className="subtle-link"
              onClick={() => onNavigate("reports")}
            >
              Briefing Studio <ArrowRight size={13} />
            </button>
          </div>

          {results.length > 0 ? (
            <div className="experiments-list">
              {results.slice(0, 5).map((item) => {
                const Icon =
                  item.category === "attack"
                    ? Crosshair
                    : item.category === "hash"
                      ? KeyRound
                      : item.category === "benchmark"
                        ? Gauge
                        : item.category === "reuse"
                          ? Repeat2
                          : FlaskConical;
                return (
                  <div className="experiment-row" key={item.id}>
                    <div className="experiment-icon-box">
                      <Icon size={16} />
                    </div>
                    <div className="experiment-main">
                      <strong>{item.title}</strong>
                      <small>{item.outcome}</small>
                    </div>
                    <div className="experiment-badge-col">
                      <span className="status-tag tag-completed">{item.category}</span>
                      <time dateTime={item.time}>
                        {new Date(item.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </time>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty-state compact-empty">
              <ShieldCheck size={22} />
              <strong>No operations recorded in this session yet.</strong>
              <p>
                Run an analysis, generate a password, or start a synthetic experiment—summaries appear here without storing secrets.
              </p>
            </div>
          )}
        </section>

        <section className="work-card environment-summary-card">
          <div className="card-title-row">
            <div>
              <h2>Environment &amp; Trust Status</h2>
              <span className="card-subtitle">Live browser &amp; optional Python Research Lab status.</span>
            </div>
            <button
              type="button"
              className="icon-link-btn"
              onClick={() => onNavigate("topology")}
              title="Inspect Privacy Observatory"
              aria-label="Inspect Privacy Observatory"
            >
              <ExternalLink size={14} />
            </button>
          </div>

          <div className="env-tiles-row">
            <div className="env-tile">
              <span className="status-indicator-dot is-online" />
              <div className="env-tile-data">
                <strong>Personal Tools</strong>
                <small>On-Device Ready</small>
              </div>
            </div>

            <div className="env-tile">
              <span className={`status-indicator-dot ${api ? "is-online" : "is-offline"}`} />
              <div className="env-tile-data">
                <strong>Research API</strong>
                <small>{api ? "127.0.0.1 Online" : "Offline"}</small>
              </div>
            </div>

            <div className="env-tile">
              <Cpu size={14} className="env-icon" />
              <div className="env-tile-data">
                <strong>Host CPU</strong>
                <small className="tabular">{api ? `${api.cpuPercent.toFixed(1)}%` : "Unavailable"}</small>
              </div>
            </div>

            <div className="env-tile">
              <HardDrive size={14} className="env-icon" />
              <div className="env-tile-data">
                <strong>API Memory</strong>
                <small className="tabular">{api ? formatBytes(api.processMemoryBytes) : "Unavailable"}</small>
              </div>
            </div>
          </div>

          <div className="privacy-callout">
            <Lock size={15} aria-hidden="true" />
            <p>
              Personal passwords never cross into the Python Research Lab. Only synthetic fixture IDs and bounded experiment parameters use loopback HTTP.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Privacy Observatory (TopologyPage)                                         */
/* -------------------------------------------------------------------------- */

type ArchitectureNodeId = "ui" | "core" | "webcrypto" | "api" | "worker";

interface ArchitectureNodeDetail {
  readonly id: ArchitectureNodeId;
  readonly label: string;
  readonly domain: "Personal Tools (Browser)" | "Research Lab (127.0.0.1:8000)";
  readonly responsibility: string;
  readonly dataProcessed: string;
  readonly location: string;
  readonly network: string;
  readonly restrictions: string;
}

const ARCH_DETAILS: Record<ArchitectureNodeId, ArchitectureNodeDetail> = {
  ui: {
    id: "ui",
    label: "React Workbench UI",
    domain: "Personal Tools (Browser)",
    responsibility: "Renders interactive environments, forms, and visual storytelling from in-memory state.",
    dataProcessed: "Session inputs, non-secret analysis summaries, and UI preferences (`psl-theme` only).",
    location: "Local browser tab (React state memory).",
    network: "Zero external telemetry. Communicates only with 127.0.0.1:8000 for Research Lab actions.",
    restrictions: "Never persists plaintext passwords to disk or persistent browser state.",
  },
  core: {
    id: "core",
    label: "@psa/core TypeScript Engine",
    domain: "Personal Tools (Browser)",
    responsibility: "Guessability estimation (zxcvbn), NIST SP 800-63B-4 policy evaluation, reuse heuristics, and CSPRNG generation.",
    dataProcessed: "User-entered passwords and session reuse candidates.",
    location: "100% client-side JavaScript execution.",
    network: "Zero network calls.",
    restrictions: "All outputs are heuristic estimates or bounded policy checks—never transmitted.",
  },
  webcrypto: {
    id: "webcrypto",
    label: "Browser Web Crypto API",
    domain: "Personal Tools (Browser)",
    responsibility: "On-device SHA-256 and PBKDF2-HMAC-SHA256 derivation, timing, and CSPRNG entropy.",
    dataProcessed: "Local test strings and cryptographic salts.",
    location: "Native browser SubtleCrypto / getRandomValues.",
    network: "Zero network calls.",
    restrictions: "Works completely offline even when the Python Research Lab service is stopped.",
  },
  api: {
    id: "api",
    label: "Python FastAPI Service",
    domain: "Research Lab (127.0.0.1:8000)",
    responsibility: "Serves synthetic fixtures, Argon2id/bcrypt hashing, benchmarks, and bounded attack jobs.",
    dataProcessed: "Fixed internal synthetic fixture IDs and algorithm parameters only.",
    location: "Local loopback process (127.0.0.1:8000).",
    network: "Loopback only; rejects non-synthetic free-form password inputs with HTTP 422.",
    restrictions: "No external targets, no breach corpora, no arbitrary hash cracking.",
  },
  worker: {
    id: "worker",
    label: "Synthetic Experiment Worker",
    domain: "Research Lab (127.0.0.1:8000)",
    responsibility: "Executes bounded dictionary/brute-force/mutation demonstrations against internal synthetic verifiers.",
    dataProcessed: "Internal synthetic target IDs and bounded candidate counters.",
    location: "Single in-process job slot inside Python API.",
    network: "None.",
    restrictions: "Server-enforced caps: max 10 seconds, max 10,000 attempts, 1 active experiment.",
  },
};

function TopologyNode({
  icon,
  label,
  detail,
  status,
  selected,
  onSelect,
}: {
  readonly icon: ArchitectureNodeId;
  readonly label: string;
  readonly detail: string;
  readonly status: "online" | "offline" | "idle" | "active";
  readonly selected: boolean;
  readonly onSelect: () => void;
}) {
  const Icon =
    icon === "ui"
      ? ScanSearch
      : icon === "core"
        ? ShieldCheck
        : icon === "webcrypto"
          ? KeyRound
          : icon === "api"
            ? Terminal
            : Workflow;
  const isAvailable = status !== "offline";
  return (
    <button
      type="button"
      className={`topology-node topology-node-btn ${selected ? "is-selected" : ""}`}
      onClick={onSelect}
      aria-pressed={selected}
    >
      <span className={`topology-node-icon node-${icon}`}>
        <Icon size={20} />
      </span>
      <div>
        <strong>{label}</strong>
        <small>{detail}</small>
      </div>
      <span className={`topology-status status-${status}`}>
        <span />
        {status}
      </span>
      {isAvailable ? (
        <CircleCheck size={15} className="topology-check" />
      ) : (
        <CircleX size={15} className="topology-check" />
      )}
    </button>
  );
}

export function TopologyPage({ api, job }: PageProps) {
  const [selectedNode, setSelectedNode] = useState<ArchitectureNodeId>("core");
  const activeDetail = ARCH_DETAILS[selectedNode];
  const workerStatus = !api
    ? "offline"
    : job && ["queued", "running"].includes(job.state)
      ? "active"
      : "idle";

  return (
    <>
      <PageHeading
        eyebrow="PRIVACY OBSERVATORY · TRUST BOUNDARIES"
        title="Architecture & Privacy"
        description="Interactive data-flow map of the implemented application. Select any component to inspect what data it processes and where execution occurs."
      />
      <section className="work-card topology-work-card">
        <div className="card-title-row">
          <div>
            <span className="eyebrow">INTERACTIVE DATA-FLOW MAP</span>
            <h2>Personal Tools vs. Research Lab Air-Gap</h2>
          </div>
          <span className="local-only-badge">
            <Network size={13} />
            Click a node to inspect
          </span>
        </div>

        <div className="topology-flow">
          <div className="topology-cluster browser-cluster">
            <div className="cluster-label">PERSONAL TOOLS · BROWSER MEMORY ONLY</div>
            <TopologyNode
              icon="ui"
              label="React Workbench UI"
              detail="Interactive scenes & session state"
              status="online"
              selected={selectedNode === "ui"}
              onSelect={() => setSelectedNode("ui")}
            />
            <div className="topology-link">
              <span>Local function calls · zero network</span>
              <span className="link-line" />
            </div>
            <TopologyNode
              icon="core"
              label="@psa/core TypeScript Engine"
              detail="Strength, policy, reuse, generation"
              status="online"
              selected={selectedNode === "core"}
              onSelect={() => setSelectedNode("core")}
            />
            <div className="topology-link">
              <span>Native browser SubtleCrypto</span>
              <span className="link-line" />
            </div>
            <TopologyNode
              icon="webcrypto"
              label="Browser Web Crypto API"
              detail="On-device SHA-256, PBKDF2, CSPRNG"
              status="online"
              selected={selectedNode === "webcrypto"}
              onSelect={() => setSelectedNode("webcrypto")}
            />
          </div>

          <div className="trust-link">
            <span>Personal passwords NEVER cross</span>
            <div>
              <span className="trust-line" />
              <Lock size={15} />
              <span className="trust-line" />
            </div>
            <small>Synthetic fixture IDs only</small>
          </div>

          <div className="topology-cluster api-cluster">
            <div className="cluster-label">RESEARCH LAB · 127.0.0.1:8000</div>
            <TopologyNode
              icon="api"
              label="Python FastAPI Service"
              detail={api ? `PID ${api.processId} · health responding` : "Health unavailable"}
              status={api ? "online" : "offline"}
              selected={selectedNode === "api"}
              onSelect={() => setSelectedNode("api")}
            />
            <div className="topology-link">
              <span>Internal bounded work</span>
              <span className="link-line" />
            </div>
            <TopologyNode
              icon="worker"
              label="Synthetic Experiment Worker"
              detail={api ? "Single in-process job slot" : "Requires API service"}
              status={workerStatus}
              selected={selectedNode === "worker"}
              onSelect={() => setSelectedNode("worker")}
            />
          </div>
        </div>

        {/* Interactive Node Inspector */}
        <div className="topology-inspector" role="region" aria-label="Selected component details">
          <div className="inspector-head">
            <span className="eyebrow">{activeDetail.domain}</span>
            <h3>{activeDetail.label}</h3>
          </div>
          <div className="inspector-grid">
            <div>
              <span>Responsibility</span>
              <p>{activeDetail.responsibility}</p>
            </div>
            <div>
              <span>Data Processed</span>
              <p>{activeDetail.dataProcessed}</p>
            </div>
            <div>
              <span>Execution Location</span>
              <p>{activeDetail.location}</p>
            </div>
            <div>
              <span>Network &amp; Restrictions</span>
              <p>{activeDetail.network} {activeDetail.restrictions}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="work-card topology-metrics-card">
        <div className="card-title-row">
          <div>
            <span className="eyebrow">LIVE PROCESS INFORMATION</span>
            <h2>Service measurements</h2>
          </div>
        </div>
        {api ? (
          <div className="overview-host-stats">
            <span>
              <Cpu size={15} />
              Host CPU <strong className="tabular">{api.cpuPercent.toFixed(1)}%</strong>
            </span>
            <span>
              <KeyRound size={15} />
              API memory <strong className="tabular">{formatBytes(api.processMemoryBytes)}</strong>
            </span>
            <span>
              <Workflow size={15} />
              Stored demo verifiers <strong className="tabular">{api.storedVerifiers}</strong>
            </span>
            <span>
              <Activity size={15} />
              Active experiments <strong className="tabular">{api.activeExperiments}</strong>
            </span>
          </div>
        ) : (
          <div className="empty-state compact-empty">
            <CircleX size={20} />
            <strong>Live process measurements are unavailable.</strong>
            <p>The static topology describes code boundaries; runtime state is not inferred when the API is offline.</p>
          </div>
        )}
      </section>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Knowledge Observatory (LearningPage)                                       */
/* -------------------------------------------------------------------------- */

interface GuidedLab {
  readonly id: string;
  readonly title: string;
  readonly area: string;
  readonly page: PageId;
  readonly objective: string;
  readonly background: string;
  readonly keyTakeaway: string;
}

const GUIDED_LABS: readonly GuidedLab[] = [
  {
    id: "entropy",
    title: "1. Entropy vs. Pattern Guessability",
    area: "Generation & Intelligence",
    page: "generator",
    objective: "Contrast theoretical CSPRNG selection entropy with empirical pattern-aware guessability.",
    background:
      "Uniform CSPRNG sampling guarantees search-space width (e.g., 7,776^6 ≈ 77.5 bits for 6 EFF words). Human-chosen passwords with substitutions like 'Summer2026!' look complex to naive character counters yet collapse quickly under pattern-aware models.",
    keyTakeaway: "Length from an unbiased generator beats clever substitutions every time.",
  },
  {
    id: "kdf",
    title: "2. Memory-Hard KDFs vs. Fast Digests",
    area: "Cryptographic Storage",
    page: "hashing",
    objective: "Compare unkeyed SHA-256 against PBKDF2, bcrypt, and memory-hard Argon2id.",
    background:
      "Fast hashes like SHA-256 execute in microseconds and parallelize massively on GPUs. Salting prevents precomputed rainbow tables, while key derivation functions (KDFs) add tunable CPU iterations and, in Argon2id's case, large RAM requirements.",
    keyTakeaway: "Use Argon2id (or PBKDF2/bcrypt where mandated) with per-password random salts—never bare SHA-256.",
  },
  {
    id: "policy",
    title: "3. NIST SP 800-63B-4 Policy Architecture",
    area: "Compliance & Standards",
    page: "policy",
    objective: "Understand why modern guidance favors length + blocklists over forced composition.",
    background:
      "NIST SP 800-63B-4 emphasizes 15+ character minimums for single-factor passwords (or 8+ with MFA), whole-value screening against known breached/common lists, and avoiding arbitrary composition rules or periodic forced rotation.",
    keyTakeaway: "Policy compliance is a baseline guardrail, not a substitute for unique, manager-stored credentials.",
  },
  {
    id: "threat-model",
    title: "4. Threat-Model Boundaries & Limitations",
    area: "Security Engineering",
    page: "attack",
    objective: "Recognize what local estimators and synthetic benchmarks can and cannot tell you.",
    background:
      "Local heuristic estimators do not query live external breach corpora. Similarly, local benchmarks measure your workstation's CPU/memory latency rather than predicting an adversary's distributed cluster.",
    keyTakeaway: "Combine strong generation, memory-hard storage, rate limiting, and phishing-resistant MFA.",
  },
];

export function LearningPage({ onNavigate }: { readonly onNavigate: (page: PageId) => void }) {
  const [expandedId, setExpandedId] = useState<string>("entropy");

  return (
    <>
      <PageHeading
        eyebrow="KNOWLEDGE OBSERVATORY · ENGINEERING GUIDES"
        title="Engineering Guides"
        description="Structured technical references explaining the cryptographic and policy principles behind Password Security Workbench."
      />
      <div className="learning-grid">
        {GUIDED_LABS.map((lab) => {
          const isOpen = expandedId === lab.id;
          return (
            <article className={`work-card learning-card ${isOpen ? "is-expanded" : ""}`} key={lab.id}>
              <div className="learning-header">
                <span className="eyebrow">{lab.area}</span>
                <h2>{lab.title}</h2>
              </div>
              <p className="learning-objective">
                <strong>Objective:</strong> {lab.objective}
              </p>
              <p className="learning-background">{lab.background}</p>

              <details
                className="technical-disclosure"
                open={isOpen}
                onToggle={(e) => {
                  if (e.currentTarget.open) setExpandedId(lab.id);
                }}
              >
                <summary>Engineering takeaway</summary>
                <p className="muted-copy">{lab.keyTakeaway}</p>
              </details>

              <button
                type="button"
                className="primary-button"
                onClick={() => onNavigate(lab.page)}
              >
                <BookOpen size={14} aria-hidden="true" />
                Open Interactive Lab <ArrowRight size={14} />
              </button>
            </article>
          );
        })}
      </div>
    </>
  );
}
