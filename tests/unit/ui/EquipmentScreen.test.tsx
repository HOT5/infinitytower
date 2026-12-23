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
 * The 037 block (contracts/repair-ui-states.md §2–§3, design-notes D3/D4)
 * covers the always-visible Repair surface: visible + disabled at full
 * durability (never hidden), visible + disabled + red have/need chips when
 * materials are short (counts legible 0/5 → 3/5, SC-002), enabled + green
 * chips when covered, click-repair restores max and consumes exactly, and
 * per-card independence across the owned ladder.
 *
 * Seeding uses the established idiom (FurnaceScreen.test.tsx): fake timers +
 * localStorage.clear() + reset dispatch + App render + nav click +
 * act()-wrapped adminGrant dispatches; durability seeds ride the real
 * save-import path (store.importSave + toEnvelope — MineLevelFeedback
 * precedent).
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
  it("fresh save: chalcopyrite short while the coal grant covers its need — one materials row, 1 short + 1 ok chip, Craft disabled, no below-button row", () => {
    const container = renderEquipment();
    const preview = container.querySelector(".eq-upgrade-preview") as HTMLElement;
    // SC-001: exactly one .mat-row in the whole card…
    expect(preview.querySelectorAll(".mat-row")).toHaveLength(1);
    // …and it is the Materials stat row inside the stat list.
    const stats = preview.querySelector(".eq-card__stats") as HTMLElement;
    expect(stats.querySelector(".mat-row")).not.toBeNull();
    // Iron recipe = chalcopyrite 30 + coal 15; the fresh save carries the
    // starter coal grant, so only the chalcopyrite chip is short.
    const chips = preview.querySelectorAll(".mat-row__item");
    expect(chips).toHaveLength(2);
    expect(preview.querySelectorAll(".mat-row__item--short")).toHaveLength(1);
    expect(preview.querySelectorAll(".mat-row__item--ok")).toHaveLength(1);
    // The deleted duplicate row leaves zero nodes behind.
    expect(container.querySelectorAll(".eq-craft-missing")).toHaveLength(0);
    // FR-005: unaffordable → Craft present but disabled.
    const craft = screen.getByRole("button", { name: "Craft" });
    expect(craft).toBeInTheDocument();
    expect(craft).toBeDisabled();
  });

  it("partially covered: chalcopyrite half-granted stays short while the coal grant covers its need (1 ok + 1 short), Craft disabled, no below-button row", () => {
    const container = renderEquipment();
    // Chalcopyrite 15 of 30 stays short; the fresh coal grant covers the 15.
    grantOre("chalcopyrite", 15);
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

// ---------------------------------------------------------------------------
// 037 — always-visible Repair + have/need materials row (contract §2)
// ---------------------------------------------------------------------------

/** Seed persisted durability/ownership through the real save-import path. */
function seedMine(patch: {
  pickaxeDurability?: Record<string, Decimal>;
  ownedPickaxeIds?: string[];
}) {
  const base = createInitialMiningState(miningContent, ANCHOR);
  const envelope = toEnvelope({ ...base, mine: { ...base.mine, ...patch } }, ANCHOR);
  const text = btoa(unescape(encodeURIComponent(JSON.stringify(envelope))));
  act(() => {
    store.importSave(text);
  });
}

const WOOD = miningContent.pickaxes.find(
  (p) => p.id === miningContent.tuning.starterPickaxeId,
)!; // "Wooden Pickaxe" — 200 max, 5 lignite, worn band < 50

const hero = (container: HTMLElement) =>
  container.querySelector(".eq-hero") as HTMLElement;

/** The owned ladder card whose header names `displayName`. */
function ladderCard(container: HTMLElement, displayName: string) {
  const cards = Array.from(container.querySelectorAll(".eq-ladder-card")) as HTMLElement[];
  const card = cards.find(
    (c) => (c.querySelector(".eq-ladder-card__name") as HTMLElement).textContent === displayName,
  );
  if (!card) throw new Error(`ladder card "${displayName}" not found`);
  return card;
}

const repairBtn = (scope: HTMLElement, displayName: string) =>
  within(scope).getByRole("button", { name: `Repair ${displayName}` });
const pairOf = (scope: HTMLElement) =>
  (scope.querySelector(".dur-readout__pair") as HTMLElement).textContent;
const chipOf = (scope: HTMLElement, index = 0) => {
  const chips = scope.querySelectorAll(".mat-row__item");
  return chips[index] as HTMLElement;
};

describe("EquipmentScreen always-visible Repair (037 US2)", () => {
  it("full durability: Repair VISIBLE + disabled on hero and the owned ladder card; pair at max, no Worn chip (US2 s1–2)", () => {
    const container = renderEquipment();
    // Hero card (FR-004: rendered unconditionally for the owned tool).
    const h = hero(container);
    expect(repairBtn(h, WOOD.displayName)).toBeInTheDocument();
    expect(repairBtn(h, WOOD.displayName)).toBeDisabled();
    // FR-005 full-state language: pair at max, no warning element (D3).
    expect(pairOf(h)).toBe("200 / 200");
    expect(h.querySelectorAll(".dur-chip")).toHaveLength(0);
    // Materials row renders at EVERY state (contract §2.5): 0/5 short chip.
    expect(chipOf(h).textContent).toBe("0/5");
    expect(chipOf(h).classList.contains("mat-row__item--short")).toBe(true);
    // Ladder parity: the owned (equipped) wood card shows the same surface.
    const card = ladderCard(container, WOOD.displayName);
    expect(repairBtn(card, WOOD.displayName)).toBeInTheDocument();
    expect(repairBtn(card, WOOD.displayName)).toBeDisabled();
    expect(pairOf(card)).toBe("200 / 200");
  });

  it("worn + short materials: visible + disabled; red have/need counts legible 0/5 → 3/5 (US2 s4, SC-002)", () => {
    seedMine({ pickaxeDurability: { wood: d(49) } }); // below the 50 band
    const container = renderEquipment();
    const h = hero(container);
    const btn = repairBtn(h, WOOD.displayName);
    expect(btn).toBeInTheDocument();
    expect(btn).toBeDisabled();
    // Worn state visible in the card's own language (D2).
    expect(pairOf(h)).toBe("49 / 200");
    expect(h.querySelector(".dur-chip")).not.toBeNull();
    // Shortfall explicit without clicking (FR-005/FR-006).
    expect(chipOf(h).textContent).toBe("0/5");
    expect(chipOf(h).classList.contains("mat-row__item--short")).toBe(true);
    grantOre("lignite", 3);
    expect(chipOf(h).textContent).toBe("3/5");
    expect(chipOf(h).classList.contains("mat-row__item--short")).toBe(true);
    expect(btn).toBeDisabled();
  });

  it("worn + covered: Repair ENABLED with green ok chips — requirement visible beside the enabled control (US2 s3)", () => {
    seedMine({ pickaxeDurability: { wood: d(49) } });
    const container = renderEquipment();
    grantOre("lignite", 5);
    const h = hero(container);
    expect(repairBtn(h, WOOD.displayName)).toBeEnabled();
    expect(chipOf(h).textContent).toBe("5/5");
    expect(chipOf(h).classList.contains("mat-row__item--ok")).toBe(true);
  });

  it("worn + covered → click Repair: durability restored to max, cost consumed exactly (US2 s5, FR-007)", () => {
    seedMine({ pickaxeDurability: { wood: d(49) } });
    const container = renderEquipment();
    grantOre("lignite", 5);
    const h = hero(container);
    fireEvent.click(repairBtn(h, WOOD.displayName));
    // Full restore (unchanged repair rules — UI-level smoke over the
    // already-tested reducer).
    expect(pairOf(h)).toBe("200 / 200");
    expect(h.querySelectorAll(".dur-chip")).toHaveLength(0);
    // Flat cost consumed EXACTLY: 5 lignite held − 5 spent = 0; nothing else.
    expect(store.getState().mine.inventory.lignite.eq(ZERO)).toBe(true);
    // The ladder card mirrors the restore (same owned tool, own readout).
    expect(pairOf(ladderCard(container, WOOD.displayName))).toBe("200 / 200");
  });

  it("ladder parity: several owned pickaxes at different durability render independent states (US2 s6)", () => {
    seedMine({
      ownedPickaxeIds: ["wood", "iron"],
      pickaxeDurability: { wood: d(49), iron: d(400) },
    });
    const container = renderEquipment();
    grantOre("lignite", 5);
    // Wood card: worn + covered → Worn chip + ENABLED + green 5/5.
    const woodCard = ladderCard(container, "Wooden Pickaxe");
    expect(repairBtn(woodCard, "Wooden Pickaxe")).toBeEnabled();
    expect(woodCard.querySelector(".dur-chip")).not.toBeNull();
    expect(chipOf(woodCard).textContent).toBe("5/5");
    expect(chipOf(woodCard).classList.contains("mat-row__item--ok")).toBe(true);
    // Iron card: FULL → disabled, no Worn chip, and its own 2-entry cost
    // (copper 10 + coal 5) renders one chip per entry — copper short, the
    // fresh coal grant covers its 5.
    const ironCard = ladderCard(container, "Iron Pickaxe");
    expect(repairBtn(ironCard, "Iron Pickaxe")).toBeDisabled();
    expect(ironCard.querySelectorAll(".dur-chip")).toHaveLength(0);
    expect(ironCard.querySelectorAll(".mat-row__item")).toHaveLength(2);
    expect(ironCard.querySelectorAll(".mat-row__item--ok")).toHaveLength(1);
    expect(ironCard.querySelectorAll(".mat-row__item--short")).toHaveLength(1);
  });
});