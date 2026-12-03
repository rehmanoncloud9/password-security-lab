import type { AnalysisResult, BlocklistCheckState, PolicyResult } from "@psa/core";

export const TOOL_VERSION = "0.2.0";

export interface SanitizedAnalysisReport {
  readonly kind: "password-intelligence-analysis";
  readonly toolVersion: string;
  readonly timestamp: string;
  readonly strength: {
    readonly score: 0 | 1 | 2 | 3 | 4;
    readonly band: AnalysisResult["band"];
    readonly estimatedGuesses: number;
    readonly estimatedEntropyBits: number;
    readonly isGuessesBounded: boolean;
  };
  readonly characterProfile: AnalysisResult["characterProfile"];
  readonly blocklistState: BlocklistCheckState;
  readonly detectedWeaknesses: readonly {
    readonly id: string;
    readonly pattern: string;
    readonly severity: string;
    readonly explanation: string;
  }[];
  readonly recommendations: readonly string[];
  readonly policyEvaluation: {
    readonly policyId: string;
    readonly label: string;
    readonly overall: string;
    readonly checks: readonly {
      readonly id: string;
      readonly label: string;
      readonly state: string;
      readonly rationale: string;
    }[];
  } | null;
}

export function buildSanitizedAnalysisReport(input: {
  readonly analysis: AnalysisResult;
  readonly blocklistState: BlocklistCheckState;
  readonly policy: PolicyResult | null;
  readonly timestamp?: string;
}): SanitizedAnalysisReport {
  const entropyBits =
    input.analysis.estimatedGuesses > 0
      ? Number(Math.log2(input.analysis.estimatedGuesses).toFixed(1))
      : 0;

  return {
    kind: "password-intelligence-analysis",
    toolVersion: TOOL_VERSION,
    timestamp: input.timestamp ?? new Date().toISOString(),
    strength: {
      score: input.analysis.score,
      band: input.analysis.band,
      estimatedGuesses: input.analysis.estimatedGuesses,
      estimatedEntropyBits: entropyBits,
      isGuessesBounded: Boolean(input.analysis.isGuessesBounded),
    },
    characterProfile: {
      codePoints: input.analysis.characterProfile.codePoints,
      hasUppercase: input.analysis.characterProfile.hasUppercase,
      hasLowercase: input.analysis.characterProfile.hasLowercase,
      hasNumber: input.analysis.characterProfile.hasNumber,
      hasSymbol: input.analysis.characterProfile.hasSymbol,
      hasWhitespace: input.analysis.characterProfile.hasWhitespace,
    },
    blocklistState: input.blocklistState,
    detectedWeaknesses: input.analysis.findings.map((finding) => ({
      id: finding.id,
      pattern: finding.pattern,
      severity: finding.severity,
      explanation: finding.explanation,
    })),
    recommendations: [...input.analysis.suggestions],
    policyEvaluation: input.policy
      ? {
          policyId: input.policy.policyId,
          label: input.policy.label,
          overall: input.policy.overall,
          checks: input.policy.checks.map((check) => ({
            id: check.id,
            label: check.label,
            state: check.state,
            rationale: check.rationale,
          })),
        }
      : null,
  };
}

function csvEscape(value: string): string {
  return `"${value.replaceAll('"', '""')}"`;
}

export function analysisReportToCsv(report: SanitizedAnalysisReport): string {
  const headers = [
    "timestamp",
    "toolVersion",
    "score",
    "band",
    "estimatedGuesses",
    "estimatedEntropyBits",
    "codePoints",
    "blocklistState",
    "policyId",
    "policyOverall",
    "detectedPatterns",
    "recommendations",
  ];
  const row = [
    report.timestamp,
    report.toolVersion,
    String(report.strength.score),
    report.strength.band,
    String(report.strength.estimatedGuesses),
    String(report.strength.estimatedEntropyBits),
    String(report.characterProfile.codePoints),
    report.blocklistState,
    report.policyEvaluation?.policyId ?? "none",
    report.policyEvaluation?.overall ?? "not_evaluated",
    report.detectedWeaknesses.map((w) => w.pattern).join("; "),
    report.recommendations.join("; "),
  ];
  return `${headers.join(",")}\r\n${row.map(csvEscape).join(",")}`;
}

export function downloadTextFile(name: string, body: string, contentType: string): void {
  const url = URL.createObjectURL(new Blob([body], { type: contentType }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
