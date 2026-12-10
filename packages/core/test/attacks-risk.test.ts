import { describe, expect, it } from "vitest";
import {
  computeSearchSpace,
  runBruteForceAttack,
  runDictionaryAttack,
  runPatternAttack,
  assessRisk,
  compareRiskReduction,
  MAX_BRUTE_FORCE_ATTEMPTS,
  MAX_DICTIONARY_ATTEMPTS,
  type AttackCharset,
} from "../src/index.js";

describe("attack simulators (bounded)", () => {
  it("dictionary attack matches common password and reports attempts", () => {
    const res = runDictionaryAttack("123456");
    expect(res.matched).toBe(true);
    expect(res.attempts).toBeGreaterThan(0);
    expect(res.attempts).toBeLessThanOrEqual(1000);
  });

  it("dictionary attack catches leet variant P@ssw0rd", () => {
    const res = runDictionaryAttack("P@ssw0rd");
    expect(res.matched).toBe(true);
  });

  it("pattern attack matches qwerty2024", () => {
    const res = runPatternAttack("qwerty2024");
    expect(res.matched).toBe(true);
  });

  it("brute-force enumerates restricted charset and computes N^L", () => {
    expect(computeSearchSpace(10, 4).exact).toBe("10,000");
    const res = runBruteForceAttack("042", { charset: "digits", maxAttempts: 5000 });
    expect(res.matched).toBe(true);
    expect(res.charsetSize).toBe(10);
    expect(res.searchSpaceScientific).toBe("10^3");
    expect(res.targetLength).toBe(3);
    expect(res.attempts).toBe(43);
  });

  it("brute-force caps long fully representable targets instead of rejecting charset", () => {
    const res = runBruteForceAttack("zzzzzzzzzzzzzzzz", { charset: "lowercase", maxAttempts: 10_000 });
    expect(res.matched).toBe(false);
    expect(res.capped).toBe(true);
    expect(res.attempts).toBe(10_000);
    expect(res.targetLength).toBe(16);
    expect(res.explanation).toContain("attempt budget");
  });
});

describe("dictionary ranked candidate pipeline", () => {
  const targets = ["PASSWORD", "!password", "2024password", "drowssap", "P@SSW0RD", "michael2023", "sunshine99"];

  it.each(targets)("matches %s through deterministic rule families", (target) => {
    const res = runDictionaryAttack(target);
    expect(res.matched).toBe(true);
    expect(res.capped).toBe(false);
    expect(res.attempts).toBeGreaterThan(0);
    expect(res.attempts).toBeLessThanOrEqual(MAX_DICTIONARY_ATTEMPTS);
    expect(res.explanation).toContain("rules");
  });

  it("never counts a transformed duplicate twice", () => {
    // 1,000 blocklist entries + two unique root-0 transforms (reverse and de-leet)
    // + "Password"; repeated capitalize/leet forms are deduplicated.
    const res = runDictionaryAttack("Password");
    expect(res.matched).toBe(true);
    expect(res.attempts).toBe(1003);
  });

  it("produces deterministic ordering across runs", () => {
    const target = "not-a-ranked-candidate-zzzz";
    const a = runDictionaryAttack(target, { maxAttempts: 50 });
    const b = runDictionaryAttack(target, { maxAttempts: 50 });
    expect(a.attempts).toBe(50);
    expect(a.capped).toBe(true);
    expect(a.sampledGuesses).toEqual(b.sampledGuesses);
  });

  it("respects the 5,000-attempt ceiling", () => {
    const res = runDictionaryAttack("definitely-not-in-the-ranked-pipeline-zzzz", {
      maxAttempts: MAX_DICTIONARY_ATTEMPTS,
    });
    expect(res.attempts).toBe(MAX_DICTIONARY_ATTEMPTS);
    expect(res.capped).toBe(true);
    expect(res.sampledGuesses.length).toBeLessThanOrEqual(8);
  });

  it("does not report truncation when an exact cap exhausts the pipeline", () => {
    const res = runDictionaryAttack("definitely-not-in-the-blocklist-zzzz", {
      includeVariants: false,
      maxAttempts: 1000,
    });
    expect(res.attempts).toBe(1000);
    expect(res.capped).toBe(false);
    expect(res.explanation).toContain("Exhausted");
  });

  it("reports truncation when unique candidates remain beyond the cap", () => {
    const res = runDictionaryAttack("definitely-not-in-the-blocklist-zzzz", {
      includeVariants: false,
      maxAttempts: 999,
    });
    expect(res.attempts).toBe(999);
    expect(res.capped).toBe(true);
    expect(res.explanation).toContain("ceiling");
  });
});

describe("brute-force tiered fixed-length enumeration", () => {
  it("matches 123456 in the digits space within 150k", () => {
    const res = runBruteForceAttack("123456", { charset: "digits", maxAttempts: MAX_BRUTE_FORCE_ATTEMPTS });
    expect(res.matched).toBe(true);
    expect(res.attempts).toBe(123_457);
    expect(res.attempts).toBeLessThanOrEqual(MAX_BRUTE_FORCE_ATTEMPTS);
    expect(res.searchSpaceScientific).toBe("10^6");
    expect(res.searchSpaceExact).toBe("1,000,000");
  });

  it("matches a leading-zero digit target early", () => {
    const res = runBruteForceAttack("000042", { charset: "digits", maxAttempts: 150_000 });
    expect(res.matched).toBe(true);
    expect(res.attempts).toBe(43);
  });

  it("matches a mixed lower+digit target after the specialized phases", () => {
    const res = runBruteForceAttack("a7b", { charset: "lower-digits", maxAttempts: MAX_BRUTE_FORCE_ATTEMPTS });
    expect(res.matched).toBe(true);
    expect(res.targetLength).toBe(3);
    expect(res.attempts).toBe(19_090);
  });

  it("matches a lowercase target using fixed-length lowercase enumeration", () => {
    const res = runBruteForceAttack("abcd", { charset: "lowercase", maxAttempts: MAX_BRUTE_FORCE_ATTEMPTS });
    expect(res.matched).toBe(true);
    expect(res.attempts).toBe(732);
  });

  it("returns zero attempts for an out-of-charset symbol", () => {
    const res = runBruteForceAttack("12#4", { charset: "digits", maxAttempts: 10_000 });
    expect(res.matched).toBe(false);
    expect(res.attempts).toBe(0);
    expect(res.capped).toBe(false);
    expect(res.sampledGuesses).toEqual([]);
    expect(res.difficultyLabel).toBe("Out of Bounds");
    expect(res.explanation).toContain("cannot represent");
  });

  it("handles Unicode code points as out-of-charset input without guessing", () => {
    const target = "a😀";
    const res = runBruteForceAttack(target, { charset: "lower-digits", maxAttempts: 10_000 });
    expect(res.targetLength).toBe(Array.from(target).length);
    expect(res.attempts).toBe(0);
    expect(res.matched).toBe(false);
    expect(res.capped).toBe(false);
  });

  it("does not repeat the specialized digits phase in the full phase", () => {
    const res = runBruteForceAttack("042", { charset: "lower-digits", maxAttempts: 100_000 });
    expect(res.matched).toBe(true);
    expect(res.attempts).toBe(43);
  });

  it("runs the lowercase phase before the full phase", () => {
    const res = runBruteForceAttack("abc", { charset: "lower-digits", maxAttempts: 100_000 });
    expect(res.matched).toBe(true);
    expect(res.attempts).toBe(1000 + 29);
  });

  it("reports progress roughly every 10,000 attempts plus a final state", () => {
    const progress: number[] = [];
    const res = runBruteForceAttack("zzzz", {
      charset: "lowercase",
      maxAttempts: 25_000,
      onProgress: (p) => progress.push(p.attempts),
    });
    expect(res.matched).toBe(false);
    expect(res.capped).toBe(true);
    expect(progress).toContain(10_000);
    expect(progress).toContain(20_000);
    expect(progress[progress.length - 1]).toBe(25_000);
  });

  it("matches exactly on the final allowed attempt without reporting a cap", () => {
    const res = runBruteForceAttack("999", { charset: "digits", maxAttempts: 1000 });
    expect(res.matched).toBe(true);
    expect(res.attempts).toBe(1000);
    expect(res.capped).toBe(false);
  });

  it("reports a cap when the budget ends one attempt early", () => {
    const res = runBruteForceAttack("999", { charset: "digits", maxAttempts: 999 });
    expect(res.matched).toBe(false);
    expect(res.attempts).toBe(999);
    expect(res.capped).toBe(true);
  });

  it("does not cap when the candidate space is exhausted by a success", () => {
    const res = runBruteForceAttack("zz", { charset: "lowercase", maxAttempts: 1000 });
    expect(res.matched).toBe(true);
    expect(res.attempts).toBe(676);
    expect(res.capped).toBe(false);
  });

  it("handles an invalid or empty charset without enumerating", () => {
    const res = runBruteForceAttack("abc", { charset: "not-a-charset" as AttackCharset, maxAttempts: 100 });
    expect(res.matched).toBe(false);
    expect(res.attempts).toBe(0);
    expect(res.capped).toBe(false);
    expect(res.difficultyLabel).toBe("Out of Bounds");
  });
});

describe("risk assessment Risk = Likelihood x Impact", () => {
  it("computes high/critical risk for weak banking password", () => {
    const r = assessRisk("Password1!", "banking");
    expect(r.impact).toBe(5);
    expect(r.likelihood).toBe(5);
    expect(r.riskScore).toBe(25);
    expect(r.riskBand).toBe("Critical");
  });

  it("shows clear risk reduction after password improvement", () => {
    const cmp = compareRiskReduction("123456", "kT9#vQ2$mZx7!pLw", "banking");
    expect(cmp.before.riskScore).toBe(25);
    expect(cmp.after.riskScore).toBe(5);
    expect(cmp.delta).toBe(20);
    expect(cmp.reductionPercent).toBe(80);
  });
});
