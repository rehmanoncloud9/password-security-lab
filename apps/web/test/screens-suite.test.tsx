// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { InspectionScreen } from "../src/features/inspection/InspectionScreen";
import { AttackScreen } from "../src/features/attacks/AttackScreen";
import { StorageLabScreen } from "../src/features/storage/StorageLabScreen";
import { RiskScreen } from "../src/features/risk/RiskScreen";
import { GeneratorScreen } from "../src/features/generator/GeneratorScreen";
import { AlgorithmsScreen } from "../src/features/education/AlgorithmsScreen";

afterEach(cleanup);

describe("connected feature screens", () => {
  it("Inspection lists weaknesses and applies a local fix", () => {
    let current = "Password1!";
    const { rerender } = render(
      <InspectionScreen password={current} onPasswordChange={(n) => { current = n; }} onNavigate={() => {}} />,
    );
    expect(screen.getByRole("listbox", { name: /Detected weaknesses/i })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Apply fix & rescan/i }));
    expect(current).not.toBe("Password1!");
    rerender(<InspectionScreen password={current} onPasswordChange={() => {}} onNavigate={() => {}} />);
    expect(screen.getByText(/No structural weaknesses detected/i)).toBeTruthy();
  });

  it("Attack Simulator matches common toy password in bounded dictionary run", async () => {
    render(<AttackScreen password="" />);
    fireEvent.click(screen.getByRole("button", { name: /Run bounded simulation/i }));
    expect(await screen.findByText(/Target Matched/i)).toBeTruthy();
  });

  it("Storage Lab proves Base64 decodes without key and Salted SHA-256 differs per user", async () => {
    render(<StorageLabScreen password="MySecret99" />);
    fireEvent.click(screen.getByRole("tab", { name: "Base64" }));
    fireEvent.click(screen.getByRole("tab", { name: "Interact" }));
    await waitFor(() => expect(screen.getByRole("button", { name: /Decode Base64/i })).toBeTruthy());
    fireEvent.click(screen.getByRole("button", { name: /Decode Base64/i }));
    expect(await screen.findByText(/Decoded with zero key/i)).toBeTruthy();

    fireEvent.click(screen.getByRole("tab", { name: "SHA-256 + Salt" }));
    fireEvent.click(screen.getByRole("tab", { name: "Leaked Table" }));
    expect(await screen.findByText(/Distinct stored values/i)).toBeTruthy();
  });

  it("Risk Assessment evaluates Likelihood x Impact on 5x5 matrix", () => {
    render(<RiskScreen password="Password1!" onNavigate={() => {}} />);
    expect(screen.getAllByText("25").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/Critical Risk/i)).toBeTruthy();
  });

  it("Password Improvement generates random & passphrase credentials", () => {
    render(<GeneratorScreen originalPassword="Password1!" onUseInAnalyzer={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: /EFF Passphrase/i }));
    fireEvent.click(screen.getByRole("button", { name: /Generate new passphrase/i }));
    expect(screen.getByLabelText("Generated password").textContent).toContain("-");
  });

  it("Algorithms & Concepts renders and filters course vs original vs beyond syllabus", () => {
    render(<AlgorithmsScreen onNavigate={() => {}} />);
    expect(screen.getAllByText("SHA-256").length).toBeGreaterThanOrEqual(1);
    fireEvent.click(screen.getByRole("button", { name: "Ours" }));
    expect(screen.getAllByText(/Rule-Based Pattern Detection/i).length).toBeGreaterThanOrEqual(1);
  });
});
