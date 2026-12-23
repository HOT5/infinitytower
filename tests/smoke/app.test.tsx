/**
 * App smoke — v6 multi-channel + market (013-ore-veins-market US1).
 * Updated for 014-ui-nav-redesign: sidebar navigation + dedicated screens.
 *
 * Navigation: sidebar buttons "Mine" | "Inventory" | "Equipment" | "Market"
 * switch the active screen. The Mine screen SwingButton is also named "Mine"
 * (aria-label), so use within(.screen-area) to scope swing-button queries.
 *
 * Market settlement now runs in App's background rAF ticker (FR-016),
 * independent of which screen is active. MarketPanel's onSettle is a no-op.
 */
import { beforeEach, describe, expect, it, vi, afterEach } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { App } from "../../src/ui/App";
import { store } from "../../src/state/store";
import { content } from "../../src/content";
import { ZERO } from "../../src/lib/decimal";

// Word boundaries: textContent concatenates adjacent text nodes with no
// separator, so a bare substring match fires on innocent words ("Shop",
// "ResearchPrestige" -> "hP"). Combat words are whole words, not substrings.
const COMBAT_FORBIDDEN = /\b(HP|attack|defen[cs]e|enemy|enemies|skill|dao|spirit\s*stones?|tower|floor|zone)\b/i;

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
  it("mounts sidebar with five entries; each screen shows its ARIA-labelled surface", () => {
    const { container } = render(<App />);
    const nav = container.querySelector(".topbar-nav")!;
    const navEl = nav as HTMLElement;

    // Tab nav entries
    expect(within(navEl).getByRole("button", { name: "Mine" })).toBeInTheDocument();
    expect(within(navEl).getByRole("button", { name: "Inventory" })).toBeInTheDocument();
    expect(within(navEl).getByRole("button", { name: "Equipment" })).toBeInTheDocument();
    expect(within(navEl).getByRole("button", { name: "Store" })).toBeInTheDocument();
    expect(within(navEl).getByRole("button", { name: "Market" })).toBeInTheDocument();

    // Mine screen (default): vein + swing button
    const screenArea = container.querySelector(".screen-area") as HTMLElement;
    expect(screen.getByLabelText("Vein")).toBeInTheDocument();
    expect(within(screenArea).getByRole("button", { name: "Mine" })).toBeInTheDocument();

    // Inventory screen
    fireEvent.click(within(navEl).getByRole("button", { name: "Inventory" }));
    expect(screen.getByLabelText("Inventory")).toBeInTheDocument();

    // Equipment screen — shows equipped slot
    fireEvent.click(within(navEl).getByRole("button", { name: "Equipment" }));
    expect(screen.getByLabelText("Equipment")).toBeInTheDocument();

    // Market screen
    fireEvent.click(within(navEl).getByRole("button", { name: "Market" }));
    expect(screen.getByLabelText("Market")).toBeInTheDocument();
  });

  it("renders the app inside the fixed 1280×720 stage wrapper (feature 008 preserved)", () => {
    const { container } = render(<App />);
    expect(container.querySelector(".viewport-backdrop")).not.toBeNull();
    expect(container.querySelector(".stage")).not.toBeNull();
    expect(container.querySelector(".stage .app-shell")).not.toBeNull();
  });

  it("Vein renders ≥ 2 per-channel rows; Inventory screen renders ≥ 2 channel rows", () => {
    const { container } = render(<App />);
    expect(container.querySelectorAll(".vein-channel").length).toBeGreaterThanOrEqual(2);

    fireEvent.click(screen.getByRole("button", { name: "Inventory" }));
    expect(container.querySelectorAll(".inv-card--undiscovered").length).toBeGreaterThanOrEqual(2);
  });

  it("Market screen shows current per-channel prices + a 'Next update in MM:SS' line", () => {
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Market" }));
    expect(container.querySelectorAll(".mkt-row").length).toBeGreaterThanOrEqual(2);
    const countdownText = container.querySelector(".mine-market__countdown")?.textContent ?? "";
    expect(countdownText).toMatch(/Next update in\s+\d{2}:\d{2}/);
  });

  it("starts a fresh game with the starter coal grant + 0 credits + a filled vein (Σremaining ∈ [70, 180])", () => {
    render(<App />);
    expect(totalInventoryFromStore()).toBe(Number(content.tuning.starterCoalGrant.qty.toString()));
    expect(store.getState().mine.credits.toString()).toBe("0");
    const remaining = totalRemainingFromStore();
    expect(remaining).toBeGreaterThanOrEqual(70);
    expect(remaining).toBeLessThanOrEqual(180);
  });

  it("shows the game title in the header", () => {
    const { container } = render(<App />);
    expect(container.querySelector(".brand-title")?.textContent).toBe("Infinity Miner");
  });

  it("shows deeper shafts as locked in selector on fresh save", () => {
    render(<App />);
    // 036: three tier-grouped shafts — the paid tiers render locked.
    expect(screen.getByRole("button", { name: /Iron Shafts/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Gold Shafts/i })).toBeDisabled();
  });

  it("allows manual switching when a shaft is unlocked", () => {
    const raw = decodeURIComponent(escape(atob(store.exportSave())));
    const env = JSON.parse(raw) as {
      version: number;
      savedAt: number;
      state: { mine: { unlockedShaftIds: string[]; activeShaftId: string; activeMineId: string } };
    };
    env.state.mine.unlockedShaftIds = ["tier-1", "tier-2"];
    env.state.mine.activeShaftId = "tier-1";
    env.state.mine.activeMineId = "tier-1";
    store.importSave(btoa(unescape(encodeURIComponent(JSON.stringify(env)))));
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /Iron Shafts/i }));
    // Active shaft gets the --active modifier class
    expect(container.querySelector(".shaft-selector__item--active")?.textContent).toMatch(/Iron Shafts/i);
  });
});

describe("App smoke — flat-tap loop (062)", () => {
  it("coal rises by exactly tapYield.qty per tap and the vein never spends (FR-001)", () => {
    const { container } = render(<App />);
    const startCoal = totalInventoryFromStore();
    expect(startCoal).toBe(Number(content.tuning.starterCoalGrant.qty.toString()));
    const startRemaining = totalRemainingFromStore();
    expect(startRemaining).toBeGreaterThanOrEqual(70);
    expect(startRemaining).toBeLessThanOrEqual(180);

    const screenArea = container.querySelector(".screen-area")!;
    const mineBtn = within(screenArea as HTMLElement).getByRole("button", { name: "Mine" });
    const taps = 6;
    for (let i = 0; i < taps; i++) fireEvent.click(mineBtn);

    const tapQty = Number(content.tuning.tapYield.qty.toString());
    expect(totalInventoryFromStore()).toBe(startCoal + taps * tapQty);
    expect(totalRemainingFromStore()).toBe(startRemaining);
  });

  it("renders a per-tap receipt matching /^\\+\\d+\\s+[A-Z][A-Z\\s-]+$/ after a tap (062: the float-pop IS the tap feedback)", () => {
    const { container } = render(<App />);
    const screenArea = container.querySelector(".screen-area")!;
    const mineBtn = within(screenArea as HTMLElement).getByRole("button", { name: "Mine" });
    fireEvent.click(mineBtn);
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

describe("App smoke — coal-era loop (062)", () => {
  it("tap → coal rises → generators burn it → starvation visible with the fix → buy a generator at the authored price", () => {
    const { container } = render(<App />);
    const mineArea = () => container.querySelector(".screen-area") as HTMLElement;
    const mineBtn = () => within(mineArea()).getByRole("button", { name: "Mine" });
    const buyBtn = () => within(mineArea()).getByRole("button", { name: /Buy a generator/i });
    const startCoal = Number(content.tuning.starterCoalGrant.qty.toString());
    const tapQty = Number(content.tuning.tapYield.qty.toString());

    for (let i = 0; i < 5; i++) fireEvent.click(mineBtn());
    expect(totalInventoryFromStore()).toBe(startCoal + 5 * tapQty);

    act(() => {
      store.dispatch({ type: "tick", nowMs: store.getState().lastTick + 25_000 });
    });
    expect(totalInventoryFromStore()).toBe(0);

    const strip = container.querySelector(".power-strip") as HTMLElement;
    expect(strip.className).toContain("power-strip--starved");
    expect(strip.textContent).toContain("Starved");
    expect(strip.textContent).toContain("tap Mine");

    expect(buyBtn()).toBeDisabled();
    act(() => {
      store.dispatch({ type: "adminGrant", grant: { kind: "ore", oreId: content.tuning.tapYield.oreId, amount: 20 } });
    });
    expect(buyBtn()).not.toBeDisabled();
    fireEvent.click(buyBtn());
    expect(store.getState().mine.power?.generatorCount).toBe(2);
    expect(totalInventoryFromStore()).toBe(startCoal + 5 * tapQty - 25 + 20 - 15);
  });

  it("Sell All is disabled on a fresh coal-only stock (the fuel-bound channel never converts) and Craft is disabled without materials", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Market" }));
    expect(screen.getByRole("button", { name: "Sell all ore" })).toBeDisabled();

    // 028: the next-tier action is Craft (no credit purchase anywhere) and
    // it stays disabled while the live stock is short of the recipe.
    fireEvent.click(screen.getByRole("button", { name: "Equipment" }));
    expect(screen.getByRole("button", { name: "Craft" })).toBeDisabled();
  });
});

describe("App smoke — US3 periodic market reset", () => {
  afterEach(() => vi.useRealTimers());

  it("after a tick interval elapses, prices re-roll and countdown resets", () => {
    vi.useFakeTimers({
      toFake: ["Date", "performance", "requestAnimationFrame", "cancelAnimationFrame"],
    });
    const ANCHOR = 1_700_000_000_000;
    vi.setSystemTime(ANCHOR);
    store.dispatch({ type: "reset" });

    const { container } = render(<App />);
    const TICK = content.marketTuning.tickIntervalMs;

    // Navigate to Market to see countdown
    fireEvent.click(screen.getByRole("button", { name: "Market" }));

    const priceRow = () =>
      Array.from(container.querySelectorAll(".mkt-row__price"))
        .map((n) => n.textContent ?? "")
        .join("|");
    const countdownText = () =>
      container.querySelector(".mine-market__countdown-time")?.textContent ?? "";

    const startTickCount = store.getState().market.tickCount;
    expect(countdownText()).toMatch(/^\d{2}:\d{2}$/);

    vi.setSystemTime(store.getState().market.lastTickMs + TICK + 1);
    act(() => {
      vi.advanceTimersByTime(100);
    });

    expect(store.getState().market.tickCount).toBeGreaterThan(startTickCount);
    expect(countdownText()).not.toBe("00:00");
    expect(priceRow()).toBe(
      content.oreTypes
        .filter((o) => !o.fuelBound)
        .map((o) => `${store.getState().market.prices[o.id].toString()} cr`)
        .join("|"),
    );
  });
});
