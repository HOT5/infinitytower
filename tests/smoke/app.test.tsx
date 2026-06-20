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

  it("renders the app inside the fixed 1280×720 stage wrapper (US1)", () => {
    const { container } = render(<App />);
    const backdrop = container.querySelector(".viewport-backdrop");
    const stage = container.querySelector(".stage");
    expect(backdrop).not.toBeNull();
    expect(stage).not.toBeNull();
    // The app shell renders inside the fixed stage…
    expect(stage?.querySelector(".app-shell")).not.toBeNull();
    // …and the app still mounts (stable title present, seed-independent).
    expect(screen.getByText("Infinity Tower")).toBeInTheDocument();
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

describe("App smoke (feature 007 — static HUD)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("moves combat skills to their own Skills tab (US2)", () => {
    render(<App />);
    // Skills are no longer on Home...
    expect(screen.queryByLabelText("Combat skills")).toBeNull();
    // ...but a Skills nav destination exists and opens the skills list.
    fireEvent.click(screen.getByRole("button", { name: "Skills" }));
    expect(screen.getByLabelText("Combat skills")).toBeInTheDocument();
    // Home's combat view is not shown while on the Skills screen.
    expect(screen.queryByLabelText("Combat")).toBeNull();
  });

  it("shows a current-zone banner with the zone name and enemies-left (US3)", () => {
    render(<App />);
    const banner = screen.getByLabelText("Current zone").textContent ?? "";
    expect(banner).toMatch(/\d+\s+(enemy|enemies)\s+left/);
    expect(banner.replace(/\d+\s+(enemy|enemies)\s+left/, "").trim().length).toBeGreaterThan(0);
  });

  it("shows a single player Attack stat on the status panel and one Attack action (FR-003)", () => {
    render(<App />);
    const status = screen.getByLabelText("Player status").textContent ?? "";
    // The player's Attack (base + skills, folded via effective attributes) is shown once here.
    expect(status).toMatch(/Attack/i);
    // Home exposes exactly one Attack action button — the combat punch (no duplicate attack).
    expect(screen.getAllByRole("button", { name: "Attack" })).toHaveLength(1);
  });

  it("renders a live XP progress bar on the player panel (US5)", () => {
    const { container } = render(<App />);
    const bar = container.querySelector("progress.xp-bar") as HTMLProgressElement | null;
    expect(bar).not.toBeNull();
    if (bar) {
      expect(bar.max).toBe(100);
      expect(bar.value).toBeGreaterThanOrEqual(0);
      expect(bar.value).toBeLessThanOrEqual(100);
    }
  });
});
