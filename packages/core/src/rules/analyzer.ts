/**
 * Original rule-based password analyzer (NOT a cryptographic algorithm).
 * Pure functions, no I/O, no storage, no logging. Findings may carry the
 * matched substring because the UI highlights it in memory only.
 */
import { COMMON_PASSWORDS_1000 } from "../blocklist/data.js";
import { EFF_LARGE_WORDLIST } from "../wordlist.js";

export type Severity = "critical" | "high" | "medium" | "info";
export type RepairKind =
  | "replace-common"
  | "extend-length"
  | "add-variety"
  | "break-repeat"
  | "break-sequence"
  | "replace-walk"
  | "remove-year"
  | "randomize-words";

export interface Finding {
  readonly id: string;
  readonly severity: Severity;
  readonly match: string;
  readonly start: number;
  readonly explanation: string;
  readonly fix: string;
  readonly attackerAdvantage: string;
  readonly repairKind: RepairKind;
}

export interface Entropy {
  readonly length: number;
  readonly charsetSize: number;
  readonly bits: number; // H = L * log2(N), theoretical only
}

export type StationId = "length" | "variety" | "common" | "patterns";
export type StationStatus = "pass" | "warn" | "fail";

export interface AnalysisStation {
  readonly id: StationId;
  readonly title: string;
  readonly status: StationStatus;
  readonly metric: string;
  readonly summary: string;
}

export interface Report {
  readonly entropy: Entropy;
  readonly practicalBits: number;
  readonly searchSpaceLabel: string;
  readonly findings: readonly Finding[];
  readonly stations: readonly AnalysisStation[];
  readonly score: number; // 0..100
  readonly label: "very weak" | "weak" | "fair" | "strong" | "very strong";
}

const COMMON = new Set(COMMON_PASSWORDS_1000.map((w) => w.toLowerCase()));
const EXTRA_WORDS = [
  "correct", "horse", "battery", "staple", "password", "secret", "admin",
  "welcome", "dragon", "monkey", "shadow", "master", "sunshine", "football",
  "baseball", "princess", "trust", "letmein", "qwerty", "love", "hello",
];
const WORD_SET = new Set<string>([
  ...EFF_LARGE_WORDLIST.filter((w) => w.length >= 4),
  ...EXTRA_WORDS,
]);
const PASSPHRASE_WORDS = new Set<string>(EFF_LARGE_WORDLIST);
const FAMOUS_PHRASES = new Set(["correcthorsebatterystaple", "correct-horse-battery-staple"]);

const LEET: Readonly<Record<string, string>> = {
  "@": "a", "4": "a", "3": "e", "1": "i", "!": "i", "0": "o", "$": "s", "5": "s", "7": "t",
};
const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm", "1234567890", "1qaz", "2wsx", "3edc", "4rfv", "qazwsx"];

export function charsetSize(pw: string): number {
  let n = 0;
  if (/[a-z]/.test(pw)) n += 26;
  if (/[A-Z]/.test(pw)) n += 26;
  if (/[0-9]/.test(pw)) n += 10;
  if (/[ -/:-@[-`{-~]/.test(pw)) n += 33; // printable ASCII symbols and space
  if (/[^\x20-\x7e]/.test(pw)) n += 64; // assumption: other Unicode adds 64
  return n;
}

export function formatSearchSpace(n: number, l: number): string {
  if (n <= 0 || l <= 0) return "0";
  const log10 = l * Math.log10(n);
  if (log10 < 6) {
    return (n ** l).toLocaleString("en-US");
  }
  const exp = Math.floor(log10);
  const mantissa = 10 ** (log10 - exp);
  return `${mantissa.toFixed(2)} x 10^${exp}`;
}

export function entropy(pw: string): Entropy {
  const length = Array.from(pw).length;
  const n = charsetSize(pw);
  return { length, charsetSize: n, bits: n > 1 ? length * Math.log2(n) : 0 };
}

export function normalizeLeet(pw: string): string {
  return Array.from(pw.toLowerCase()).map((c) => LEET[c] ?? c).join("");
}

function mk(
  id: string,
  severity: Severity,
  match: string,
  start: number,
  explanation: string,
  fix: string,
  attackerAdvantage: string,
  repairKind: RepairKind,
): Finding {
  return { id, severity, match, start, explanation, fix, attackerAdvantage, repairKind };
}

export function findRepeats(pw: string): Finding[] {
  const out: Finding[] = [];
  for (const m of pw.matchAll(/(.)\1{2,}/gu)) {
    out.push(
      mk(
        "repeat",
        "medium",
        m[0],
        m.index ?? 0,
        "Repeated characters add length without adding unpredictability.",
        "Replace the repeated run with varied characters.",
        "Rule-based attackers collapse repeated runs (like 'aaaa') into a single guess template.",
        "break-repeat",
      ),
    );
  }
  for (const m of pw.matchAll(/(.{2,4})\1+/gu)) {
    if (!/^(.)\1+$/u.test(m[0])) {
      out.push(
        mk(
          "repeat-block",
          "medium",
          m[0],
          m.index ?? 0,
          "A repeated multi-character block is guessed as one unit.",
          "Avoid repeating the same syllable or pattern.",
          "Repeating chunks shrink the effective length by the repetition factor.",
          "break-repeat",
        ),
      );
    }
  }
  return out;
}

export function findSequences(pw: string): Finding[] {
  const out: Finding[] = [];
  const s = pw.toLowerCase();
  let i = 0;
  while (i < s.length - 2) {
    const d = s.charCodeAt(i + 1) - s.charCodeAt(i);
    let j = i + 1;
    if ((d === 1 || d === -1) && /[a-z0-9]/.test(s[i]!)) {
      while (j + 1 < s.length && s.charCodeAt(j + 1) - s.charCodeAt(j) === d && /[a-z0-9]/.test(s[j + 1]!)) j++;
      if (j - i + 1 >= 3) {
        out.push(
          mk(
            "sequence",
            "medium",
            pw.slice(i, j + 1),
            i,
            "Consecutive characters follow a predictable alphabetical or numeric order.",
            "Break the sequence with unrelated characters.",
            "Ordered runs like '1234' or 'abcd' sit at the top of pattern-attack dictionaries.",
            "break-sequence",
          ),
        );
        i = j + 1;
        continue;
      }
    }
    i++;
  }
  return out;
}

export function findKeyboardWalks(pw: string): Finding[] {
  const out: Finding[] = [];
  const s = pw.toLowerCase();
  for (const row of ROWS) {
    for (const r of [row, [...row].reverse().join("")]) {
      for (let i = 0; i + 4 <= s.length; i++) {
        let len = 0;
        while (i + len < s.length && r.includes(s.slice(i, i + len + 1))) len++;
        if (len >= 4) {
          out.push(
            mk(
              "keyboard",
              "high",
              pw.slice(i, i + len),
              i,
              "Neighbouring keys along a keyboard row are among the first patterns attackers try.",
              "Avoid sliding across adjacent keyboard keys.",
              "Keyboard walks cover very few choices (~100 spatial paths) instead of N^L random guesses.",
              "replace-walk",
            ),
          );
          i += len - 1;
        }
      }
    }
  }
  return out;
}

export function findYears(pw: string): Finding[] {
  return [...pw.matchAll(/(?<!\d)(19|20)\d{2}(?!\d)/g)].map((m) =>
    mk(
      "year",
      "medium",
      m[0],
      m.index ?? 0,
      "Calendar and birth years (1900–2099) are cheap to guess.",
      "Remove predictable years and use random digits or words instead.",
      "Adding a 4-digit year adds roughly 7 bits (under 150 likely years), not 13.3 random bits.",
      "remove-year",
    ),
  );
}

export function findCommon(pw: string): Finding[] {
  const out: Finding[] = [];
  const lower = pw.toLowerCase();
  const norm = normalizeLeet(pw);
  if (COMMON.has(lower)) {
    out.push(
      mk(
        "common",
        "critical",
        pw,
        0,
        "This exact password appears in the bundled common-password list.",
        "Replace it completely with a newly generated password or passphrase.",
        "A dictionary attack finds this in under 1,000 guesses—practically instant.",
        "replace-common",
      ),
    );
    return out;
  }
  const body = lower.replace(/^[^a-z]+|[^a-z]+$/gu, ""); // drop leading or trailing numeric/symbol runs like ! or 123 or 2024
  const variants = [norm, normalizeLeet(body), body];
  if (variants.some((v) => v.length >= 4 && COMMON.has(v))) {
    out.push(
      mk(
        norm !== lower ? "leet-common" : "common-variant",
        "critical",
        pw,
        0,
        "A common password with character substitutions (@, 0, 1) or a short suffix is still guessed immediately.",
        "Substitutions and trailing digits/symbols do not defeat rule-based dictionary attacks.",
        "Standard cracking rules apply @->a, 0->o, 1->i and append 123/! automatically.",
        "replace-common",
      ),
    );
    return out;
  }
  for (const w of COMMON) {
    if (w.length >= 5 && norm.includes(w)) {
      out.push(
        mk(
          "common-part",
          "high",
          pw.slice(norm.indexOf(w), norm.indexOf(w) + w.length),
          norm.indexOf(w),
          `Contains the common password root "${w}".`,
          "Do not build passwords around common words.",
          "Attackers combine common roots with prefix/suffix rules instead of brute-forcing every letter.",
          "replace-common",
        ),
      );
      break;
    }
  }
  return out;
}

/**
 * Segment an alphabetic run into dictionary words of length >= 4 using dynamic programming.
 */
function segmentWords(alpha: string): string[] {
  const n = alpha.length;
  const dp: (string[] | null)[] = Array(n + 1).fill(null);
  dp[0] = [];
  for (let i = 0; i < n; i++) {
    if (!dp[i]) continue;
    for (let len = 4; len <= Math.min(12, n - i); len++) {
      const sub = alpha.slice(i, i + len);
      if (WORD_SET.has(sub)) {
        const candidate = [...dp[i]!, sub];
        if (!dp[i + len] || candidate.length < dp[i + len]!.length) {
          dp[i + len] = candidate;
        }
      }
    }
  }
  return dp[n] ?? [];
}

export function findDictionaryWords(pw: string): { findings: Finding[]; separatedWordCount: number } {
  const lower = pw.toLowerCase();
  if (FAMOUS_PHRASES.has(lower)) {
    return {
      separatedWordCount: 0,
      findings: [
        mk(
          "famous-phrase",
          "critical",
          pw,
          0,
          "Matches a famous example passphrase ('correct horse battery staple') documented across security textbooks.",
          "Generate a fresh random passphrase with CSPRNG rather than copying a well-known example.",
          "Even though H = L x log2(N) reads over 100 bits, famous passphrases appear in breach and meme dictionaries.",
          "randomize-words",
        ),
      ],
    };
  }

  // Check hyphen/space/underscore separated passphrases (e.g. generated EFF passphrases)
  const parts = lower.split(/[-_\s.]+/).filter(Boolean);
  if (parts.length >= 4 && parts.every((p) => p.length >= 3 && (PASSPHRASE_WORDS.has(p) || WORD_SET.has(p)))) {
    return { separatedWordCount: parts.length, findings: [] };
  }

  // Check concatenated alphabetic runs (e.g. "correcthorse" or "sunshinedragon")
  const findings: Finding[] = [];
  for (const m of lower.matchAll(/[a-z]{8,}/g)) {
    const run = m[0];
    const words = segmentWords(run);
    if (words.length >= 2) {
      findings.push(
        mk(
          "dictionary-words",
          words.length <= 3 ? "high" : "medium",
          pw.slice(m.index ?? 0, (m.index ?? 0) + run.length),
          m.index ?? 0,
          `Concatenated dictionary words (${words.join(" + ")}) reduce the true search space from characters to words.`,
          "Use at least 5–6 randomly chosen passphrase words with separators, or a random character string.",
          `An attacker searching a wordlist checks ~7,776^${words.length} word combinations instead of 26^${run.length} random characters.`,
          "randomize-words",
        ),
      );
    }
  }
  return { findings, separatedWordCount: 0 };
}

function buildStations(pw: string, e: Entropy, findings: readonly Finding[], separatedWordCount: number): AnalysisStation[] {
  const classes = [
    /[a-z]/.test(pw) ? "lower" : null,
    /[A-Z]/.test(pw) ? "upper" : null,
    /[0-9]/.test(pw) ? "digits" : null,
    /[^a-zA-Z0-9]/.test(pw) ? "symbols" : null,
  ].filter(Boolean) as string[];

  const lengthStatus: StationStatus = e.length >= 14 ? "pass" : e.length >= 10 ? "warn" : "fail";
  const varietyStatus: StationStatus =
    separatedWordCount >= 5 ? "pass" : classes.length >= 3 && e.charsetSize >= 62 ? "pass" : classes.length >= 2 ? "warn" : "fail";
  const commonHits = findings.filter((f) => ["common", "leet-common", "common-variant", "common-part", "famous-phrase"].includes(f.id));
  const commonStatus: StationStatus = commonHits.some((f) => f.severity === "critical")
    ? "fail"
    : commonHits.length > 0
      ? "warn"
      : "pass";
  const patternHits = findings.filter((f) => ["repeat", "repeat-block", "sequence", "keyboard", "year", "dictionary-words"].includes(f.id));
  const patternStatus: StationStatus = patternHits.some((f) => f.severity === "high")
    ? "fail"
    : patternHits.length > 0
      ? "warn"
      : "pass";

  return [
    {
      id: "length",
      title: "Length",
      status: lengthStatus,
      metric: `${e.length} chars`,
      summary: e.length >= 14 ? "Meets 14+ character benchmark." : e.length >= 10 ? "Usable, though 14+ characters is safer." : "Too short; search space is small.",
    },
    {
      id: "variety",
      title: "Character variety",
      status: varietyStatus,
      metric: `N = ${e.charsetSize}`,
      summary: separatedWordCount >= 5
        ? `${separatedWordCount}-word passphrase; strength comes from word count.`
        : classes.length > 0
          ? `Uses ${classes.join(", ")}.`
          : "No character classes detected.",
    },
    {
      id: "common",
      title: "Common passwords",
      status: commonStatus,
      metric: commonHits.length === 0 ? "Clear" : `${commonHits.length} match`,
      summary: commonHits.length === 0 ? "Not in the bundled 1,000-password blocklist." : "Matches a known common password or variant.",
    },
    {
      id: "patterns",
      title: "Pattern detection",
      status: patternStatus,
      metric: patternHits.length === 0 ? "Clear" : `${patternHits.length} found`,
      summary: patternHits.length === 0 ? "No repeats, sequences, walks, or word chains." : "Predictable structure reduces real-world resistance.",
    },
  ];
}

export function analyze(pw: string): Report {
  const e = entropy(pw);
  const { findings: wordFindings, separatedWordCount } = findDictionaryWords(pw);
  const isEffPassphrase = separatedWordCount >= 4;
  let dupWord = "";
  let dupStart = 0;
  if (isEffPassphrase) {
    const seenWords = new Set<string>();
    for (const m of pw.toLowerCase().matchAll(/[^-_\s.]+/g)) {
      const part = m[0];
      if (seenWords.has(part)) {
        dupWord = part;
        dupStart = m.index ?? 0;
        break;
      }
      seenWords.add(part);
    }
  }
  const hasRepeatedWord = dupWord.length > 0;
  const findings = isEffPassphrase
    ? [
        ...(hasRepeatedWord
          ? [
              mk(
                "repeat-block",
                "medium",
                pw.slice(dupStart, dupStart + dupWord.length) || dupWord,
                dupStart,
                "A passphrase word appears more than once.",
                "Choose distinct random words.",
                "Repeated words slightly reduce effective phrase diversity.",
                "break-repeat",
              ),
            ]
          : []),
        ...wordFindings,
      ]
    : [
        ...findCommon(pw),
        ...findKeyboardWalks(pw),
        ...findSequences(pw),
        ...findRepeats(pw),
        ...findYears(pw),
        ...wordFindings,
      ];

  // Practical estimate: characters inside a detected pattern are replaced by a flat 6 bits per pattern,
  // capped by the number of distinct 3-char spans covered so overlapping findings don't inflate bits.
  const covered = new Set<number>();
  for (const f of findings) {
    for (let k = 0; k < f.match.length; k++) covered.add(f.start + k);
  }
  const free = Math.max(0, e.length - covered.size);
  const patternCredit = findings.length > 0 ? 6 * Math.min(findings.length, Math.max(1, Math.ceil(covered.size / 3))) : 0;
  let practicalBits = free * Math.log2(Math.max(e.charsetSize, 2)) + patternCredit;
  if (separatedWordCount >= 4 && findings.length === 0) {
    practicalBits = separatedWordCount * Math.log2(EFF_LARGE_WORDLIST.length);
  }

  let score = (Math.min(practicalBits, 80) / 80) * 100;
  if (e.length < 8) score = Math.min(score, 25);
  if (findings.some((f) => f.severity === "critical")) score = Math.min(score, 5);
  if (findings.some((f) => f.id === "dictionary-words") && !findings.some((f) => f.severity === "critical")) {
    score = Math.min(score, 48);
  }
  score = Math.max(0, Math.min(100, Math.round(score)));
  const label = score < 20 ? "very weak" : score < 40 ? "weak" : score < 60 ? "fair" : score < 80 ? "strong" : "very strong";
  const stations = buildStations(pw, e, findings, separatedWordCount);

  return {
    entropy: e,
    practicalBits,
    searchSpaceLabel: formatSearchSpace(e.charsetSize, e.length),
    findings,
    stations,
    score,
    label,
  };
}
