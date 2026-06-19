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
    // Home is the default screen → compact player status + mob fighter + Attack are present.
    const status = screen.getByLabelText("Player status").textContent ?? "";
    expect(status).toMatch(/Lv\s*\d/);
    expect(status).toMatch(/HP/);
    expect(screen.getByLabelText("Combat")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /attack/i })).toBeInTheDocument();
  });

  it("advances the fight when Attack is clicked on the Home screen", () => {
    render(<App />);
    // The current enemy is generated from the zone's dynamic encounter (RNG-chosen roster),
    // so assert on behavior, not exact stats: one Attack changes the combat state — the enemy
    // loses HP, or it is defeated and the next enemy appears.
    const combat = () => screen.getByLabelText("Combat").textContent ?? "";
    const before = combat();

    fireEvent.click(screen.getByRole("button", { name: /attack/i }));

    expect(combat()).not.toBe(before);
  });

  it("navigates to the Stats screen showing the full sheet, grown XP, and resources", () => {
    render(<App />);
    // Attack enough times to guarantee at least one kill (zone enemies have 20–60 HP vs the
    // starter's attack 20), which grows XP regardless of the RNG-chosen roster.
    for (let i = 0; i < 50; i++) {
      fireEvent.click(screen.getByRole("button", { name: /attack/i }));
    }
    // Navigate Home → Stats via the icon nav.
    fireEvent.click(screen.getByRole("button", { name: "Stats" }));

    const character = screen.getByLabelText("Character").textContent ?? "";
    expect(character).not.toContain("XP 0 / 100"); // XP grew from the pristine start
    expect(character).toMatch(/STR/); // full sheet (not the compact Home subset)
    expect(character).toMatch(/Attack/);
    // The resource summary lives on the Stats screen (no separate Inventory).
    expect(screen.getByLabelText("Resources")).toBeInTheDocument();
    // The compact Home status is not rendered while on the Stats screen.
    expect(screen.queryByLabelText("Player status")).toBeNull();
  });
});
