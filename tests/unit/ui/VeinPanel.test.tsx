/**
 * Mine-screen equipped-pickaxe durability indication (037, US1 /
 * contracts/repair-ui-states.md §1, design-notes D1–D2):
 *  - the `.mine-vein__equipped` row carries a compact always-visible
 *    indication (pair + Worn chip, no bar) next to the pickaxe name —
 *    visible at FULL durability too (FR-001 / US1 s1,s3);
 *  - the Worn chip appears iff durability drops below the worn band
 *    (FR-002 / US1 s2 — the existing DurabilityReadout worn rule);
 *  - 062 rework: dispatched taps NEVER move the displayed pair — the flat
 *    tap breaks no block (FR-001), so the 059 wear-per-break narrative is
 *    inert on this branch; the live re-render (same element, no
 *    remount/reload) is still asserted;
 *  - auto-miner production leaves the displayed value unchanged
 *    (FR-003 / US1 s5 — engine guarantee, asserted).
 *
 * Seeding uses the established idiom (EquipmentScreen/MineLevelFeedback
 * tests): fake timers + localStorage.clear() + reset dispatch + App render +
 * nav click + act()-wrapped dispatches; the durability seed rides the real
 * save-import path (store.importSave + toEnvelope — the Save/Load screen's
 * own path).
 *
 * CI-only per owner policy — never run Vitest locally.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { App } from "../../../src/ui/App";
import { store } from "../../../src/state/store";
import { createInitialMiningState } from "../../../src/engine/state";
import { toEnvelope } from "../../../src/engine/save/schema";
import { d, ZERO, type Decimal } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";

const ANCHOR = 1_700_000_000_000;

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["Date", "performance", "requestAnimationFrame", "cancelAnimationFrame"],
  });
  vi.setSystemTime(ANCHOR);
  localStorage.clear();
  store.dispatch({ type: "reset" });
});

afterEach(() => {
  vi.useRealTimers();
});

/** Render App and switch to the Mine tab (nav pill — the SwingButton shares
 * the "Mine" name, so the query is scoped to the navigation landmark). */
function renderMine() {
  const { container } = render(<App />);
  fireEvent.click(
    within(screen.getByRole("navigation", { name: "Main navigation" })).getByRole("button", {
      name: "Mine",
    }),
  );
  return container;
}

/** Seed persisted durability through the real save-import path. */
function seedDurability(value: Decimal) {
  const base = createInitialMiningState(miningContent, ANCHOR);
  const starterId = miningContent.tuning.starterPickaxeId;
  const envelope = toEnvelope(
    { ...base, mine: { ...base.mine, pickaxeDurability: { [starterId]: value } } },
    ANCHOR,
  );
  const text = btoa(unescape(encodeURIComponent(JSON.stringify(envelope))));
  act(() => {
    store.importSave(text);
  });
}

const equippedRow = (container: HTMLElement) =>
  container.querySelector(".mine-vein__equipped") as HTMLElement;
const pairText = (row: HTMLElement) =>
  (row.querySelector(".dur-readout__pair") as HTMLElement).textContent;

describe("mine-screen equipped durability indication (037 US1)", () => {
  it("fresh save: indication visible at FULL durability — pair 200 / 200, no Worn chip, no bar, non-interactive", () => {
    const container = renderMine();
    const row = equippedRow(container);
    expect(row).not.toBeNull();
    const starter = miningContent.pickaxes.find(
      (p) => p.id === miningContent.tuning.starterPickaxeId,
    )!;
    expect((row.querySelector(".mine-vein__equipped-name") as HTMLElement).textContent).toBe(
      starter.displayName,
    );
    // FR-001 / US1 s1,s3: the state is visible at full durability…
    expect(pairText(row)).toBe("200 / 200");
    // …and raises no warning element (US1 s3).
    expect(row.querySelectorAll(".dur-chip")).toHaveLength(0);
    // D1: compact form — no progress bar in the equipped row.
    expect(row.querySelectorAll(".bar")).toHaveLength(0);
    // Contract §1.5: non-interactive — the Mine click loop is untouched.
    expect(row.querySelectorAll("button, a")).toHaveLength(0);
  });

  it("worn band: durability below 25% of max shows the Worn chip (US1 s2, FR-002)", () => {
    // 49 < 0.25 × 200 = 50 — the starter tier's worn band.
    seedDurability(d(49));
    const container = renderMine();
    const row = equippedRow(container);
    expect(pairText(row)).toBe("49 / 200");
    const chip = row.querySelector(".dur-chip") as HTMLElement;
    expect(chip).not.toBeNull();
    expect(chip.textContent).toBe("Worn");
  });

  it("062: dispatched taps never move the displayed pair — the same row element re-renders live, no remount/reload", () => {
    const container = renderMine();
    const row = equippedRow(container);
    expect(pairText(row)).toBe("200 / 200");

    // 062: the flat tap (FR-001) breaks no block, so the wear pair never
    // moves — the old 059 "break decrements the pair live" assertion is
    // re-pointed to that inertness. The live re-render is still asserted:
    // every tap re-renders the SAME element (no remount/reload).
    for (let i = 0; i < 5; i++) {
      act(() => {
        store.dispatch({ type: "swing" });
      });
      expect(equippedRow(container)).toBe(row);
      expect(pairText(row)).toBe("200 / 200");
    }

    // Still above the band → no chip (quickstart §2).
    expect(row.querySelectorAll(".dur-chip")).toHaveLength(0);
  });

  it("auto-miner production leaves the displayed durability unchanged (FR-003 / US1 s5)", () => {
    seedDurability(d(199));
    const container = renderMine();
    const row = equippedRow(container);
    expect(pairText(row)).toBe("199 / 200");

    // Grant + assign a crawler, then run 30s of production through the tick.
    act(() => {
      store.dispatch({ type: "adminGrant", grant: { kind: "miner", minerTierId: "crawler" } });
    });
    act(() => {
      store.dispatch({
        type: "assignMinerShaft",
        minerTierId: "crawler",
        shaftId: miningContent.tuning.starterMineId,
      });
    });
    act(() => {
      store.dispatch({ type: "tick", nowMs: ANCHOR + 30_000 });
    });

    // Production actually happened (the robot backpack filled)…
    const produced = Object.values(store.getState().mine.ownedMiners[0].inventory).reduce(
      (a, x) => a.add(x),
      ZERO,
    );
    expect(produced.gt(ZERO)).toBe(true);
    // …and the equipped display did not move — robots never wear the tool
    // (applyWear routes through the player-swing reducer only).
    expect(pairText(row)).toBe("199 / 200");
    expect(row.querySelectorAll(".dur-chip")).toHaveLength(0);
  });
});