import { useState, type KeyboardEvent } from "react";
import { ArrowRightIcon } from "../../components/ui/Icons";

type Group = "all" | "course" | "original" | "beyond";

interface ConceptDoc {
  readonly id: string;
  readonly group: Exclude<Group, "all">;
  readonly name: string;
  readonly classification: string;
  readonly purpose: string;
  readonly input: string;
  readonly process: string;
  readonly output: string;
  readonly formula: string;
  readonly complexity: string;
  readonly implementation: string;
  readonly screenId: string;
  readonly screenLabel: string;
  readonly whyUsed: string;
}

const CONCEPTS: readonly ConceptDoc[] = [
  {
    id: "sha256",
    group: "course",
    name: "SHA-256",
    classification: "A. Course Concept — Cryptographic Hash Algorithm",
    purpose: "Demonstrate one-way fixed-length password fingerprinting and the avalanche effect.",
    input: "UTF-8 byte sequence of arbitrary length.",
    process: "64 rounds of bitwise mixing, rotations, and modular additions (FIPS 180-4 via Web Crypto).",
    output: "256-bit (64 hexadecimal digit) digest.",
    formula: "H(m) -> {0,1}^256",
    complexity: "O(n) in input byte length n.",
    implementation: "packages/core/src/crypto/index.ts (sha256Hex, bitDifference)",
    screenId: "analyzer",
    screenLabel: "Analyzer & Storage Lab",
    whyUsed: "Proves deterministic fixed-length output and ~50% bit flip on 1-character change, while highlighting why fast hashing alone is insufficient for password storage.",
  },
  {
    id: "salting",
    group: "course",
    name: "Cryptographic Salting",
    classification: "A. Course Concept — Password-Storage Security Technique",
    purpose: "Prevent identical passwords from sharing identical digests and defeat precomputed rainbow tables.",
    input: "Password + 128-bit CSPRNG random salt.",
    process: "Prepends unique per-user salt to password before hashing.",
    output: "Distinct stored hash per user even for identical passwords.",
    formula: "Digest = H(salt || password)",
    complexity: "O(1) salt generation + O(n) hash.",
    implementation: "packages/core/src/crypto/index.ts (generateSalt, sha256Salted)",
    screenId: "storage",
    screenLabel: "Storage Lab",
    whyUsed: "Demonstrates clearly in the leaked database table why Alice and Bob get unrelated records.",
  },
  {
    id: "aes-gcm",
    group: "course",
    name: "AES-GCM vs. Base64 Encoding",
    classification: "A. Course Concept — Authenticated Encryption vs. Encoding",
    purpose: "Contrast reversible Base64 encoding (no key) against authenticated AES-256-GCM encryption (secret key + integrity tag).",
    input: "Plaintext + 256-bit secret key + fresh 96-bit IV (for AES-GCM).",
    process: "Base64 maps 6-bit groups to ASCII; AES-GCM encrypts blocks and computes a GMAC authentication tag.",
    output: "Base64 string (anyone decodes) vs. authenticated ciphertext (fails closed if key is wrong or tampered).",
    formula: "E_k(IV, P) -> (C, Tag)",
    complexity: "O(n) in plaintext length.",
    implementation: "packages/core/src/crypto/index.ts (base64Encode, aesGcmEncrypt, aesGcmDecrypt)",
    screenId: "storage",
    screenLabel: "Storage Lab",
    whyUsed: "Eliminates the common misconception that Base64 provides confidentiality.",
  },
  {
    id: "dictionary",
    group: "course",
    name: "Dictionary Attack",
    classification: "A. Course Concept — Password Attack Technique",
    purpose: "Show how attackers test known common passwords and simple variants before brute force.",
    input: "Bundled 1,000-entry common password list + capitalization/leet/suffix rules.",
    process: "Iterates candidate list in a bounded Web Worker and tests Set membership / equality.",
    output: "Attempt count and match status.",
    formula: "Attempts <= |D| (bounded at 5,000)",
    complexity: "O(1) Set lookup per check; O(|D|) bounded scan.",
    implementation: "packages/core/src/attacks/index.ts (runDictionaryAttack)",
    screenId: "attacks",
    screenLabel: "Attack Simulator",
    whyUsed: "Demonstrates why Password1! and P@ssw0rd fall almost instantly.",
  },
  {
    id: "bruteforce",
    group: "course",
    name: "Brute-Force Search",
    classification: "A. Course Concept — Exhaustive Search Algorithm",
    purpose: "Demonstrate exponential search-space growth as password length L and alphabet N increase.",
    input: "Restricted character set of size N and target length L.",
    process: "Odometer enumerator generates every combination sequentially up to a safe browser cap.",
    output: "Attempt count and exact N^L search space.",
    formula: "Search Space = N^L",
    complexity: "O(N^L) worst-case exhaustive time.",
    implementation: "packages/core/src/attacks/index.ts (runBruteForceAttack, computeSearchSpace)",
    screenId: "attacks",
    screenLabel: "Attack Simulator",
    whyUsed: "Visually connects combination lock dials to exponential N^L math.",
  },
  {
    id: "entropy",
    group: "course",
    name: "Theoretical Entropy",
    classification: "A. Course Concept — Mathematical Security Measure",
    purpose: "Quantify theoretical uniform search-space size in bits.",
    input: "Password length L and inferred character-set size N.",
    process: "Computes bits assuming independent uniform random selection.",
    output: "Entropy estimate H in bits.",
    formula: "H = L x log2(N)",
    complexity: "O(L) to inspect characters.",
    implementation: "packages/core/src/rules/analyzer.ts (entropy, charsetSize)",
    screenId: "analyzer",
    screenLabel: "Analyzer",
    whyUsed: "Paired directly against practical pattern detection so users see why H alone overrates Password1! and famous phrases.",
  },
  {
    id: "risk",
    group: "course",
    name: "Risk Assessment Model",
    classification: "A. Course Concept — Information Security Risk Management",
    purpose: "Map credential weakness and account sensitivity to actionable risk.",
    input: "Analyzer likelihood (1–5) + Account category impact (1–5).",
    process: "Multiplies Likelihood x Impact and plots onto a 5x5 matrix.",
    output: "Risk score (1–25), Risk Band, and Before/After risk reduction.",
    formula: "Risk = Likelihood x Impact",
    complexity: "O(1) matrix calculation.",
    implementation: "packages/core/src/risk/index.ts (assessRisk, compareRiskReduction)",
    screenId: "risk",
    screenLabel: "Risk Assessment",
    whyUsed: "Connects technical password strength to real-world consequences across banking, email, and social accounts.",
  },
  {
    id: "rules",
    group: "original",
    name: "Rule-Based Pattern Detection & Scoring",
    classification: "B. Original Implementation Logic (Not a Cryptographic Algorithm)",
    purpose: "Catch human predictability that theoretical H = L x log2(N) misses.",
    input: "Password string.",
    process: "Runs custom detectors for repeats, ordered sequences, keyboard row walks, years, leetspeak normalization, blocklist variants, and DP word segmentation over EFF words.",
    output: "Highlighted spans, practical score (0–100), and 4 station statuses.",
    formula: "Practical bits = (L - |covered|) x log2(N) + 6 x findings",
    complexity: "O(L^2) DP word segmentation; O(L) linear pattern scans.",
    implementation: "packages/core/src/rules/analyzer.ts (analyze, findDictionaryWords, findKeyboardWalks)",
    screenId: "inspection",
    screenLabel: "Analyzer & Inspection",
    whyUsed: "Transparent, original, inspectable logic—zero black-box third-party estimators.",
  },
  {
    id: "pbkdf2",
    group: "beyond",
    name: "PBKDF2-HMAC-SHA256",
    classification: "C. Additional Concept Beyond Syllabus — Key Derivation Function",
    purpose: "Demonstrate key stretching: making each password guess computationally expensive.",
    input: "Password + random salt + iteration count.",
    process: "Applies iterated HMAC-SHA256 via Web Crypto deriveBits.",
    output: "Derived 256-bit verifier.",
    formula: "DK = PBKDF2(HMAC-SHA256, P, salt, c)",
    complexity: "O(c) sequential iterations.",
    implementation: "packages/core/src/crypto/index.ts (pbkdf2Hex)",
    screenId: "storage",
    screenLabel: "Storage Lab",
    whyUsed: "Bridges educational salted SHA-256 to how real systems slow down brute-force attackers.",
  },
  {
    id: "csprng",
    group: "beyond",
    name: "CSPRNG Rejection Sampling",
    classification: "C. Additional Concept Beyond Syllabus — Unbiased Random Generation",
    purpose: "Generate passwords and EFF passphrases without modulo bias.",
    input: "crypto.getRandomValues() uniform bytes/16-bit integers.",
    process: "Rejects samples >= floor(2^k / size) * size before taking mod size.",
    output: "Uniform random characters or 7,776-word EFF passphrases.",
    formula: "P(x_i) = 1 / size exactly",
    complexity: "O(L) expected constant-time per symbol.",
    implementation: "packages/core/src/generate.ts (secureRandomIndex, generatePassword)",
    screenId: "improve",
    screenLabel: "Password Improvement",
    whyUsed: "Eliminates predictable non-cryptographic PRNGs and modulo skew in password generation.",
  },
];

export function AlgorithmsScreen({ onNavigate }: { onNavigate: (screenId: string) => void }) {
  const [group, setGroup] = useState<Group>("all");
  const [selectedId, setSelectedId] = useState<string>(CONCEPTS[0]!.id);
  const visible = group === "all" ? CONCEPTS : CONCEPTS.filter((c) => c.group === group);
  const active = visible.find((c) => c.id === selectedId) ?? visible[0]!;
  const counts: Record<Group, number> = {
    all: CONCEPTS.length,
    course: CONCEPTS.filter((c) => c.group === "course").length,
    original: CONCEPTS.filter((c) => c.group === "original").length,
    beyond: CONCEPTS.filter((c) => c.group === "beyond").length,
  };

  const onListKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key) || visible.length === 0) return;
    e.preventDefault();
    const cur = Math.max(0, visible.findIndex((c) => c.id === active.id));
    const n =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? visible.length - 1
          : (cur + (e.key === "ArrowDown" ? 1 : -1) + visible.length) % visible.length;
    const next = visible[n];
    if (!next) return;
    setSelectedId(next.id);
    requestAnimationFrame(() => e.currentTarget.querySelectorAll<HTMLElement>("[role=option]")[n]?.focus());
  };

  return (
    <section aria-labelledby="h-algo" className="cockpit">
      <div className="cockpit-panel">
        <div className="cockpit-body">
          <div>
            <span className="eyebrow">Academic Reference · Section 9</span>
            <h1 id="h-algo">Algorithms &amp; Concepts</h1>
            <p className="lead">Course concepts vs. our rule logic vs. beyond-syllabus techniques.</p>
          </div>

          <div className="segmented" role="group" aria-label="Filter concepts">
            {(
              [
                ["all", "All"],
                ["course", "Course"],
                ["original", "Ours"],
                ["beyond", "Extra"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-label={label}
                aria-pressed={group === id}
                className={group === id ? "on" : undefined}
                onClick={() => setGroup(id)}
              >
                {label} <span aria-hidden="true" style={{ opacity: 0.7 }}>({counts[id]})</span>
              </button>
            ))}
          </div>

          <div className="inspect-list" role="listbox" aria-label="Algorithm list" onKeyDown={onListKey}>
            {visible.map((c) => (
              <button
                key={c.id}
                type="button"
                role="option"
                aria-selected={active.id === c.id}
                tabIndex={active.id === c.id ? 0 : -1}
                className="inspect-item"
                onClick={() => setSelectedId(c.id)}
              >
                <div style={{ display: "flex", justifyContent: "space-between", width: "100%", alignItems: "center" }}>
                  <strong style={{ fontSize: "0.86rem" }}>{c.name}</strong>
                  <span className="tag">
                    {c.group === "course" ? "Course" : c.group === "original" ? "Original" : "Beyond"}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="cockpit-stage" style={{ padding: "28px 32px", justifyContent: "flex-start", overflowY: "auto" }}>
        <article className="cockpit-body" style={{ maxWidth: 680, margin: "0 auto", gap: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 10 }}>
            <div>
              <span className="eyebrow">{active.classification}</span>
              <h2 style={{ fontSize: "1.6rem" }}>{active.name}</h2>
            </div>
            <button type="button" className="primary" onClick={() => onNavigate(active.screenId)}>
              Open {active.screenLabel} <ArrowRightIcon />
            </button>
          </div>

          <p style={{ margin: 0, fontSize: "1rem", color: "var(--text-muted)" }}>{active.purpose}</p>

          <ol className="pipeline">
            <li><b>1. Input</b><span>{active.input}</span></li>
            <li><b>2. Process</b><span>{active.process}</span></li>
            <li><b>3. Output</b><span>{active.output}</span></li>
          </ol>

          <dl className="facts">
            <div><dt>Formula / Model</dt><dd className="mono" style={{ fontSize: "0.88rem" }}>{active.formula}</dd></div>
            <div><dt>Time Complexity</dt><dd style={{ fontSize: "0.88rem" }}>{active.complexity}</dd></div>
          </dl>

          <div className="card-subtle" style={{ display: "grid", gap: 6 }}>
            <div style={{ fontSize: "0.84rem" }}><strong>Implementation:</strong> <code className="mono">{active.implementation}</code></div>
            <div style={{ fontSize: "0.84rem", color: "var(--text-muted)" }}><strong>Viva rationale:</strong> {active.whyUsed}</div>
          </div>
        </article>
      </div>
    </section>
  );
}
