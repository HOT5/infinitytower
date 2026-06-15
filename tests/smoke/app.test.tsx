import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { App } from "../../src/ui/App";

describe("App smoke (US1)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders the character, combat view, and Punch action", () => {
    render(<App />);
    expect(screen.getByText("Infinity Tower")).toBeInTheDocument();
    expect(screen.getByText(/Spirit Stones/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /punch/i })).toBeInTheDocument();
  });

  it("reduces the enemy's HP and awards XP when Punch is clicked", () => {
    render(<App />);
    // First enemy is a grunt L1 with 20 HP; the starter dao deals 20 damage → defeat.
    const before = screen.getByLabelText("Combat").textContent ?? "";
    expect(before).toMatch(/20 \/ 20 HP/);

    fireEvent.click(screen.getByRole("button", { name: /punch/i }));

    // After defeating it, the next enemy is presented and the XP counter advanced.
    const character = screen.getByLabelText("Character").textContent ?? "";
    expect(character).toMatch(/XP 5 \//);
  });
});
