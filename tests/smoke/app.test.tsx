import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { App } from "../../src/ui/App";

describe("App smoke (shell + US1)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders the landscape shell: title, currency, icon nav, and the Home combat view", () => {
    render(<App />);
    expect(screen.getByText("Infinity Tower")).toBeInTheDocument();
    expect(screen.getByText(/Spirit Stones/i)).toBeInTheDocument();
    // Persistent icon navigation.
    expect(screen.getByRole("button", { name: "Home" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tower" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Stats" })).toBeInTheDocument();
    // Home is the default screen → compact player status + mob fighter + Punch are present.
    const status = screen.getByLabelText("Player status").textContent ?? "";
    expect(status).toMatch(/Lv\s*\d/);
    expect(status).toMatch(/HP/);
    expect(screen.getByLabelText("Combat")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /punch/i })).toBeInTheDocument();
  });

  it("advances the fight when Punch is clicked on the Home screen", () => {
    render(<App />);
    // First enemy is a grunt L1 with 20 HP; the starter dao deals 20 damage → defeat.
    const before = screen.getByLabelText("Combat").textContent ?? "";
    expect(before).toMatch(/20 \/ 20 HP/);

    fireEvent.click(screen.getByRole("button", { name: /punch/i }));

    // After defeating it, the next enemy (grunt L2 → 40 HP) is presented.
    const after = screen.getByLabelText("Combat").textContent ?? "";
    expect(after).toMatch(/40 \/ 40 HP/);
  });

  it("navigates to the Stats screen showing the full sheet, grown XP, and resources", () => {
    render(<App />);
    // Punch once on Home to defeat the first enemy and gain 5 XP.
    fireEvent.click(screen.getByRole("button", { name: /punch/i }));
    // Navigate Home → Stats via the icon nav.
    fireEvent.click(screen.getByRole("button", { name: "Stats" }));

    const character = screen.getByLabelText("Character").textContent ?? "";
    expect(character).toMatch(/XP 5 \//); // XP grew and is shown on the full sheet
    expect(character).toMatch(/STR/); // full sheet (not the compact Home subset)
    expect(character).toMatch(/Attack/);
    // The resource summary lives on the Stats screen (no separate Inventory).
    expect(screen.getByLabelText("Resources")).toBeInTheDocument();
    // The compact Home status is not rendered while on the Stats screen.
    expect(screen.queryByLabelText("Player status")).toBeNull();
  });
});
