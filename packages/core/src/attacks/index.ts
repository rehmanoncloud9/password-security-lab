/**
 * Bounded educational password attack simulators (pure TypeScript).
 * All runs are strictly bounded in attempts and operate only on toy targets or
 * local in-memory inputs. Never represents a real-world cracking benchmark.
 */
import { COMMON_PASSWORDS_1000 } from "../blocklist/data.js";

export type AttackMode = "dictionary" | "brute-force" | "pattern";
export type AttackCharset = "digits" | "lowercase" | "lower-digits";

export const ATTACK_CHARSETS: Readonly<Record<AttackCharset, { label: string; chars: string }>> = {
  digits: { label: "Digits only (0–9)", chars: "0123456789" },
  lowercase: { label: "Lowercase (a–z)", chars: "abcdefghijklmnopqrstuvwxyz" },
  "lower-digits": { label: "Lowercase + digits (a–z, 0–9)", chars: "abcdefghijklmnopqrstuvwxyz0123456789" },
};

export interface DemoAttackTarget {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly note: string;
}

export const DEMO_ATTACK_TARGETS: readonly DemoAttackTarget[] = [
  { id: "toy-123456", label: "Toy PIN / Sequence", value: "123456", note: "Top common password and ordered sequence." },
  { id: "toy-leet", label: "Toy Leetspeak", value: "P@ssw0rd", note: "Substitutions that rule-based dictionary attacks test early." },
  { id: "toy-walk", label: "Toy Walk + Year", value: "qwerty2024", note: "Keyboard walk paired with a calendar year." },
  { id: "toy-short", label: "Toy 3-char Brute Force", value: "a7b", note: "Short alphanumeric target inside bounded brute force." },
  { id: "toy-strong", label: "Toy Strong Sample", value: "kT9#vQ2$mZx7!pLw", note: "High-variety 16-char password outside bounded demos." },
];

export const MAX_BRUTE_FORCE_ATTEMPTS = 150_000;
export const MAX_DICTIONARY_ATTEMPTS = 5_000;

export interface AttackProgress {
  readonly attempts: number;
  readonly currentGuess: string;
}

export interface AttackResult {
  readonly mode: AttackMode;
  readonly matched: boolean;
  readonly attempts: number;
  readonly maxAttempts: number;
  readonly elapsedMs: number;
  readonly charsetSize: number;
  readonly targetLength: number;
  readonly searchSpaceExact: string;
  readonly searchSpaceScientific: string;
  readonly capped: boolean;
  readonly sampledGuesses: readonly string[];
  readonly difficultyLabel: "Instant" | "Trivial" | "Bounded Resist" | "Out of Bounds";
  readonly explanation: string;
}

export function estimateCrackingTime(charsetSize: number, length: number, guessesPerSecond: number): string {
  if (!Number.isFinite(charsetSize) || !Number.isFinite(length) || !Number.isFinite(guessesPerSecond) || charsetSize <= 0 || length <= 0 || guessesPerSecond <= 0) {
    return "< 1 ms";
  }
  if (charsetSize === 1) {
    return guessesPerSecond >= 1000 ? "< 1 ms" : `${(1 / guessesPerSecond).toFixed(2)} seconds`;
  }
  // Average exhaustive crack finds target at 50% of N^L search space.
  const log10Sec = length * Math.log10(charsetSize) + Math.log10(0.5) - Math.log10(guessesPerSecond);
  if (log10Sec < -3) return "< 1 ms";
  if (log10Sec < 0) return `${Math.max(1, Math.round(10 ** (log10Sec + 3)))} ms`;

  const SEC_MIN = 60;
  const SEC_HOUR = 3600;
  const SEC_DAY = 86400;
  const SEC_YEAR = 365.25 * SEC_DAY;
  const SEC_CENTURY = 100 * SEC_YEAR;
  const AGE_OF_UNIVERSE_YEARS = 13.8e9;

  if (log10Sec < 12) {
    const sec = 10 ** log10Sec;
    if (sec < SEC_MIN) return `${sec.toFixed(sec < 10 ? 1 : 0)} seconds`;
    if (sec < SEC_HOUR) return `${Math.round(sec / SEC_MIN)} minutes`;
    if (sec < SEC_DAY) return `${Math.round(sec / SEC_HOUR)} hours`;
    if (sec < SEC_YEAR) return `${Math.round(sec / SEC_DAY)} days`;
    const years = sec / SEC_YEAR;
    if (years < 100) return `${Math.round(years)} years`;
    if (years < 10_000) return `${Math.round(years / 100)} centuries`;
  }

  const log10Years = log10Sec - Math.log10(SEC_YEAR);
  if (log10Years > Math.log10(AGE_OF_UNIVERSE_YEARS)) {
    return "> age of universe";
  }
  if (log10Years < 6) {
    return `${Math.round((10 ** log10Years) / 100).toLocaleString("en-US")} centuries`;
  }
  const exp = Math.floor(log10Years);
  const mantissa = 10 ** (log10Years - exp);
  return `${mantissa.toFixed(1)} x 10^${exp} years`;
}

export function computeSearchSpace(n: number, l: number): { exact: string; scientific: string } {
  if (n <= 0 || l <= 0) return { exact: "0", scientific: "0" };
  if (l <= 40) {
    const val = BigInt(n) ** BigInt(l);
    const s = val.toString();
    if (s.length <= 9) return { exact: val.toLocaleString("en-US"), scientific: `${n}^${l}` };
    const mantissa = `${s[0]}.${s.slice(1, 3)}`;
    return { exact: `${mantissa} x 10^${s.length - 1}`, scientific: `${n}^${l}` };
  }
  const log10 = l * Math.log10(n);
  const exp = Math.floor(log10);
  const mantissa = 10 ** (log10 - exp);
  return { exact: `${mantissa.toFixed(2)} x 10^${exp}`, scientific: `${n}^${l}` };
}

function clampAttempts(value: number | undefined, limit: number): number {
  if (value === undefined || !Number.isFinite(value)) return limit;
  return Math.max(0, Math.min(Math.floor(value), limit));
}

function capitalize(s: string): string {
  return s.length ? s[0]!.toUpperCase() + s.slice(1) : s;
}

function toBasicLeet(s: string): string {
  return s.replace(/a/gi, "@").replace(/o/gi, "0").replace(/i/gi, "1").replace(/e/gi, "3").replace(/s/gi, "$");
}

function toVowelLeet(s: string): string {
  return s.replace(/a/gi, "@").replace(/o/gi, "0").replace(/i/gi, "1").replace(/e/gi, "3");
}

function expandDictionaryCandidates(includeVariants: boolean, maxAttempts: number): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const push = (w: string) => {
    if (out.length >= maxAttempts || seen.has(w)) return;
    seen.add(w);
    out.push(w);
  };

  for (const word of COMMON_PASSWORDS_1000) push(word);
  if (includeVariants) {
    const suffixes = ["1", "123", "!", "2024", "2025", "1!"];
    for (const word of COMMON_PASSWORDS_1000.slice(0, 260)) {
      push(capitalize(word));
      push(toVowelLeet(word));
      push(capitalize(toVowelLeet(word)));
      push(toBasicLeet(word));
      push(capitalize(toBasicLeet(word)));
      for (const suf of suffixes) {
        push(word + suf);
        push(capitalize(word) + suf);
      }
    }
  }
  return out;
}

export function runDictionaryAttack(
  target: string,
  options: { includeVariants?: boolean; maxAttempts?: number; onProgress?: (p: AttackProgress) => void } = {},
): AttackResult {
  const start = performance.now();
  const maxAttempts = clampAttempts(options.maxAttempts, MAX_DICTIONARY_ATTEMPTS);
  const candidates = expandDictionaryCandidates(options.includeVariants !== false, maxAttempts);
  const sampled: string[] = [];
  let attempts = 0;
  let matched = false;

  for (const guess of candidates) {
    attempts++;
    if (attempts <= 6 || attempts % 120 === 0) sampled.push(guess);
    if (attempts % 250 === 0) options.onProgress?.({ attempts, currentGuess: guess });
    if (guess === target) {
      matched = true;
      if (sampled[sampled.length - 1] !== "[MATCH]") sampled.push("[MATCH]");
      break;
    }
  }

  const elapsedMs = Math.max(0.1, performance.now() - start);
  const space = candidates.length.toLocaleString("en-US");
  return {
    mode: "dictionary",
    matched,
    attempts,
    maxAttempts,
    elapsedMs,
    charsetSize: candidates.length,
    targetLength: Array.from(target).length,
    searchSpaceExact: space,
    searchSpaceScientific: `${candidates.length} candidates`,
    capped: !matched && attempts >= maxAttempts,
    sampledGuesses: sampled.slice(-8),
    difficultyLabel: matched ? (attempts <= 200 ? "Instant" : "Trivial") : "Bounded Resist",
    explanation: matched
      ? `Matched in ${attempts.toLocaleString("en-US")} dictionary attempts. Attackers test high-frequency words and simple rules before ever trying brute force.`
      : `Not found in this ${attempts.toLocaleString("en-US")}-entry educational dictionary run. Real-world wordlists contain billions of entries, so absence here is not proof of safety.`,
  };
}

export function runPatternAttack(
  target: string,
  options: { onProgress?: (p: AttackProgress) => void } = {},
): AttackResult {
  const start = performance.now();
  const candidates: string[] = [];
  const seen = new Set<string>();
  const add = (g: string) => {
    if (!seen.has(g)) { seen.add(g); candidates.push(g); }
  };

  // Keyboard walks & common sequences
  const walks = ["qwerty", "qwertyuiop", "asdfgh", "zxcvbn", "1234", "12345", "123456", "12345678", "abcd", "abcdef"];
  const years = ["2020", "2021", "2022", "2023", "2024", "2025", "2026", "1999", "2000"];
  const tails = ["", "1", "1!", "123", "!", "@123", ...years];

  for (const w of walks) {
    for (const t of tails) {
      add(w + t);
      add(capitalize(w) + t);
    }
  }
  for (const ch of ["a", "1", "0", "x", "*"]) {
    for (let len = 4; len <= 16; len++) add(ch.repeat(len));
  }
  for (const base of ["password", "admin", "welcome", "dragon", "monkey", "secret"]) {
    for (const t of tails) {
      add(base + t);
      add(capitalize(base) + t);
      add(toBasicLeet(base) + t);
      add(capitalize(toBasicLeet(base)) + t);
    }
  }
  add("correcthorsebatterystaple");
  add("correct-horse-battery-staple");

  const sampled: string[] = [];
  let attempts = 0;
  let matched = false;
  for (const guess of candidates) {
    attempts++;
    if (attempts <= 6 || attempts % 35 === 0) sampled.push(guess);
    if (attempts % 50 === 0) options.onProgress?.({ attempts, currentGuess: guess });
    if (guess === target) {
      matched = true;
      sampled.push("[MATCH]");
      break;
    }
  }

  const elapsedMs = Math.max(0.1, performance.now() - start);
  return {
    mode: "pattern",
    matched,
    attempts,
    maxAttempts: candidates.length,
    elapsedMs,
    charsetSize: candidates.length,
    targetLength: Array.from(target).length,
    searchSpaceExact: candidates.length.toLocaleString("en-US"),
    searchSpaceScientific: `${candidates.length} structural templates`,
    capped: false,
    sampledGuesses: sampled.slice(-8),
    difficultyLabel: matched ? "Instant" : "Bounded Resist",
    explanation: matched
      ? `Matched in ${attempts} pattern guesses using keyboard walks, repeats, years, or root+suffix templates.`
      : `Evaded all ${attempts} structural pattern templates in this bounded demonstration.`,
  };
}

export function runBruteForceAttack(
  target: string,
  options: { charset?: AttackCharset; maxAttempts?: number; onProgress?: (p: AttackProgress) => void } = {},
): AttackResult {
  const start = performance.now();
  const charsetKey = options.charset ?? "lower-digits";
  const alphabet = ATTACK_CHARSETS[charsetKey].chars;
  const n = alphabet.length;
  const targetChars = Array.from(target);
  const l = targetChars.length;
  const maxAttempts = clampAttempts(options.maxAttempts, MAX_BRUTE_FORCE_ATTEMPTS);
  const space = computeSearchSpace(n, l);

  if (l === 0) {
    return {
      mode: "brute-force",
      matched: false,
      attempts: 0,
      maxAttempts,
      elapsedMs: 0.1,
      charsetSize: n,
      targetLength: 0,
      searchSpaceExact: "0",
      searchSpaceScientific: "0",
      capped: false,
      sampledGuesses: [],
      difficultyLabel: "Bounded Resist",
      explanation: "Enter or choose a target to run exhaustive enumeration.",
    };
  }

  // Check if target contains characters outside the selected brute-force charset
  const alphabetSet = new Set(alphabet);
  const outsideCharset = targetChars.some((c) => !alphabetSet.has(c));

  const sampled: string[] = [];
  let attempts = 0;
  let matched = false;

  // Exhaustive BFS/odometer enumeration by length 1..min(l, 6) up to maxAttempts
  const maxEnumLen = Math.min(l, 6);
  outer: for (let len = 1; len <= maxEnumLen; len++) {
    const idx = new Int32Array(len);
    while (true) {
      if (attempts >= maxAttempts) break outer;
      attempts++;
      let guess = "";
      for (let k = 0; k < len; k++) guess += alphabet[idx[k]!]!;
      if (attempts <= 6 || attempts % 10000 === 0) sampled.push(guess);
      if (attempts % 12000 === 0) options.onProgress?.({ attempts, currentGuess: guess });

      if (guess === target) {
        matched = true;
        sampled.push("[MATCH]");
        break outer;
      }

      // Increment odometer
      let pos = len - 1;
      while (pos >= 0) {
        idx[pos]!++;
        if (idx[pos]! < n) break;
        idx[pos] = 0;
        pos--;
      }
      if (pos < 0) break;
    }
  }

  const elapsedMs = Math.max(0.1, performance.now() - start);
  const capped = !matched && attempts >= maxAttempts;

  return {
    mode: "brute-force",
    matched,
    attempts,
    maxAttempts,
    elapsedMs,
    charsetSize: n,
    targetLength: l,
    searchSpaceExact: space.exact,
    searchSpaceScientific: space.scientific,
    capped,
    sampledGuesses: sampled.slice(-8),
    difficultyLabel: matched ? (attempts < 5000 ? "Instant" : "Trivial") : l >= 10 || outsideCharset ? "Out of Bounds" : "Bounded Resist",
    explanation: matched
      ? `Exhaustive search found the target after ${attempts.toLocaleString("en-US")} combinations in ${elapsedMs.toFixed(1)} ms.`
      : outsideCharset
        ? `Stopped after ${attempts.toLocaleString("en-US")} bounded guesses. The target includes characters outside this ${n}-character set, expanding the true search space.`
        : `Stopped at the safe browser cap of ${attempts.toLocaleString("en-US")} guesses. Full N^L search space (${n}^${l} ≈ ${space.exact}) grows exponentially with length L.`,
  };
}
