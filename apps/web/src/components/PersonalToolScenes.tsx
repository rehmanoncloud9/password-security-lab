import { useState } from "react";
import { CheckCircle2, Dices, Layers, Link2, ShieldCheck, XCircle } from "lucide-react";
import type { PolicyId, PolicyResult, ReuseResult } from "@psa/core";

/* -------------------------------------------------------------------------- */
/* 1. Password Foundry Chamber (GeneratorPage)                                */
/* -------------------------------------------------------------------------- */

interface FoundryChamberProps {
  readonly mode: "random" | "passphrase";
  readonly length: number;
  readonly wordCount: number;
  readonly separator: string;
  readonly excludeAmbiguous: boolean;
  readonly sets: {
    readonly lowercase: boolean;
    readonly uppercase: boolean;
    readonly numbers: boolean;
    readonly symbols: boolean;
  };
  readonly hasGenerated: boolean;
  readonly theoreticalBits: number | null;
  readonly score: number | null;
}

export function FoundryChamber({
  mode,
  length,
  wordCount,
  separator,
  excludeAmbiguous,
  sets,
  hasGenerated,
  theoreticalBits,
  score,
}: FoundryChamberProps) {
  const poolChannels = [
    { key: "lowercase", label: "a–z", active: sets.lowercase, size: excludeAmbiguous ? 24 : 26 },
    { key: "uppercase", label: "A–Z", active: sets.uppercase, size: excludeAmbiguous ? 24 : 26 },
    { key: "numbers", label: "0–9", active: sets.numbers, size: excludeAmbiguous ? 8 : 10 },
    { key: "symbols", label: "!@#", active: sets.symbols, size: 32 },
  ];

  const activePoolSize = poolChannels.reduce((acc, ch) => acc + (ch.active ? ch.size : 0), 0);
  const estimatedBits =
    theoreticalBits ??
    (mode === "random"
      ? activePoolSize > 0
        ? length * Math.log2(activePoolSize)
        : 0
      : wordCount * Math.log2(7776));

  const slotCount = mode === "random" ? Math.min(24, Math.max(6, Math.round(length / 4))) : wordCount;

  return (
    <section
      className={`foundry-chamber ${hasGenerated ? "is-forged" : ""}`}
      aria-label="Password Foundry structural preview"
    >
      <div className="foundry-header">
        <div className="foundry-title">
          <Dices size={15} aria-hidden="true" />
          <span>{mode === "random" ? "CSPRNG Rejection-Sampling Chamber" : "EFF Wordlist Dice Lattice"}</span>
        </div>
        <div className="foundry-metrics">
          <span className="tabular">{estimatedBits.toFixed(1)} bits search space</span>
          {score !== null && (
            <span className={`foundry-score-pill score-${score}`}>Estimator {score}/4</span>
          )}
        </div>
      </div>

      {mode === "random" ? (
        <div className="foundry-random-stage">
          <div className="foundry-channels">
            {poolChannels.map((ch) => (
              <div key={ch.key} className={`foundry-channel ${ch.active ? "is-active" : "is-muted"}`}>
                <strong>{ch.label}</strong>
                <small className="tabular">{ch.active ? `${ch.size} chars` : "Off"}</small>
              </div>
            ))}
          </div>
          <div className="foundry-slot-bar" role="img" aria-label={`Length blueprint: ${length} characters`}>
            {Array.from({ length: slotCount }, (_, idx) => (
              <span
                key={idx}
                className={`foundry-slot ${hasGenerated ? "is-filled" : ""}`}
                style={{ transitionDelay: `${Math.min(idx * 12, 180)}ms` }}
              />
            ))}
          </div>
          <div className="foundry-caption">
            <span>Pool: {activePoolSize} symbols{excludeAmbiguous ? " (ambiguous excluded)" : ""}</span>
            <span>Output: {length} characters</span>
          </div>
        </div>
      ) : (
        <div className="foundry-passphrase-stage">
          <div className="foundry-word-lattice" role="img" aria-label={`Passphrase blueprint: ${wordCount} EFF words`}>
            {Array.from({ length: wordCount }, (_, idx) => (
              <span key={idx} className="lattice-node-wrap">
                <span className={`lattice-word-block ${hasGenerated ? "is-filled" : ""}`}>
                  W{idx + 1}
                </span>
                {idx < wordCount - 1 && (
                  <span className="lattice-sep" aria-hidden="true">
                    {separator === " " ? "␣" : separator}
                  </span>
                )}
              </span>
            ))}
          </div>
          <div className="foundry-caption">
            <span>7,776-word EFF Large List (~12.92 bits/word)</span>
            <span>{wordCount} independent draws</span>
          </div>
        </div>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Security Architect Policy Blueprint (PolicyPage)                        */
/* -------------------------------------------------------------------------- */

interface PolicyBlueprintProps {
  readonly policyId: PolicyId;
  readonly result: PolicyResult | null;
  readonly hasPassword: boolean;
}

export function PolicyBlueprint({ policyId, result, hasPassword }: PolicyBlueprintProps) {
  const isNistModern = policyId === "modern_single_factor" || policyId === "modern_mfa";
  const pillars = [
    {
      id: "minimum-length",
      title: "Length Foundation",
      subtitle: policyId === "modern_single_factor" ? "15+ char floor" : "8+ char floor",
      check: result?.checks.find((c) => c.id === "minimum-length"),
    },
    {
      id: "whole-value-blocklist",
      title: "Blocklist Screening",
      subtitle: "Whole-value rejection",
      check: result?.checks.find((c) => c.id === "whole-value-blocklist"),
    },
    {
      id: "composition",
      title: isNistModern ? "No Arbitrary Composition" : "Legacy Class Rules",
      subtitle: isNistModern ? "NIST SP 800-63B-4 aligned" : "Forced upper/digit/symbol",
      check: result?.checks.find((c) => c.id === "composition"),
    },
  ];

  return (
    <section className="policy-blueprint" aria-label="Policy architecture blueprint">
      <div className="blueprint-header">
        <div className="blueprint-title">
          <Layers size={15} aria-hidden="true" />
          <span>Architectural Blueprint · {isNistModern ? "Modern Length-First" : "Legacy / Custom"}</span>
        </div>
        <span className={`blueprint-overall state-${result ? result.overall.replaceAll("_", "-") : "idle"}`}>
          {hasPassword && result ? result.overall.replaceAll("_", " ") : "Awaiting candidate"}
        </span>
      </div>

      <div className="blueprint-pillars">
        {pillars.map((pillar, index) => {
          const state = pillar.check?.state ?? "not_checked";
          return (
            <div key={pillar.id} className={`blueprint-pillar state-${state}`}>
              <div className="pillar-index">0{index + 1}</div>
              <div className="pillar-body">
                <strong>{pillar.title}</strong>
                <small>{pillar.subtitle}</small>
              </div>
              <div className="pillar-status">
                {state === "pass" ? (
                  <CheckCircle2 size={16} aria-label="Pass" />
                ) : state === "fail" ? (
                  <XCircle size={16} aria-label="Fail" />
                ) : (
                  <ShieldCheck size={16} aria-label="Not checked" />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Connection Observatory Graph (ReusePage)                                */
/* -------------------------------------------------------------------------- */

interface ReuseObservatoryGraphProps {
  readonly entryCount: number;
  readonly entryLabels: readonly { readonly label: string; readonly length: number }[];
  readonly result: ReuseResult;
}

export function ReuseObservatoryGraph({
  entryCount,
  entryLabels,
  result,
}: ReuseObservatoryGraphProps) {
  const [selectedNode, setSelectedNode] = useState<number | null>(null);
  const [selectedEdgeKey, setSelectedEdgeKey] = useState<string | null>(null);

  if (entryCount < 2) {
    return null;
  }

  // Compute clean orbital coordinates in 520x230 SVG space
  const cx = 260;
  const cy = 115;
  const rx = 175;
  const ry = 76;

  const nodes = entryLabels.map((entry, idx) => {
    const angle = (idx / entryLabels.length) * Math.PI * 2 - Math.PI / 2;
    return {
      idx,
      x: cx + rx * Math.cos(angle),
      y: cy + ry * Math.sin(angle),
      label: entry.label,
      length: entry.length,
    };
  });

  // Build edges from exactDuplicateGroups + similarPairs (no secrets exposed)
  const edges: {
    key: string;
    a: number;
    b: number;
    kind: "exact" | "similar";
    label: string;
    detail: string;
  }[] = [];

  for (const group of result.exactDuplicateGroups) {
    for (let i = 0; i < group.length - 1; i += 1) {
      const a = group[i]!;
      const b = group[i + 1]!;
      edges.push({
        key: `exact-${a}-${b}`,
        a,
        b,
        kind: "exact",
        label: "100% Exact",
        detail: `${entryLabels[a]?.label ?? `Entry ${a + 1}`} and ${entryLabels[b]?.label ?? `Entry ${b + 1}`} are identical after NFKC normalization.`,
      });
    }
  }

  for (const pair of result.similarPairs) {
    edges.push({
      key: `sim-${pair.firstIndex}-${pair.secondIndex}`,
      a: pair.firstIndex,
      b: pair.secondIndex,
      kind: "similar",
      label: `${Math.round(pair.similarity * 100)}%`,
      detail: pair.explanation,
    });
  }

  const activeEdge = edges.find((e) => e.key === selectedEdgeKey) ?? null;
  const activeNode = selectedNode !== null ? nodes[selectedNode] ?? null : null;

  return (
    <div className="reuse-observatory">
      <div className="observatory-header">
        <span className="observatory-title">
          <Link2 size={14} aria-hidden="true" />
          Anonymous Credential Constellation (in-memory indices only)
        </span>
        <span className="observatory-hint">Click a node or link to inspect relationship</span>
      </div>

      <svg
        className="observatory-svg"
        viewBox="0 0 520 230"
        role="img"
        aria-label="Anonymous similarity network between session candidates"
      >
        {/* Subtle orbital ring */}
        <ellipse
          cx={cx}
          cy={cy}
          rx={rx}
          ry={ry}
          fill="none"
          stroke="var(--border)"
          strokeDasharray="3 5"
        />

        {/* Relationship edges */}
        {edges.map((edge) => {
          const nA = nodes[edge.a];
          const nB = nodes[edge.b];
          if (!nA || !nB) return null;
          const isHighlighted =
            selectedEdgeKey === edge.key ||
            selectedNode === edge.a ||
            selectedNode === edge.b;
          const mx = (nA.x + nB.x) / 2;
          const my = (nA.y + nB.y) / 2;
          return (
            <g
              key={edge.key}
              className={`observatory-edge kind-${edge.kind} ${isHighlighted ? "is-highlighted" : ""}`}
              onClick={() => {
                setSelectedEdgeKey(edge.key);
                setSelectedNode(null);
              }}
              style={{ cursor: "pointer" }}
            >
              <line
                x1={nA.x}
                y1={nA.y}
                x2={nB.x}
                y2={nB.y}
                stroke={edge.kind === "exact" ? "var(--red)" : "var(--blue-action)"}
                strokeWidth={isHighlighted ? 2.8 : 1.75}
                strokeDasharray={edge.kind === "similar" ? "5 4" : "none"}
                strokeOpacity={isHighlighted ? 0.95 : 0.55}
              />
              <rect
                x={mx - 22}
                y={my - 9}
                width="44"
                height="18"
                rx="9"
                fill="var(--surface)"
                stroke={edge.kind === "exact" ? "var(--red)" : "var(--blue-action)"}
                strokeWidth="1"
              />
              <text
                x={mx}
                y={my + 3.5}
                textAnchor="middle"
                fontSize="9"
                fontWeight="700"
                fill="var(--text)"
              >
                {edge.label}
              </text>
            </g>
          );
        })}

        {/* Anonymous nodes */}
        {nodes.map((node) => {
          const connected = edges.some((e) => e.a === node.idx || e.b === node.idx);
          const isSelected = selectedNode === node.idx;
          return (
            <g
              key={node.idx}
              transform={`translate(${node.x}, ${node.y})`}
              onClick={() => {
                setSelectedNode(node.idx);
                setSelectedEdgeKey(null);
              }}
              style={{ cursor: "pointer" }}
            >
              <circle
                r={isSelected ? 22 : 18}
                fill={connected ? "var(--surface-blue)" : "var(--surface)"}
                stroke={isSelected ? "var(--blue-action)" : connected ? "var(--cyan)" : "var(--border-strong)"}
                strokeWidth={isSelected ? 2.5 : 1.5}
              />
              <text
                y="4"
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill="var(--text)"
              >
                #{node.idx + 1}
              </text>
            </g>
          );
        })}
      </svg>

      {(activeEdge || activeNode) && (
        <div className="observatory-inspector" role="status">
          {activeEdge ? (
            <p>
              <strong>{activeEdge.kind === "exact" ? "Exact Match" : `Similarity (${activeEdge.label})`}:</strong>{" "}
              {activeEdge.detail}
            </p>
          ) : activeNode ? (
            <p>
              <strong>{activeNode.label} (#{activeNode.idx + 1}):</strong>{" "}
              {activeNode.length} code points ·{" "}
              {edges.filter((e) => e.a === activeNode.idx || e.b === activeNode.idx).length} detected link(s).
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}
