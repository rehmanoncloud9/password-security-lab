/**
 * Original rule based password analyzer (NOT a cryptographic algorithm).
 * Pure functions, no I/O, no storage, no logging. Findings may carry the
 * matched substring because the UI highlights it in memory only.
 */
import { COMMON_PASSWORDS_1000 } from "../blocklist/data.js";

export type Severity = "critical" | "high" | "medium" | "info";
export interface Finding {
  readonly id: string;
  readonly severity: Severity;
  readonly match: string;
  readonly start: number;
  readonly explanation: string;
  readonly fix: string;
}
export interface Entropy {
  readonly length: number;
  readonly charsetSize: number;
  readonly bits: number; // H = L * log2(N), theoretical only
}
export interface Report {
  readonly entropy: Entropy;
  readonly findings: readonly Finding[];
  readonly score: number; // 0..100
  readonly label: "very weak" | "weak" | "fair" | "strong" | "very strong";
}

const COMMON = new Set(COMMON_PASSWORDS_1000.map((w) => w.toLowerCase()));
const LEET: Readonly<Record<string, string>> = {
  "@": "a", "4": "a", "3": "e", "1": "i", "!": "i", "0": "o", "$": "s", "5": "s", "7": "t",
};
const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm", "1234567890"];

export function charsetSize(pw: string): number {
  let n = 0;
  if (/[a-z]/.test(pw)) n += 26;
  if (/[A-Z]/.test(pw)) n += 26;
  if (/[0-9]/.test(pw)) n += 10;
  if (/[ -/:-@[-`{-~]/.test(pw)) n += 33; // printable ASCII symbols and space
  if (/[^\x20-\x7e]/.test(pw)) n += 64; // assumption: other Unicode adds 64
  return n;
}

export function entropy(pw: string): Entropy {
  const length = Array.from(pw).length;
  const n = charsetSize(pw);
  return { length, charsetSize: n, bits: n > 1 ? length * Math.log2(n) : 0 };
}

export function normalizeLeet(pw: string): string {
  return Array.from(pw.toLowerCase()).map((c) => LEET[c] ?? c).join("");
}

function mk(id: string, severity: Severity, match: string, start: number, explanation: string, fix: string): Finding {
  return { id, severity, match, start, explanation, fix };
}

export function findRepeats(pw: string): Finding[] {
  const out: Finding[] = [];
  for (const m of pw.matchAll(/(.)\1{2,}/gu)) {
    out.push(mk("repeat", "medium", m[0], m.index ?? 0, "Repeated characters add length but no surprise.", "Replace the run with different characters."));
  }
  for (const m of pw.matchAll(/(.{2,4})\1+/gu)) {
    if (!/^(.)\1+$/u.test(m[0])) out.push(mk("repeat-block", "medium", m[0], m.index ?? 0, "A repeated block is guessed as one unit.", "Avoid repeating a chunk."));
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
        out.push(mk("sequence", "medium", pw.slice(i, j + 1), i, "Consecutive characters follow a predictable order.", "Break the order with unrelated characters."));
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
          out.push(mk("keyboard", "high", pw.slice(i, i + len), i, "Neighbouring keys are among the first things attackers try.", "Avoid typing along a keyboard row."));
          i += len - 1;
        }
      }
    }
  }
  return out;
}

export function findYears(pw: string): Finding[] {
  return [...pw.matchAll(/(?<!\d)(19|20)\d{2}(?!\d)/g)].map((m) =>
    mk("year", "medium", m[0], m.index ?? 0, "Years are cheap to guess.", "Do not use birth years or recent years."));
}

export function findCommon(pw: string): Finding[] {
  const out: Finding[] = [];
  const lower = pw.toLowerCase();
  const norm = normalizeLeet(pw);
  if (COMMON.has(lower)) {
    out.push(mk("common", "critical", pw, 0, "This exact password is in the common password list.", "Choose something not on any list."));
    return out;
  }
  const body = lower.replace(/[^a-z]+$/u, ""); // drop a numeric or symbol tail like 123 or 1!
  const variants = [norm, normalizeLeet(body), body];
  if (variants.some((v) => v.length >= 4 && COMMON.has(v))) {
    out.push(mk(norm !== lower ? "leet-common" : "common-variant", "critical", pw, 0,
      "A common password with substitutions or a tail added is still guessed early.", "Substitutions like @ for a do not fool attackers."));
    return out;
  }
  for (const w of COMMON) {
    if (w.length >= 5 && norm.includes(w)) {
      out.push(mk("common-part", "high", w, norm.indexOf(w), "A common word is inside your password.", "Do not build on common words."));
      break;
    }
  }
  return out;
}

export function analyze(pw: string): Report {
  const e = entropy(pw);
  const findings = [
    ...findCommon(pw), ...findKeyboardWalks(pw), ...findSequences(pw), ...findRepeats(pw), ...findYears(pw),
  ];
  // Practical estimate: characters inside a detected pattern are replaced by a flat 6 bits per pattern.
  const covered = new Set<number>();
  const spans = findings.filter((f) => f.id !== "common-part" || true);
  for (const f of spans) for (let k = 0; k < f.match.length; k++) covered.add(f.start + k);
  const free = Math.max(0, e.length - covered.size);
  const practical = free * Math.log2(Math.max(e.charsetSize, 2)) + 6 * findings.length;
  let score = Math.min(practical, 80) / 80 * 100;
  if (e.length < 8) score = Math.min(score, 25);
  if (findings.some((f) => f.severity === "critical")) score = Math.min(score, 5);
  score = Math.max(0, Math.min(100, Math.round(score)));
  const label = score < 20 ? "very weak" : score < 40 ? "weak" : score < 60 ? "fair" : score < 80 ? "strong" : "very strong";
  return { entropy: e, findings, score, label };
}
