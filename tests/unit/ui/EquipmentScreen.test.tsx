/**
 * EquipmentScreen next-tier card (034-pickaxe-card-mats-dedup) per
 * contracts/ui-contract.md §1 (SC-001/SC-002):
 *  - the crafting requirements render EXACTLY ONCE — the full Materials
 *    stat row inside `.eq-card__stats`; the old below-Craft `shortOnly`
 *    duplicate row (and its `.eq-craft-missing` class) is deleted (FR-001/002);
 *  - every affordability state keeps the single stat-list row: all short →
 *    2 × `--short` chips + disabled Craft; partially short → both entries
 *    listed (1 `--ok` + 1 `--short`), still disabled; fully covered →
 *    0 short chips + enabled Craft (FR-005);
 *  - the red case fails against the pre-fix duplicated markup: the below-
 *    button row adds a second `.mat-row` / extra `--short` chips.
 *
 * Seeding uses the established idiom (FurnaceScreen.test.tsx): fake timers +
 * localStorage.clear() + reset dispatch + App render + nav click +
 * act()-wrapped adminGrant dispatches.
 *
 * CI-only per owner policy — never run Vitest locally.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { App } from "../../../src/ui/App";
import { store } from "../../../src/state/store";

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

/** Render App and switch to the Equipment tab. */
function renderEquipment() {
  const { container } = render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Equipment" }));
  return container;
}

function grantOre(oreId: string, amount: number) {
  act(() => {
    store.dispatch({ type: "adminGrant", grant: { kind: "ore", oreId, amount } });
  });
}

describe("EquipmentScreen next-tier card — requirements exactly once (034)", () => {
  it("all entries short (fresh save): one materials row inside the stat list, 2 short chips, Craft disabled, no below-button row", () => {
    const container = renderEquipment();
    const preview = container.querySelector(".eq-upgrade-preview") as HTMLElement;
    // SC-001: exactly one .mat-row in the whole card…
    expect(preview.querySelectorAll(".mat-row")).toHaveLength(1);
    // …and it is the Materials stat row inside the stat list.
    const stats = preview.querySelector(".eq-card__stats") as HTMLElement;
    expect(stats.querySelector(".mat-row")).not.toBeNull();
    // Full row lists BOTH recipe entries, each flagged short (fresh save:
    // iron recipe = chalcopyrite 30 + coal 15, stock 0).
    const chips = preview.querySelectorAll(".mat-row__item");
    expect(chips).toHaveLength(2);
    expect(preview.querySelectorAll(".mat-row__item--short")).toHaveLength(2);
    expect(preview.querySelectorAll(".mat-row__item--ok")).toHaveLength(0);
    // The deleted duplicate row leaves zero nodes behind.
    expect(container.querySelectorAll(".eq-craft-missing")).toHaveLength(0);
    // FR-005: unaffordable → Craft present but disabled.
    const craft = screen.getByRole("button", { name: "Craft" });
    expect(craft).toBeInTheDocument();
    expect(craft).toBeDisabled();
  });

  it("partially short: one row lists both entries (1 ok + 1 short), Craft stays disabled, no below-button row", () => {
    const container = renderEquipment();
    // Cover chalcopyrite only (need 30); coal 15 stays short.
    grantOre("chalcopyrite", 30);
    const preview = container.querySelector(".eq-upgrade-preview") as HTMLElement;
    expect(preview.querySelectorAll(".mat-row")).toHaveLength(1);
    expect(preview.querySelectorAll(".mat-row__item")).toHaveLength(2);
    expect(preview.querySelectorAll(".mat-row__item--ok")).toHaveLength(1);
    expect(preview.querySelectorAll(".mat-row__item--short")).toHaveLength(1);
    expect(container.querySelectorAll(".eq-craft-missing")).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Craft" })).toBeDisabled();
  });

  it("fully covered: one row, all chips ok, Craft enabled", () => {
    const container = renderEquipment();
    grantOre("chalcopyrite", 30);
    grantOre("coal", 15);
    const preview = container.querySelector(".eq-upgrade-preview") as HTMLElement;
    expect(preview.querySelectorAll(".mat-row")).toHaveLength(1);
    expect(preview.querySelectorAll(".mat-row__item--ok")).toHaveLength(2);
    expect(preview.querySelectorAll(".mat-row__item--short")).toHaveLength(0);
    expect(container.querySelectorAll(".eq-craft-missing")).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Craft" })).toBeEnabled();
  });
});