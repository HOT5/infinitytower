/**
 * App smoke — v6 multi-channel + market (013-ore-veins-market US1).
 *
 * Covers (binding smoke contract — design-notes.md §7):
 *  - the four ARIA-labelled surfaces (Vein, Swing, Inventory, Pickaxes) mount
 *  - the new Market panel mounts (aria-label="Market")
 *  - viewport scaffolding (.viewport-backdrop / .stage / .app-shell) intact
 *  - Sell All button reachable via aria-label="Sell all ore" (label preserved
 *    after the move from Inventory → MarketPanel — FR-024)
 *  - VeinPanel renders ≥ 2 channel rows (.vein-channel count ≥ 2)
 *  - Inventory renders ≥ 2 channel rows (.inventory-channel count ≥ 2)
 *  - Swing receipt matches /^\+\d+\s+[A-Z][A-Z\s-]+$/ (e.g. "+3 COPPER",
 *    "+5 IRON ORE") after one swing
 *  - "Next update in MM:SS" text present in MarketPanel
 *  - Combat regex gate (012 verbatim) — no legacy combat words leak through
 *  - Sell + buy round-trip works using state.market.prices (v6 dynamic pricing)
 *
 * v6 expectations vs v5:
 *  - Vein composition is per-channel — total remaining derived from
 *    summing per-channel values, not a single aggregate selector
 *  - Sell All credits = Σ(inventory[c] × prices[c]) — read from live state
 *  - Receipt shows the picked CHANNEL name (uppercase), not "ore"
 *
 * IMPORTANT: localStorage is cleared in beforeEach so the store always boots
 * a fresh `createInitialMiningState(content, nowMs)` rather than rehydrating
 * a previous test's autosave. The store is a module-level singleton, so
 * `localStorage.clear()` alone is not enough — we force `reset` to re-seed
 * the in-memory state from a fresh `Date.now()` seed.
 */
import { beforeEach, describe, expect, it, vi, afterEach } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { App } from "../../src/ui/App";
import { store } from "../../src/state/store";
import { content } from "../../src/content";
import { ZERO } from "../../src/lib/decimal";

const COMBAT_FORBIDDEN = /HP|attack|defen[cs]e|enemy|enemies|skill|dao|spirit\s*stones?|tower|floor|zone/i;

/** Σ per-channel `state.mine.inventory` (helper, store-direct read). */
function totalInventoryFromStore(): number {
  const inv = store.getState().mine.inventory;
  let n = 0;
  for (const ore of content.oreTypes) {
    n += Number((inv[ore.id] ?? ZERO).toString());
  }
  return n;
}

/** Σ per-channel `state.mine.sites[*].remaining` for the first/only site. */
function totalRemainingFromStore(): number {
  const state = store.getState();
  const mine = content.mines.find((m) => m.id === state.mine.activeMineId)!;
  const site = state.mine.sites[mine.sites[0].id];
  let n = 0;
  for (const v of Object.values(site.remaining)) n += Number(v.toString());
  return n;
}

beforeEach(() => {
  localStorage.clear();
  store.dispatch({ type: "reset" }); // re-seed the singleton store
});

describe("App smoke — mining shell", () => {
  it("mounts the four ARIA-labelled surfaces of the MineScreen + Market", () => {
    render(<App />);
    expect(screen.getByRole("button", { name: "Swing" })).toBeInTheDocument();
    expect(screen.getByLabelText("Vein")).toBeInTheDocument();
    expect(screen.getByLabelText("Inventory")).toBeInTheDocument();
    expect(screen.getByLabelText("Pickaxes")).toBeInTheDocument();
    expect(screen.getByLabelText("Market")).toBeInTheDocument();
  });

  it("renders the app inside the fixed 1280×720 stage wrapper (feature 008 preserved)", () => {
    const { container } = render(<App />);
    expect(container.querySelector(".viewport-backdrop")).not.toBeNull();
    expect(container.querySelector(".stage")).not.toBeNull();
    expect(container.querySelector(".stage .app-shell")).not.toBeNull();
  });

  it("Vein + Inventory each render ≥ 2 per-channel rows (multi-channel proof)", () => {
    const { container } = render(<App />);
    expect(container.querySelectorAll(".vein-channel").length).toBeGreaterThanOrEqual(2);
    expect(container.querySelectorAll(".inventory-channel").length).toBeGreaterThanOrEqual(2);
  });

  it("Market panel shows current per-channel prices + a 'Next update in MM:SS' line", () => {
    const { container } = render(<App />);
    // ≥ 2 price rows visible
    expect(container.querySelectorAll(".market-channel").length).toBeGreaterThanOrEqual(2);
    // Countdown line present, matches "Next update in MM:SS" format
    const countdownText = container.querySelector(".mine-market__countdown")?.textContent ?? "";
    expect(countdownText).toMatch(/Next update in\s+\d{2}:\d{2}/);
  });

  it("starts a fresh game with 0 ore + 0 credits + a filled vein (Σremaining ∈ [70, 180])", () => {
    render(<App />);
    expect(totalInventoryFromStore()).toBe(0);
    expect(store.getState().mine.credits.toString()).toBe("0");
    const remaining = totalRemainingFromStore();
    expect(remaining).toBeGreaterThanOrEqual(70);
    expect(remaining).toBeLessThanOrEqual(180);
  });

  it("shows the active mine's displayName as the header title", () => {
    render(<App />);
    expect(screen.getByText("Abandoned Mine")).toBeInTheDocument();
  });
});

describe("App smoke — swing loop", () => {
  it("increments ore AND decrements the vein by the same total delta when Swing is clicked", () => {
    render(<App />);
    expect(totalInventoryFromStore()).toBe(0);
    const startRemaining = totalRemainingFromStore();
    expect(startRemaining).toBeGreaterThanOrEqual(70);
    expect(startRemaining).toBeLessThanOrEqual(180);

    fireEvent.click(screen.getByRole("button", { name: "Swing" }));

    const oreAfter = totalInventoryFromStore();
    const remainingAfter = totalRemainingFromStore();
    // Rusty pickaxe yields 1–2 per swing — total inventory delta lands there.
    expect(oreAfter).toBeGreaterThanOrEqual(1);
    expect(oreAfter).toBeLessThanOrEqual(2);
    // Σremaining decrement matches the total yield exactly (FR-007 per-channel clamp).
    expect(startRemaining - remainingAfter).toBe(oreAfter);
  });

  it("renders a per-channel receipt matching /^\\+\\d+\\s+[A-Z][A-Z\\s-]+$/ after one swing", () => {
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Swing" }));
    const popText = container.querySelector(".float-pop")?.textContent?.trim() ?? "";
    expect(popText).toMatch(/^\+\d+\s+[A-Z][A-Z\s-]+$/);
  });
});

describe("App smoke — hard-reset combat regex gate", () => {
  it("renders nothing matching any legacy combat word", () => {
    const { container } = render(<App />);
    const text = container.textContent ?? "";
    const match = text.match(COMBAT_FORBIDDEN);
    if (match) {
      throw new Error(
        `Combat word "${match[0]}" leaked into the mining UI. ` +
          `Phase 2 hard-reset must remove every combat trace.`,
      );
    }
    expect(match).toBeNull();
  });
});

describe("App smoke — sell + buy round-trip", () => {
  it("swing N → Sell All → Buy Iron → next swing lands in iron's 3–5 range (FR-008..FR-013)", () => {
    render(<App />);
    const swing = screen.getByRole("button", { name: "Swing" });

    // 30 swings of rusty (1–2 ore each, weighted by per-channel remaining).
    // Test is seed-independent — we read expected credits from live state.
    for (let i = 0; i < 30; i++) fireEvent.click(swing);

    const oreBeforeSell = totalInventoryFromStore();
    expect(oreBeforeSell).toBeGreaterThanOrEqual(30); // ≥ 1 ore × 30 swings

    // Compute expected credits dynamically from the live multi-channel state
    // — matches engine/economy.ts::sellAll exactly (Σ inventory[c] × prices[c]).
    const stateBeforeSell = store.getState();
    let expectedCredits = ZERO;
    for (const ore of content.oreTypes) {
      const bal = stateBeforeSell.mine.inventory[ore.id] ?? ZERO;
      const price = stateBeforeSell.market.prices[ore.id] ?? ZERO;
      expectedCredits = expectedCredits.add(bal.mul(price));
    }

    // Sell All — every channel → 0, credits → Σ inventory[c] × prices[c].
    fireEvent.click(screen.getByRole("button", { name: "Sell all ore" }));
    expect(totalInventoryFromStore()).toBe(0);
    expect(store.getState().mine.credits.toString()).toBe(expectedCredits.toString());

    // Iron is "next-up" from Rusty → Buy button enabled.
    const buyIron = screen.getByRole("button", { name: "Buy Iron Pickaxe" });
    expect(buyIron).not.toBeDisabled();
    const creditsBeforeBuy = Number(store.getState().mine.credits.toString());
    fireEvent.click(buyIron);

    // Iron now equipped → Buy button gone, "Equipped" tag appears.
    expect(screen.queryByRole("button", { name: "Buy Iron Pickaxe" })).toBeNull();
    expect(screen.getAllByText("Equipped").length).toBe(1);
    expect(Number(store.getState().mine.credits.toString())).toBe(creditsBeforeBuy - 10);

    // Next swing yield must land in Iron's [3, 5] band — proves equipped
    // tier feeds into resolve(). A rusty-still-equipped bug would show 1 or 2.
    const oreBeforeIronSwing = totalInventoryFromStore();
    fireEvent.click(swing);
    const yieldThisSwing = totalInventoryFromStore() - oreBeforeIronSwing;
    expect(yieldThisSwing).toBeGreaterThanOrEqual(3);
    expect(yieldThisSwing).toBeLessThanOrEqual(5);
  });

  it("Sell All is disabled when ore is 0 and Buy Iron is disabled when credits < cost", () => {
    render(<App />);
    expect(screen.getByRole("button", { name: "Sell all ore" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Buy Iron Pickaxe" })).toBeDisabled();
  });
});

describe("App smoke — US3 periodic market reset", () => {
  afterEach(() => vi.useRealTimers());

  it("after a tick interval elapses, prices re-roll and countdown resets", () => {
    // Enable fake timers BEFORE render so the rAF scheduled in MarketPanel's
    // useEffect is the fake one. `Date.now()` inside the store's reducer is
    // also the fake one — pin it to a stable anchor first.
    vi.useFakeTimers({
      toFake: ["Date", "performance", "requestAnimationFrame", "cancelAnimationFrame"],
    });
    const ANCHOR = 1_700_000_000_000;
    vi.setSystemTime(ANCHOR);
    // Re-seed the singleton store under the fake clock so market.lastTickMs
    // anchors to ANCHOR + TICK (createInitialMiningState seeds one synthetic
    // tick at +TICK).
    store.dispatch({ type: "reset" });

    const { container } = render(<App />);
    const TICK = content.marketTuning.tickIntervalMs;
    const priceRow = () =>
      Array.from(container.querySelectorAll(".market-channel__price"))
        .map((n) => n.textContent ?? "")
        .join("|");
    const countdownText = () =>
      container.querySelector(".mine-market__countdown-time")?.textContent ?? "";

    const startTickCount = store.getState().market.tickCount;
    expect(countdownText()).toMatch(/^\d{2}:\d{2}$/);

    // Advance past one full market tick boundary.
    vi.setSystemTime(store.getState().market.lastTickMs + TICK + 1);
    act(() => {
      vi.advanceTimersByTime(100);
    });

    expect(store.getState().market.tickCount).toBeGreaterThan(startTickCount);
    expect(countdownText()).not.toBe("00:00");
    expect(priceRow()).toBe(
      content.oreTypes
        .map((o) => `${store.getState().market.prices[o.id].toString()} cr`)
        .join("|"),
    );
  });
});
