/**
 * Mining level feedback UI (036, T018 / contracts/mining-xp.md §4–§5, design
 * record R8; 057: the level moved to the top-bar chip): the chip renders the
 * DERIVED level from persisted XP (level is never stored — FR-013); a level-up gain fires ONE
 * toast naming the NEW level; a multi-level jump in a single observed event
 * still fires exactly one toast; level 99 shows MAX.
 *
 * Seeding uses the established idiom (EquipmentScreen/FurnaceScreen tests):
 * fake timers + localStorage.clear() + reset dispatch + App render + nav
 * click + act()-wrapped dispatches. The XP seed rides the real import path
 * (`store.importSave` with a toEnvelope() envelope) — the same path the
 * Save/Load screen uses — so a persisted-XP jump is observed as ONE store
 * event by the component's ref-diff toast logic.
 *
 * CI-only per owner policy — never run Vitest locally.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { App } from "../../../src/ui/App";
import { store } from "../../../src/state/store";
import { createInitialMiningState } from "../../../src/engine/state";
import { LEVEL_XP } from "../../../src/engine/mining/xp";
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

/** Seed persisted miningXp through the real save-import path. */
function seedMiningXp(xp: string) {
  const base = createInitialMiningState(miningContent, ANCHOR);
  // Historical 036 pin (starter site at coal 5/6 hits for a deterministic
  // swing-driven XP gain): 062 inertness — the flat tap never breaks blocks,
  // so the pin only rides along; the XP seed is the point of the helper.
  const siteId = miningContent.mines
    .find((m) => m.id === miningContent.tuning.starterMineId)!
    .sites[0].id;
  const remaining: Record<string, Decimal> = {};
  for (const ore of miningContent.oreTypes) remaining[ore.id] = ZERO;
  remaining.coal = d(10_000);
  const mine = {
    ...base.mine,
    miningXp: d(xp),
    sites: {
      ...base.mine.sites,
      [siteId]: { remaining, regenCount: 0, blockProgress: { oreId: "coal", hitsLanded: 5 } },
    },
  };
  // toEnvelope wraps the serialized state with version/savedAt — the shape
  // importSave's validateEnvelope requires (a bare serialize() output is
  // rejected as "Missing/invalid version").
  const envelope = toEnvelope({ ...base, mine }, ANCHOR);
  const text = btoa(unescape(encodeURIComponent(JSON.stringify(envelope))));
  act(() => {
    store.importSave(text);
  });
}

/** Render App and switch to the Mine tab. */
function renderMine() {
  const { container } = render(<App />);
  // App mounts on the Mine screen by default, so the SwingButton
  // (aria-label "Mine") is already in the tree beside the topbar nav pill —
  // an unscoped getByRole("button", { name: "Mine" }) matches BOTH
  // (smoke app.test.tsx scopes the same way). Click the NAV pill.
  fireEvent.click(
    within(screen.getByRole("navigation", { name: "Main navigation" })).getByRole("button", {
      name: "Mine",
    }),
  );
  return container;
}

/** 057: the level lives in the top-bar chip, not on the Mine screen. */
const chipLevel = (container: HTMLElement) =>
  (container.querySelector(".level-chip__value") as HTMLElement).textContent;

const chipPct = (container: HTMLElement) =>
  (container.querySelector(".level-chip__pct") as HTMLElement).textContent;

describe("top-bar level chip — derived level from persisted XP (FR-011/FR-013)", () => {
  it("renders the level derived from the persisted XP (no stored level)", () => {
    seedMiningXp(String(LEVEL_XP[5]));
    const container = renderMine();
    expect(chipLevel(container)).toBe("Lv 5");
    expect(chipPct(container)).toBe("0%");
    // The Mine screen no longer carries the level panel (057).
    expect(container.querySelector(".mine-level")).toBeNull();
    const bar = container.querySelector('[role="progressbar"]') as HTMLElement;
    expect(bar).not.toBeNull();
    expect(bar.getAttribute("aria-label")).toBe("Mining level 5, 0 percent toward the next level");
  });

  it("level 99: chip shows 99 at 100%, and NO toast on mere mount with high XP", () => {
    seedMiningXp(String(LEVEL_XP[99]));
    const container = renderMine();
    expect(chipLevel(container)).toBe("Lv 99");
    expect(chipPct(container)).toBe("100%");
    expect(container.querySelectorAll(".mine-level-toast")).toHaveLength(0);
  });
});

describe("level-up toast — one per gain, names the NEW level", () => {
  it("062: a swing NEVER crosses a level threshold — no XP from a tap, no toast, the chip stays put", () => {
    // 82 XP = one unit below the level-2 threshold (83). Under the flat tap
    // (FR-001: the resolver is bypassed) the swing accrues no XP, so the
    // level-up path can never fire from it — the old toast assertion is
    // re-pointed to that inertness.
    seedMiningXp("82");
    const container = renderMine();
    expect(chipLevel(container)).toBe("Lv 1");
    expect(container.querySelectorAll(".mine-level-toast")).toHaveLength(0);

    act(() => {
      store.dispatch({ type: "swing" });
    });

    expect(container.querySelectorAll(".mine-level-toast")).toHaveLength(0);
    expect(chipLevel(container)).toBe("Lv 1");
  });

  it("a multi-level jump observed in ONE event fires a single toast naming the new level", () => {
    seedMiningXp("0");
    const container = renderMine();
    expect(chipLevel(container)).toBe("Lv 1");
    expect(container.querySelectorAll(".mine-level-toast")).toHaveLength(0);

    // One store event jumping the persisted XP from level 1 to 99 — the
    // ref-diff must fire ONE toast naming 99, not 98.
    act(() => {
      seedMiningXp(String(LEVEL_XP[99]));
    });

    const toasts = container.querySelectorAll(".mine-level-toast");
    expect(toasts).toHaveLength(1);
    expect(toasts[0].textContent).toContain("Mining Level 99");
    expect(chipLevel(container)).toBe("Lv 99");
  });
});