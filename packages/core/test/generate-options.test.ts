import { describe, expect, it } from "vitest";
import { generatePassword } from "../src/generate.js";

describe("generatePassword options", () => {
  it("rejects over-long or non-string separators", () => {
    expect(() => generatePassword({ mode: "passphrase", separator: "-----" })).toThrow(RangeError);
  });
  it("accepts empty and short separators", () => {
    expect(generatePassword({ mode: "passphrase", wordCount: 4, separator: "" }).password.length).toBeGreaterThan(0);
  });
  it("respects ambiguous exclusion", () => {
    const p = generatePassword({ mode: "random", length: 128, excludeAmbiguous: true }).password;
    expect(/[ilLoO01]/.test(p)).toBe(false);
  });
  it("throws when no pool selected", () => {
    expect(() => generatePassword({ mode: "random", lowercase: false, uppercase: false, numbers: false, symbols: false })).toThrow(RangeError);
  });
});
