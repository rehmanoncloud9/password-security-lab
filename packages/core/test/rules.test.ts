import { describe, expect, it } from "vitest";
import {
  analyze,
  entropy,
  normalizeLeet,
  findSequences,
  findKeyboardWalks,
  findRepeats,
  findYears,
  findDictionaryWords,
} from "../src/rules/analyzer.js";
import { generatePassword } from "../src/generate.js";

const ids = (p: string) => analyze(p).findings.map((f) => f.id);

describe("entropy H = L log2 N", () => {
  it("matches the formula", () => {
    const e = entropy("abcdefgh");
    expect(e.charsetSize).toBe(26);
    expect(e.bits).toBeCloseTo(8 * Math.log2(26), 10);
  });
  it("lower+digits is 36", () => expect(entropy("abc123").charsetSize).toBe(36));
});

describe("detectors", () => {
  it("leet", () => expect(normalizeLeet("p@ssw0rd")).toBe("password"));
  it("sequence both ways", () => {
    expect(findSequences("xabcx")[0]!.match).toBe("abc");
    expect(findSequences("9876")[0]!.match).toBe("9876");
  });
  it("keyboard walk", () => expect(findKeyboardWalks("xqwertyx")[0]!.match).toBe("qwerty"));
  it("repeats", () => expect(findRepeats("aaaaaaaaaaaa")[0]!.match).toHaveLength(12));
  it("years", () => expect(findYears("x1999y")[0]!.match).toBe("1999"));
  it("detects concatenated dictionary words", () => {
    expect(findDictionaryWords("sunshinedragon").findings[0]?.id).toBe("dictionary-words");
  });
});

describe("hard cases", () => {
  it("Password1! is critical", () => {
    expect(ids("Password1!").some((i) => i.endsWith("common") || i === "common-variant")).toBe(true);
    expect(analyze("Password1!").score).toBeLessThanOrEqual(5);
  });
  it("P@ssw0rd123 caught via leet", () => expect(analyze("P@ssw0rd123").score).toBeLessThanOrEqual(5));
  it("aaaaaaaaaaaa", () => {
    expect(ids("aaaaaaaaaaaa")).toContain("repeat");
    expect(analyze("aaaaaaaaaaaa").label).toBe("very weak");
  });
  it("qwerty123", () => expect(analyze("qwerty123").score).toBeLessThanOrEqual(5));
  it("random strong password scores high with no findings", () => {
    const r = analyze("kT9#vQ2$mZx7!pLw");
    expect(r.findings).toHaveLength(0);
    expect(r.score).toBeGreaterThanOrEqual(80);
  });
  it("closes passphrase gap: famous correcthorsebatterystaple is flagged critical", () => {
    const r = analyze("correcthorsebatterystaple");
    expect(r.entropy.bits).toBeGreaterThan(100); // theoretical character entropy
    expect(ids("correcthorsebatterystaple")).toContain("famous-phrase");
    expect(r.score).toBeLessThanOrEqual(5);
  });
  it("generated 6-word EFF passphrase scores strong and exposes four stations", () => {
    const gen = generatePassword({ mode: "passphrase", wordCount: 6, separator: "-" });
    const r = analyze(gen.password);
    expect(r.score).toBeGreaterThanOrEqual(75);
    expect(r.stations).toHaveLength(4);
    expect(r.stations.every((s) => s.status === "pass")).toBe(true);
  });
});
