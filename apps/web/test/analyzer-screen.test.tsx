// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/app/App";

afterEach(cleanup);

describe("app shell and analyzer", () => {
  it("renders six workflow screens plus Algorithms in nav", () => {
    render(<App />);
    const navLinks = screen.getAllByRole("link").filter((el) => el.closest("nav"));
    expect(navLinks.length).toBe(7);
  });

  it("analyzes a weak password and flags it across four stations", async () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText("Password to analyze"), { target: { value: "Password1!" } });
    expect(await screen.findByText(/very weak/i, {}, { timeout: 1500 })).toBeTruthy();
    expect(screen.getByLabelText("Four analysis stations")).toBeTruthy();
  });

  it("hides password by default, show toggles", () => {
    render(<App />);
    const input = screen.getByLabelText("Password to analyze") as HTMLInputElement;
    expect(input.type).toBe("password");
    fireEvent.click(screen.getByRole("button", { name: "Show" }));
    expect(input.type).toBe("text");
  });

  it("does not write the password to storage or url", async () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText("Password to analyze"), { target: { value: "CANARY-xyz-123" } });
    await new Promise((r) => setTimeout(r, 300));
    expect(JSON.stringify({ ...localStorage })).not.toContain("CANARY");
    expect(JSON.stringify({ ...sessionStorage })).not.toContain("CANARY");
    expect(location.href).not.toContain("CANARY");
  });
});
