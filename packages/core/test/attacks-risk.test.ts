import { describe, expect, it } from "vitest";
import {
  computeSearchSpace,
  runBruteForceAttack,
  runDictionaryAttack,
  runPatternAttack,
  assessRisk,
  compareRiskReduction,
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
  });

  it("brute-force stops safely at bounded cap for long password", () => {
    const res = runBruteForceAttack("kT9#vQ2$mZx7!pLw", { charset: "lower-digits", maxAttempts: 2000 });
    expect(res.matched).toBe(false);
    expect(res.capped).toBe(true);
    expect(res.attempts).toBe(2000);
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
