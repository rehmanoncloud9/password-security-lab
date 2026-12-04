import { describe, expect, it } from "vitest";
import { likelihoodFromScore, riskBandFromScore } from "../src/risk/index";

describe("risk bands", () => {
  it("maps boundaries", () => {
    expect(riskBandFromScore(4)).toBe("Low");
    expect(riskBandFromScore(5)).toBe("Moderate");
    expect(riskBandFromScore(10)).toBe("High");
    expect(riskBandFromScore(16)).toBe("Critical");
    expect(riskBandFromScore(NaN)).toBe("Critical");
  });
  it("likelihood fails safe", () => {
    expect(likelihoodFromScore(NaN, false)).toBe(5);
    expect(likelihoodFromScore(95, false)).toBe(1);
    expect(likelihoodFromScore(95, true)).toBe(5);
  });
});
