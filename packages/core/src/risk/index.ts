/**
 * Educational Information Security Risk Assessment model: Risk = Likelihood x Impact.
 * Clearly separated from formal enterprise risk frameworks (ISO 27005 / NIST RMF).
 */
import { analyze } from "../rules/analyzer.js";

export type AccountCategory = "general" | "social" | "email" | "banking";

export interface AccountCategoryInfo {
  readonly id: AccountCategory;
  readonly label: string;
  readonly impact: 1 | 2 | 3 | 4 | 5;
  readonly impactLabel: string;
  readonly asset: string;
  readonly consequence: string;
}

export const ACCOUNT_CATEGORIES: Readonly<Record<AccountCategory, AccountCategoryInfo>> = {
  general: {
    id: "general",
    label: "General account",
    impact: 2,
    impactLabel: "Low (2 / 5)",
    asset: "Standard web account credentials & profile",
    consequence: "Unauthorized access to personal preferences or low-sensitivity service data; secondary risk if password is reused.",
  },
  social: {
    id: "social",
    label: "Social media",
    impact: 3,
    impactLabel: "Moderate (3 / 5)",
    asset: "Social identity, private messages & follower trust",
    consequence: "Account takeover, impersonation, social-engineering scams sent to contacts, and reputational harm.",
  },
  email: {
    id: "email",
    label: "Primary email",
    impact: 4,
    impactLabel: "High (4 / 5)",
    asset: "Primary email inbox & password-reset authority",
    consequence: "Cascading compromise across linked services via password-reset links, private correspondence exposure.",
  },
  banking: {
    id: "banking",
    label: "Banking & financial",
    impact: 5,
    impactLabel: "Critical (5 / 5)",
    asset: "Financial account access & payment authorization",
    consequence: "Direct monetary theft, unauthorized transfers, identity fraud, and severe legal/financial disruption.",
  },
};

export interface RiskControl {
  readonly id: string;
  readonly title: string;
  readonly detail: string;
  readonly priority: "Essential" | "Recommended";
}

export const RECOMMENDED_CONTROLS: readonly RiskControl[] = [
  {
    id: "length",
    title: "Use a longer password or passphrase (14+ characters)",
    detail: "Increasing length L grows search space N^L exponentially against brute-force guessing.",
    priority: "Essential",
  },
  {
    id: "patterns",
    title: "Eliminate predictable words, walks, and years",
    detail: "Removes shortcuts that allow dictionary and rule-based attackers to bypass N^L search.",
    priority: "Essential",
  },
  {
    id: "unique",
    title: "Use a unique password for every account",
    detail: "Prevents a breach at one website from enabling credential-stuffing attacks elsewhere.",
    priority: "Essential",
  },
  {
    id: "storage",
    title: "Rely on services that use slow salted password hashing",
    detail: "Server-side salted KDFs limit attacker guessing speed even if a credential database leaks.",
    priority: "Recommended",
  },
  {
    id: "mfa",
    title: "Enable multi-factor authentication (MFA / passkeys)",
    detail: "Adds a second independent factor so a compromised password alone does not grant access.",
    priority: "Essential",
  },
];

export type RiskBand = "Low" | "Moderate" | "High" | "Critical";

export interface RiskAssessment {
  readonly category: AccountCategory;
  readonly categoryLabel: string;
  readonly asset: string;
  readonly threat: string;
  readonly vulnerability: string;
  readonly likelihood: 1 | 2 | 3 | 4 | 5;
  readonly likelihoodLabel: string;
  readonly impact: 1 | 2 | 3 | 4 | 5;
  readonly impactLabel: string;
  readonly riskScore: number; // 1..25
  readonly riskBand: RiskBand;
  readonly analyzerScore: number;
  readonly controls: readonly RiskControl[];
  readonly disclaimer: string;
}

const LIKELIHOOD_LABELS: Readonly<Record<1 | 2 | 3 | 4 | 5, string>> = {
  1: "Very Low (1 / 5)",
  2: "Low (2 / 5)",
  3: "Moderate (3 / 5)",
  4: "High (4 / 5)",
  5: "Very High (5 / 5)",
};

export function likelihoodFromScore(score: number, hasCriticalFinding: boolean): 1 | 2 | 3 | 4 | 5 {
  if (hasCriticalFinding || !Number.isFinite(score) || score < 20) return 5;
  if (score < 40) return 4;
  if (score < 60) return 3;
  if (score < 80) return 2;
  return 1;
}

export function riskBandFromScore(riskScore: number): RiskBand {
  if (!Number.isFinite(riskScore)) return "Critical";
  if (riskScore >= 16) return "Critical";
  if (riskScore >= 10) return "High";
  if (riskScore >= 5) return "Moderate";
  return "Low";
}

export function assessRisk(password: string, category: AccountCategory): RiskAssessment {
  const cat = ACCOUNT_CATEGORIES[category];
  const report = analyze(password);
  const hasCritical = report.findings.some((f) => f.severity === "critical");
  const likelihood = password.length === 0 ? 5 : likelihoodFromScore(report.score, hasCritical);
  const impact = cat.impact;
  const riskScore = likelihood * impact;
  const vulnerability =
    password.length === 0
      ? "No credential evaluated yet (empty input treated as maximum exposure for demonstration)."
      : report.findings.length > 0
        ? report.findings.map((f) => f.explanation).slice(0, 2).join(" ")
        : report.score >= 80
          ? "No predictable patterns or common-list matches detected by the local analyzer."
          : "Moderate length or limited character variety reduces brute-force margin.";

  const prioritizedIds: string[] = [];
  if (password.length === 0 || report.entropy.length < 14) prioritizedIds.push("length");
  if (password.length === 0 || report.findings.length > 0) prioritizedIds.push("patterns");
  const orderedControls = [
    ...prioritizedIds.map((id) => RECOMMENDED_CONTROLS.find((c) => c.id === id)!).filter(Boolean),
    ...RECOMMENDED_CONTROLS.filter((c) => !prioritizedIds.includes(c.id)),
  ];

  return {
    category,
    categoryLabel: cat.label,
    asset: cat.asset,
    threat: "Unauthorized attacker executing dictionary, pattern, credential-stuffing, or brute-force attacks.",
    vulnerability,
    likelihood,
    likelihoodLabel: LIKELIHOOD_LABELS[likelihood],
    impact,
    impactLabel: cat.impactLabel,
    riskScore,
    riskBand: riskBandFromScore(riskScore),
    analyzerScore: report.score,
    controls: orderedControls,
    disclaimer:
      "Educational risk model: illustrates Risk = Likelihood x Impact using local analyzer strength and account sensitivity. Formal organizational assessments also evaluate MFA, rate limiting, breach exposure, and threat telemetry.",
  };
}

export interface RiskComparison {
  readonly before: RiskAssessment;
  readonly after: RiskAssessment;
  readonly delta: number;
  readonly reductionPercent: number;
}

export function compareRiskReduction(
  currentPassword: string,
  improvedPassword: string,
  category: AccountCategory,
): RiskComparison {
  const before = assessRisk(currentPassword, category);
  const after = assessRisk(improvedPassword, category);
  const delta = before.riskScore - after.riskScore;
  const reductionPercent = before.riskScore > 0 ? Math.max(0, Math.round((delta / before.riskScore) * 100)) : 0;
  return { before, after, delta, reductionPercent };
}

