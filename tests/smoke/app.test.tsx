import { beforeEach, describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { App } from "../../src/ui/App";
import { store } from "../../src/state/store";
import { miningContent } from "../../src/content/mining";
import { steamContent } from "../../src/content/steam";
import { createInitialMiningState } from "../../src/engine/state";
import { createInitialSteamState } from "../../src/engine/steam";
import { SAVE_KEY, STEAM_SAVE_KEY, toEnvelope, toSteamEnvelope } from "../../src/engine/save/schema";

const COMBAT_FORBIDDEN = /\b(HP|attack|defen[cs]e|enemy|enemies|skill|dao|spirit\s*stones?|tower|floor|zone)\b/i;
const VEIN_PANEL_IDS = ["forest", "mine", "hand", "workshop"] as const;

beforeEach(() => {
  localStorage.clear();
  store.reinitSteam(0);
  store.reinitVein(0);
});

describe("App routing — every profile lands on the Steam shell", () => {
  it("renders the steam shell for a fresh profile and never the coal stage", () => {
    render(<App />);
    expect(document.querySelector(".steam-screen")).not.toBeNull();
    expect(document.querySelector(".viewport-backdrop")).toBeNull();
    expect(document.querySelector(".app-shell")).toBeNull();
  });

  it("routes a coal-cohort profile to the steam shell with the coal envelope intact", () => {
    const coal = createInitialMiningState(miningContent, 0);
    localStorage.setItem(SAVE_KEY, JSON.stringify(toEnvelope(coal, 0)));
    const bytes = localStorage.getItem(SAVE_KEY);
    store.reinitSteam(0);
    store.reinitVein(0);
    render(<App />);
    expect(document.querySelector(".steam-screen")).not.toBeNull();
    expect(localStorage.getItem(SAVE_KEY)).toBe(bytes);
  });

  it("routes a steam-cohort profile to the steam shell", () => {
    const steam = createInitialSteamState(0, steamContent);
    localStorage.setItem(STEAM_SAVE_KEY, JSON.stringify(toSteamEnvelope(steam, 0)));
    store.reinitSteam(0);
    render(<App />);
    expect(document.querySelector(".steam-screen")).not.toBeNull();
  });
});

describe("App smoke — vein surfaces keep the combat-regex gate", () => {
  it("renders no forbidden combat word on the forest, mine, hand, and workshop panels", () => {
    render(<App />);
    for (const id of VEIN_PANEL_IDS) {
      const panel = document.getElementById(id);
      expect(panel, `panel ${id}`).not.toBeNull();
      const match = (panel?.textContent ?? "").match(COMBAT_FORBIDDEN);
      expect(match, `panel ${id}`).toBeNull();
    }
  });
});