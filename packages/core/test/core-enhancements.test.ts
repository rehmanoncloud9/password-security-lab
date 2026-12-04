import { describe, expect, it } from "vitest";
import {
  analyze,
  assessRisk,
  estimateCrackingTime,
  findCommon,
  findKeyboardWalks,
  runPatternAttack,
} from "../src/index.js";

describe("core enhancements", () => {
  it("catches prefixed and suffixed common password variants", () => {
    expect(findCommon("!Password1!").some((f) => f.severity === "critical")).toBe(true);
    expect(findCommon("2024password").some((f) => f.severity === "critical")).toBe(true);
    expect(analyze("!Password1!").score).toBeLessThanOrEqual(5);
  });

  it("detects diagonal keyboard walks like 1qaz and 2wsx", () => {
    const walks = findKeyboardWalks("1qaz2wsx");
    expect(walks.length).toBeGreaterThanOrEqual(1);
    expect(walks[0]!.id).toBe("keyboard");
  });

  it("marks the actual repeated passphrase word at its second occurrence offset", () => {
    const pw = "dragon-monkey-shadow-dragon";
    const rep = analyze(pw).findings.find((f) => f.id === "repeat-block");
    expect(rep).toBeDefined();
    expect(rep!.match).toBe("dragon");
    expect(rep!.start).toBe(pw.lastIndexOf("dragon"));
  });

  it("matches Password1! and hyphenated famous passphrase in pattern attack", () => {
    expect(runPatternAttack("Password1!").matched).toBe(true);
    expect(runPatternAttack("correct-horse-battery-staple").matched).toBe(true);
  });

  it("estimates cracking time across boundaries without overflowing", () => {
    expect(estimateCrackingTime(10, 4, 1e10)).toBe("< 1 ms");
    expect(estimateCrackingTime(95, 16, 1e10)).toBe("> age of universe");
    expect(estimateCrackingTime(0, 10, 1e10)).toBe("< 1 ms");
  });

  it("orders relevant controls first in assessRisk", () => {
    const shortWeak = assessRisk("abc", "general");
    expect(shortWeak.controls[0]!.id).toBe("length");
    const longPattern = assessRisk("sunshinedragon99", "general");
    expect(longPattern.controls[0]!.id).toBe("patterns");
    const longStrong = assessRisk("kT9#vQ2$mZx7!pLw", "general");
    expect(longStrong.controls.map((c) => c.id)).toEqual(["length", "patterns", "unique", "storage", "mfa"]);
  });
});
