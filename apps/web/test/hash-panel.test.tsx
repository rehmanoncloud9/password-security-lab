// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AnalyzerScreen } from "../src/features/analyzer/AnalyzerScreen";
import { canUse3D } from "../src/utils/webgl";

afterEach(cleanup);

describe("SHA-256 panel inside Analyzer (2D path)", () => {
  it("shows the real SHA-256 of abc and avalanche bit flips", async () => {
    render(<AnalyzerScreen password="abc" onPasswordChange={() => {}} onNavigate={() => {}} />);
    fireEvent.click(screen.getByRole("tab", { name: "SHA-256" }));
    await waitFor(() =>
      expect(screen.getByLabelText("SHA-256 digest").textContent).toBe(
        "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: /change one character/i }));
    expect(await screen.findByText(/\/ 256 bits/)).toBeTruthy();
  });

  it("3D is off without WebGL (jsdom) so 2D fallback is used", () => {
    expect(canUse3D()).toBe(false);
  });
});
