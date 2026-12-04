// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { HashPanel } from "../src/features/analyzer/HashPanel";
import { canUse3D } from "../src/utils/webgl";

afterEach(cleanup);
describe("hash panel (2D path)", () => {
  it("shows the real SHA-256 of abc", async () => {
    render(<HashPanel password="abc" />);
    await waitFor(() => expect(screen.getByLabelText("SHA-256 digest").textContent).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"));
  });
  it("avalanche demo reports flipped bits", async () => {
    render(<HashPanel password="abc" />);
    await waitFor(() => expect(screen.getByLabelText("SHA-256 digest").textContent?.length).toBe(64));
    fireEvent.click(screen.getByRole("button", { name: /change one character/i }));
    expect(await screen.findByText(/of 256 bits flipped/)).toBeTruthy();
  });
  it("renders nothing for an empty password", () => { const { container } = render(<HashPanel password="" />); expect(container.textContent).toBe(""); });
  it("3D is off without WebGL (jsdom) so 2D fallback is used", () => expect(canUse3D()).toBe(false));
});
