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

function reverse(s: string): string {
  return Array.from(s).reverse().join("");
}

/** Vowel-only substitutions: a→@, e→3, i→1, o→0 (s is left intact). */
function toVowelLeet(s: string): string {
  return s.replace(/a/gi, "@").replace(/o/gi, "0").replace(/i/gi, "1").replace(/e/gi, "3");
}

/** Canonical basic leet: a→@, e→3, i→1, o→0, s→$. */
function toBasicLeet(s: string): string {
  return s
    .replace(/a/gi, "@")
    .replace(/e/gi, "3")
    .replace(/i/gi, "1")
    .replace(/o/gi, "0")
    .replace(/s/gi, "$");
}

/** Aggressive leet: a→4, e→3, i→!, o→0, s→5, t→7, g→9, b→8. */
function toAggressiveLeet(s: string): string {
  return s
    .replace(/a/gi, "4")
    .replace(/b/gi, "8")
    .replace(/e/gi, "3")
    .replace(/g/gi, "9")
    .replace(/i/gi, "!")
    .replace(/o/gi, "0")
    .replace(/s/gi, "5")
    .replace(/t/gi, "7");
}

/** Reverse (de-leet) substitutions kept as a separate deterministic rule. */
function toAggressiveDeLeet(s: string): string {
  return s.replace(/4/g, "a").replace(/7/g, "t").replace(/5/g, "s").replace(/!/g, "i");
}

/** Uppercase vowel leet, e.g. password → P@SSW0RD. */
function toUppercaseLeet(s: string): string {
  return toVowelLeet(s).toUpperCase();
}

const CORE_TRANSFORM_ROOTS = 300;
const AFFIX_ROOTS = 100;
const COMBINED_RULE_ROOTS = 50;

const NUMERIC_SUFFIXES = ["1", "12", "123", "1234"] as const;
const COMMON_SUFFIXES = ["1!", "!", "!!", "@", "#", "$"] as const;
const NUMERIC_PATTERNS = ["99", "007"] as const;
const YEARS = ["2019", "2020", "2021", "2022", "2023", "2024", "2025", "2026"] as const;
const COMMON_PREFIXES = ["!", "@", "#"] as const;
const COMBINED_SUFFIXES = [
  "1", "12", "123", "1234", "1!", "!", "!!", "@", "#", "$",
  "99", "007", "2023", "2024", "2025", "2026",
] as const;

/**
 * Deterministic, ranked dictionary candidate pipeline.
 * Order: exact blocklist → core transformations → prefix/suffix families →
 * combined case + leet + suffix rules. A Set guarantees every yielded value is
 * unique while preserving first-seen priority.
 */
function* dictionaryCandidateGenerator(includeVariants: boolean): Generator<string> {
  const seen = new Set<string>();

  function* emit(candidates: Iterable<string>): Generator<string> {
    for (const candidate of candidates) {
      if (seen.has(candidate)) continue;
      seen.add(candidate);
      yield candidate;
    }
  }

  // Tier 1 — exact blocklist, original order.
  yield* emit(COMMON_PASSWORDS_1000);
  if (!includeVariants) return;

  // Tier 2 — core transformations for the highest-priority roots.
  for (const word of COMMON_PASSWORDS_1000.slice(0, CORE_TRANSFORM_ROOTS)) {
    yield* emit([
      capitalize(word),
      word.toUpperCase(),
      reverse(word),
      toVowelLeet(word),
      toBasicLeet(word),
      toAggressiveLeet(word),
      capitalize(toVowelLeet(word)),
      toUppercaseLeet(word),
      toAggressiveDeLeet(word),
    ]);
  }

  // Tier 3 — prefix and suffix families for the top roots.
  for (const word of COMMON_PASSWORDS_1000.slice(0, AFFIX_ROOTS)) {
    for (const suffix of NUMERIC_SUFFIXES) yield* emit([word + suffix]);
    for (const suffix of COMMON_SUFFIXES) yield* emit([word + suffix]);
    for (const suffix of NUMERIC_PATTERNS) yield* emit([word + suffix]);
    for (const year of YEARS) yield* emit([word + year]);
    for (const prefix of COMMON_PREFIXES) yield* emit([prefix + word]);
    for (const year of YEARS) yield* emit([year + word]);
  }

  // Tier 4 — combined case/leet transformations with common suffixes.
  for (const word of COMMON_PASSWORDS_1000.slice(0, COMBINED_RULE_ROOTS)) {
    const bases = [
      capitalize(word),
      word.toUpperCase(),
      toVowelLeet(word),
      toBasicLeet(word),
      toAggressiveLeet(word),
      capitalize(toVowelLeet(word)),
      capitalize(toBasicLeet(word)),
      capitalize(toAggressiveLeet(word)),
      toUppercaseLeet(word),
    ];
    for (const base of bases) {
      for (const suffix of COMBINED_SUFFIXES) yield* emit([base + suffix]);
    }
  }
}

/** Bounded wrapper retained for callers that need a materialized candidate list. */
function expandDictionaryCandidates(includeVariants: boolean, maxAttempts: number): string[] {
  const out: string[] = [];
  if (maxAttempts <= 0) return out;
  for (const candidate of dictionaryCandidateGenerator(includeVariants)) {
    out.push(candidate);
    if (out.length >= maxAttempts) break;
  }
  return out;
}

export function runDictionaryAttack(
  target: string,
  options: { includeVariants?: boolean; maxAttempts?: number; onProgress?: (p: AttackProgress) => void } = {},
): AttackResult {
  const start = performance.now();
  const maxAttempts = clampAttempts(options.maxAttempts, MAX_DICTIONARY_ATTEMPTS);
  const includeVariants = options.includeVariants !== false;
  const sampled: string[] = [];
  let attempts = 0;
  let matched = false;
  let truncated = false;

  const iterator = dictionaryCandidateGenerator(includeVariants)[Symbol.iterator]();
  while (true) {
    const next = iterator.next();
    if (next.done) break;
    // Look ahead by one unique candidate so truncation is reported only when an
    // additional candidate genuinely exists beyond the attempt ceiling.
    if (attempts >= maxAttempts) {
      truncated = true;
      break;
    }
    const guess = next.value;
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
  const capped = !matched && truncated;
  const candidateSpace = truncated
    ? maxAttempts
    : matched
      ? (includeVariants ? maxAttempts : COMMON_PASSWORDS_1000.length)
      : attempts;
  const ruleFamilies = includeVariants
    ? "the exact blocklist, capitalization/uppercase/reverse rules, vowel/basic/aggressive leet, numeric and year prefix/suffix families, and combined case+leet+suffix rules"
    : "the exact 1,000-entry blocklist";
  const explanation = matched
    ? `Matched at ranked candidate #${attempts.toLocaleString("en-US")} using ${ruleFamilies}. This bounded simulation is not a real-world cracking benchmark.`
    : capped
      ? `Stopped at the ${maxAttempts.toLocaleString("en-US")}-candidate ceiling after applying ${ruleFamilies}; additional unique ranked candidates were not tested. Absence here is not proof of safety.`
      : `Exhausted all ${attempts.toLocaleString("en-US")} ranked candidates generated by ${ruleFamilies} without a match. Real-world wordlists are far larger, so absence here is not proof of safety.`;

  return {
    mode: "dictionary",
    matched,
    attempts,
    maxAttempts,
    elapsedMs,
    charsetSize: candidateSpace,
    targetLength: Array.from(target).length,
    searchSpaceExact: candidateSpace.toLocaleString("en-US"),
    searchSpaceScientific: `${candidateSpace} candidates`,
    capped,
    sampledGuesses: sampled.slice(-8),
    difficultyLabel: matched ? (attempts <= 200 ? "Instant" : "Trivial") : "Bounded Resist",
    explanation,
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

/**
 * Total distinct candidates across the tiered phases equals the full N^L space.
 * Exact BigInt arithmetic matches computeSearchSpace up to L = 40; beyond that,
 * N >= 2 dwarfs the clamped attempt budget, so a sentinel above the budget is
 * sufficient to distinguish truncation from genuine exhaustion.
 */
function bruteForceCandidateCount(n: number, l: number): bigint {
  if (n <= 0 || l <= 0) return 0n;
  if (n === 1) return 1n;
  if (l <= 40) return BigInt(n) ** BigInt(l);
  return BigInt(MAX_BRUTE_FORCE_ATTEMPTS) + 1n;
}

export function runBruteForceAttack(
  target: string,
  options: { charset?: AttackCharset; maxAttempts?: number; onProgress?: (p: AttackProgress) => void } = {},
): AttackResult {
  const start = performance.now();
  const charsetKey = options.charset ?? "lower-digits";
  const charsetDefinition = (ATTACK_CHARSETS as Record<string, { label: string; chars: string } | undefined>)[charsetKey];
  const alphabet = charsetDefinition?.chars ?? "";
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

  if (n === 0) {
    return {
      mode: "brute-force",
      matched: false,
      attempts: 0,
      maxAttempts,
      elapsedMs: Math.max(0.1, performance.now() - start),
      charsetSize: 0,
      targetLength: l,
      searchSpaceExact: "0",
      searchSpaceScientific: "0",
      capped: false,
      sampledGuesses: [],
      difficultyLabel: "Out of Bounds",
      explanation: "The selected charset is empty, so it cannot represent the target. No guesses were generated.",
    };
  }

  // Charset precheck: every target code point must be representable by the alphabet.
  const alphabetSet = new Set(alphabet);
  for (const codePoint of targetChars) {
    if (!alphabetSet.has(codePoint)) {
      return {
        mode: "brute-force",
        matched: false,
        attempts: 0,
        maxAttempts,
        elapsedMs: Math.max(0.1, performance.now() - start),
        charsetSize: n,
        targetLength: l,
        searchSpaceExact: space.exact,
        searchSpaceScientific: space.scientific,
        capped: false,
        sampledGuesses: [],
        difficultyLabel: "Out of Bounds",
        explanation: `The target contains at least one character that the selected ${n}-character charset (${charsetDefinition?.label ?? charsetKey}) cannot represent, so no candidates were generated or attempted. This bounded simulation is not a real-world cracking benchmark.`,
      };
    }
  }

  const sampled: string[] = [];
  let attempts = 0;
  let matched = false;
  let lastGuess = "";
  let lastReportedAttempts = 0;

  const buildGuess = (alpha: string, indices: Int32Array): string => {
    let guess = "";
    for (let k = 0; k < l; k++) guess += alpha[indices[k]!]!;
    return guess;
  };

  const reportProgress = (guess: string) => {
    options.onProgress?.({ attempts, currentGuess: guess });
    lastReportedAttempts = attempts;
  };

  // Tiered phases partition the full N^L space without duplicates:
  // digits-only → lowercase-only → full alphabet minus the two specialized families.
  const alphabetChars = Array.from(alphabet);
  const digitAlphabet = alphabetChars.filter((c) => c >= "0" && c <= "9").join("");
  const lowercaseAlphabet = alphabetChars.filter((c) => c >= "a" && c <= "z").join("");
  const alphabetIsAllDigits = digitAlphabet.length === n;
  const alphabetIsAllLowercase = lowercaseAlphabet.length === n;

  const phases: Array<{ alphabet: string; skipSpecialized: boolean }> = [];
  if (digitAlphabet.length > 0) phases.push({ alphabet: digitAlphabet, skipSpecialized: false });
  if (lowercaseAlphabet.length > 0) phases.push({ alphabet: lowercaseAlphabet, skipSpecialized: false });
  if (!alphabetIsAllDigits && !alphabetIsAllLowercase) {
    phases.push({ alphabet, skipSpecialized: true });
  }

  // Reusable character-index buffer; never allocates per candidate.
  const indices = new Int32Array(l);
  outer: for (const phase of phases) {
    const alpha = phase.alphabet;
    const alphaSize = alpha.length;
    indices.fill(0);

    while (true) {
      if (attempts >= maxAttempts) break outer;

      let skip = false;
      if (phase.skipSpecialized) {
        let allDigits = true;
        let allLowercase = true;
        for (let k = 0; k < l; k++) {
          const ch = alpha[indices[k]!]!;
          if (allDigits && (ch < "0" || ch > "9")) allDigits = false;
          if (allLowercase && (ch < "a" || ch > "z")) allLowercase = false;
          if (!allDigits && !allLowercase) break;
        }
        if (allDigits || allLowercase) skip = true;
      }

      if (!skip) {
        let equal = true;
        for (let k = 0; k < l; k++) {
          if (alpha[indices[k]!] !== targetChars[k]) {
            equal = false;
            break;
          }
        }

        attempts++;
        const shouldSample = attempts <= 6 || attempts % 10000 === 0;
        const shouldReport = attempts % 10000 === 0;
        let guess: string | undefined;
        if (shouldSample || shouldReport || equal) {
          guess = buildGuess(alpha, indices);
          lastGuess = guess;
        }
        if (shouldSample) sampled.push(guess!);
        if (shouldReport) reportProgress(guess!);
        if (equal) {
          matched = true;
          if (sampled[sampled.length - 1] !== guess) sampled.push(guess!);
          sampled.push("[MATCH]");
          break outer;
        }

        if (attempts >= maxAttempts) {
          // Build once so the final progress state names the last tested candidate.
          if (guess === undefined) lastGuess = buildGuess(alpha, indices);
          break outer;
        }
      }

      // Advance the odometer without allocating intermediate strings.
      let pos = l - 1;
      while (pos >= 0) {
        const nextIndex = indices[pos]! + 1;
        if (nextIndex < alphaSize) {
          indices[pos] = nextIndex;
          break;
        }
        indices[pos] = 0;
        pos--;
      }
      if (pos < 0) break;
    }
  }

  if (attempts > 0 && attempts !== lastReportedAttempts) {
    reportProgress(lastGuess);
  }

  const elapsedMs = Math.max(0.1, performance.now() - start);
  const totalCandidates = bruteForceCandidateCount(n, l);
  const budgetExhausted = !matched && attempts >= maxAttempts && totalCandidates > BigInt(maxAttempts);
  const capped = budgetExhausted;

  let explanation: string;
  if (matched) {
    explanation = `Bounded brute-force enumeration found the target after ${attempts.toLocaleString("en-US")} fixed-length candidates in ${elapsedMs.toFixed(1)} ms. This simulation is not a real-world cracking benchmark.`;
  } else if (capped) {
    explanation = `The attempt budget stopped enumeration after ${attempts.toLocaleString("en-US")} of ${space.exact} fixed-length candidates (N^L = ${n}^${l}); additional candidates were not tested. This is a bounded simulation, not a measurement of real-world security.`;
  } else if (BigInt(attempts) >= totalCandidates) {
    explanation = `Exhausted the entire fixed-length candidate space (N^L = ${n}^${l} = ${space.exact}) without a match. This is a bounded simulation, not a real-world cracking benchmark.`;
  } else {
    explanation = `Stopped after ${attempts.toLocaleString("en-US")} candidates without a match. This is a bounded simulation, not a measurement of real-world security.`;
  }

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
    difficultyLabel: matched ? (attempts < 5000 ? "Instant" : "Trivial") : l >= 10 ? "Out of Bounds" : "Bounded Resist",
    explanation,
  };
}
