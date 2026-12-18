/**
 * Furnace engine tests (029 smelting) — contracts/furnace-engine.md §1–§5 +
 * quickstart table: queueBatch accept/reject (unknown recipe, short stock,
 * capacity full — FR-001/FR-006, US1 sc.1/3/5), completion at the authored
 * duration with simulated `nowMs` (US1 sc.2, SC-001), offline catch-up in ONE
 * bounded pass (US1 sc.4, SC-002), clock-regression no-op, bars never touch
 * the backpack (FR-003), duration freeze at queue time (R6), capacity grows
 * with upgrades (SC-006), and the engine purity grep gate (Constitution IV).
 *
 * CI-only per owner policy — never run Vitest locally.
 */
import { describe, expect, it } from "vitest";
// Vite raw-import: the purity gate scans the module source the engine ships.
import furnaceSrc from "../../../src/engine/furnace.ts?raw";
import { d, ZERO } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { createInitialMiningState } from "../../../src/engine/state";
import {
  furnaceCapacity,
  furnaceSpeedFactor,
  isComplete,
  isRunning,
  progressFraction,
  queueBatch,
  queueCapacity,
  remainingMs,
  settleFurnace,
  upgradeFurnace,
} from "../../../src/engine/furnace";
import { researchUnlockState } from "../../../src/engine/research";
import type { MiningState } from "../../../src/engine/model";

const T0 = 1_700_000_000_000;

/** Fresh starter state with `amount` copper in the player inventory. */
function withCopper(amount: number): MiningState {
  const base = createInitialMiningState(miningContent, T0);
  return {
    ...base,
    mine: {
      ...base.mine,
      inventory: { ...base.mine.inventory, copper: d(amount) },
    },
  };
}

/** Fresh starter state with the given per-ore stock (029 recipes span ores). */
function withOres(amounts: Record<string, number>): MiningState {
  const base = createInitialMiningState(miningContent, T0);
  const inventory = { ...base.mine.inventory };
  for (const [oreId, amount] of Object.entries(amounts)) {
    inventory[oreId] = d(amount);
  }
  return { ...base, mine: { ...base.mine, inventory } };
}

/** Queue `n` copper batches at the given level (credits fund the upgrades). */
function queuedState(level: number, n: number): MiningState {
  let state = withCopper(20 * n + 50);
  for (let i = 0; i < level; i++) {
    state = { ...state, mine: { ...state.mine, credits: d(100_000) } };
    state = upgradeFurnace(state, miningContent);
  }
  for (let i = 1; i <= n; i++) {
    state = queueBatch(state, miningContent, "smelt-copper", i, T0);
  }
  return state;
}

describe("§1 derived helpers", () => {
  it("furnaceLevelDef clamps out-of-range levels without throwing", () => {
    const last = miningContent.furnaceLevels.length - 1;
    expect(() => furnaceCapacity(miningContent, -3)).not.toThrow();
    expect(furnaceCapacity(miningContent, -3)).toBe(miningContent.furnaceLevels[0].queueCapacity);
    expect(furnaceCapacity(miningContent, last + 10)).toBe(
      miningContent.furnaceLevels[last].queueCapacity,
    );
  });

  it("furnaceSpeedFactor matches the authored rung", () => {
    expect(furnaceSpeedFactor(miningContent, 0).eq(d(1))).toBe(true);
    expect(furnaceSpeedFactor(miningContent, 1).eq(d(0.8))).toBe(true);
  });

  it("isRunning / isComplete / progressFraction / remainingMs on all three batch states", () => {
    const pending = { uid: "u", recipeId: "smelt-copper", startMs: 0, durationMs: 60_000 };
    const running = { ...pending, startMs: T0 };
    const done = { ...pending, startMs: T0 - 60_000 };

    expect(isRunning(pending, T0)).toBe(false);
    expect(isComplete(pending, T0 + 10 ** 12)).toBe(false); // pending never completes
    expect(progressFraction(pending, T0)).toBe(0);

    expect(isRunning(running, T0 + 1_000)).toBe(true);
    expect(isComplete(running, T0 + 1_000)).toBe(false);
    expect(progressFraction(running, T0 + 30_000)).toBeCloseTo(0.5);
    expect(remainingMs(running, T0 + 30_000)).toBe(30_000);

    expect(isComplete(running, T0 + 60_000)).toBe(true);
    expect(isRunning(done, T0)).toBe(false);
    expect(progressFraction(done, T0)).toBe(1);
    expect(remainingMs(done, T0)).toBe(0);
  });

  it("queueCapacity reads the CURRENT level's rung", () => {
    const state = queuedState(1, 1);
    expect(queueCapacity(state.mine.furnace!, miningContent)).toBe(
      miningContent.furnaceLevels[1].queueCapacity,
    );
  });
});

describe("queueBatch — accept / reject (US1 sc.1/3/5)", () => {
  it("accepts with sufficient stock: ore consumed, batch queued pending, duration frozen", () => {
    const state = queueBatch(withCopper(30), miningContent, "smelt-copper", 1, T0);
    const furnace = state.mine.furnace!;
    expect(state.mine.inventory.copper!.eq(d(20))).toBe(true); // 30 − 10
    expect(furnace.queue).toHaveLength(1);
    expect(furnace.queue[0]).toEqual({
      uid: "smelt-copper-1",
      recipeId: "smelt-copper",
      startMs: 0,
      durationMs: 60_000, // 60s × speed 1.0 at level 0
    });
  });

  it("exact-stock queue succeeds", () => {
    const state = queueBatch(withCopper(10), miningContent, "smelt-copper", 1, T0);
    expect(state.mine.furnace!.queue).toHaveLength(1);
    expect(state.mine.inventory.copper!.eq(ZERO)).toBe(true);
  });

  it("unknown recipe → same reference, nothing consumed", () => {
    const state = withCopper(30);
    expect(queueBatch(state, miningContent, "no-such-recipe", 1, T0)).toBe(state);
  });

  it("short stock → same reference, nothing consumed (FR-001)", () => {
    const state = withCopper(9);
    expect(queueBatch(state, miningContent, "smelt-copper", 1, T0)).toBe(state);
    expect(state.mine.inventory.copper!.eq(d(9))).toBe(true);
  });

  it("capacity counts the WHOLE queue: level 0 holds 1, second queue rejected (FR-006)", () => {
    const state = queuedState(0, 1);
    const rejected = queueBatch(state, miningContent, "smelt-copper", 2, T0);
    expect(rejected).toBe(state); // nothing consumed
  });

  it("SC-006: an upgrade measurably increases queue capacity", () => {
    const state = queuedState(0, 1);
    const funded = { ...state, mine: { ...state.mine, credits: d(500) } };
    const upgraded = upgradeFurnace(funded, miningContent);
    expect(upgraded.mine.furnace!.level).toBe(1);
    // Capacity 2 → the same queue now accepts a second batch.
    const second = queueBatch(upgraded, miningContent, "smelt-copper", 2, T0);
    expect(second.mine.furnace!.queue).toHaveLength(2);
  });

  it("R6: durationMs freezes at queue time with the level's speed factor", () => {
    const state = queuedState(1, 1); // improved furnace, speed 0.8
    const batch = state.mine.furnace!.queue[0];
    expect(batch.durationMs).toBe(Math.round(60_000 * 0.8)); // 48_000
  });
});

describe("settleFurnace — completion + starting (US1 sc.2, SC-001)", () => {
  it("empty queue → same-reference no-op", () => {
    const state = createInitialMiningState(miningContent, T0);
    expect(settleFurnace(state, miningContent, T0)).toBe(state);
  });

  it("pending batch starts on the next settle (startMs stamped, duration untouched)", () => {
    const queued = queueBatch(withCopper(30), miningContent, "smelt-copper", 1, T0);
    const started = settleFurnace(queued, miningContent, T0 + 5_000);
    const batch = started.mine.furnace!.queue[0];
    expect(batch.startMs).toBe(T0 + 5_000);
    expect(batch.durationMs).toBe(60_000);
    expect(started.mine.bars!["copper-bars"]).toBeUndefined(); // nothing credited yet
  });

  it("not-yet-complete batch → same reference (no credits)", () => {
    const queued = queueBatch(withCopper(30), miningContent, "smelt-copper", 1, T0);
    const started = settleFurnace(queued, miningContent, T0);
    const before = settleFurnace(started, miningContent, T0 + 59_999);
    expect(before).toBe(started);
  });

  it("completion at the authored duration credits 1 bar and empties the queue", () => {
    const queued = queueBatch(withCopper(30), miningContent, "smelt-copper", 1, T0);
    const started = settleFurnace(queued, miningContent, T0);
    const done = settleFurnace(started, miningContent, T0 + 60_000);
    expect(done.mine.bars!["copper-bars"]!.eq(d(1))).toBe(true);
    expect(done.mine.furnace!.queue).toHaveLength(0);
  });

  it("clock regression (nowMs < startMs) → same reference", () => {
    const queued = queueBatch(withCopper(30), miningContent, "smelt-copper", 1, T0);
    const started = settleFurnace(queued, miningContent, T0);
    expect(settleFurnace(started, miningContent, T0 - 1_000)).toBe(started);
  });

  it("FR-003: bars never touch the backpack inventory", () => {
    const queued = queueBatch(withCopper(30), miningContent, "smelt-copper", 1, T0);
    const started = settleFurnace(queued, miningContent, T0);
    const done = settleFurnace(started, miningContent, T0 + 60_000);
    expect(done.mine.inventory).toEqual(started.mine.inventory);
    expect(done.mine.inventory.copper!.eq(d(20))).toBe(true);
  });

  it("completion credits in queue order and pending batches then start head-first", () => {
    // Level 2 (capacity 3): queue three DIFFERENT recipes, complete the head.
    let state = withOres({ copper: 200, iron: 200, ruby: 200 });
    state = { ...state, mine: { ...state.mine, credits: d(100_000) } };
    state = upgradeFurnace(state, miningContent); // → level 1
    state = upgradeFurnace(state, miningContent); // → level 2
    state = queueBatch(state, miningContent, "smelt-copper", 1, T0);
    state = queueBatch(state, miningContent, "smelt-iron", 2, T0);
    state = queueBatch(state, miningContent, "smelt-ruby", 3, T0);
    let settled = settleFurnace(state, miningContent, T0); // all three running
    expect(settled.mine.furnace!.queue.map((b) => b.startMs)).toEqual([T0, T0, T0]);

    // Level-2 effective durations (×0.65): copper 39s done, iron 58.5s and
    // ruby 97.5s still running at +50s.
    settled = settleFurnace(settled, miningContent, T0 + 50_000);
    expect(settled.mine.bars!["copper-bars"]!.eq(d(1))).toBe(true);
    expect(settled.mine.bars!["iron-bars"]).toBeUndefined();
    expect(settled.mine.furnace!.queue).toHaveLength(2);
    expect(settled.mine.furnace!.queue.map((b) => b.recipeId)).toEqual(["smelt-iron", "smelt-ruby"]);
  });
});

describe("offline catch-up — ONE bounded pass (US1 sc.4, SC-002)", () => {
  it("three batches queued, clock jumped past ALL durations: one settle credits all, none lost or duplicated", () => {
    // Queue 3 batches at T0, stamp starts on the last tick before the offline
    // window (pending batches never age — contract §3.4 — so the offline pass
    // credits only started batches); durationMs frozen at queue time per R6.
    let state = withOres({ copper: 200, iron: 200, ruby: 200 });
    state = { ...state, mine: { ...state.mine, credits: d(100_000) } };
    state = upgradeFurnace(state, miningContent);
    state = upgradeFurnace(state, miningContent); // level 2, capacity 3
    state = queueBatch(state, miningContent, "smelt-copper", 1, T0);
    state = queueBatch(state, miningContent, "smelt-iron", 2, T0);
    state = queueBatch(state, miningContent, "smelt-ruby", 3, T0);
    const started = settleFurnace(state, miningContent, T0); // all three running

    // One pass with nowMs past every duration: ALL complete, bars credited.
    const settled = settleFurnace(started, miningContent, T0 + 10 * 60_000);
    expect(settled.mine.bars!["copper-bars"]!.eq(d(1))).toBe(true);
    expect(settled.mine.bars!["iron-bars"]!.eq(d(1))).toBe(true);
    expect(settled.mine.bars!["ruby-bars"]!.eq(d(1))).toBe(true);
    expect(settled.mine.furnace!.queue).toHaveLength(0);

    // A second pass is a no-op — nothing duplicated.
    expect(settleFurnace(settled, miningContent, T0 + 20 * 60_000)).toBe(settled);
  });

  it("partial offline window: completed batch credited, still-running batch kept", () => {
    let state = withOres({ copper: 200, iron: 200, ruby: 200 });
    state = { ...state, mine: { ...state.mine, credits: d(100_000) } };
    state = upgradeFurnace(state, miningContent); // level 1: capacity 2, ×0.8
    state = queueBatch(state, miningContent, "smelt-copper", 1, T0); // 48s
    state = queueBatch(state, miningContent, "smelt-ruby", 2, T0); // 120s
    const started = settleFurnace(state, miningContent, T0);
    // Offline 100s: copper (48s) done, ruby (120s) still smelting.
    const settled = settleFurnace(started, miningContent, T0 + 100_000);
    expect(settled.mine.bars!["copper-bars"]!.eq(d(1))).toBe(true);
    expect(settled.mine.furnace!.queue).toHaveLength(1);
    expect(settled.mine.furnace!.queue[0].recipeId).toBe("smelt-ruby");
    expect(isRunning(settled.mine.furnace!.queue[0], T0 + 100_000)).toBe(true);
    expect(isComplete(settled.mine.furnace!.queue[0], T0 + 150_000)).toBe(true);
  });
});

describe("upgradeFurnace (US3 sc.1/2)", () => {
  it("affordable upgrade deducts credits and bumps the level", () => {
    const state = { ...withCopper(0), mine: { ...withCopper(0).mine, credits: d(500) } };
    const upgraded = upgradeFurnace(state, miningContent);
    expect(upgraded.mine.furnace!.level).toBe(1);
    expect(upgraded.mine.credits.eq(ZERO)).toBe(true); // 500 − 500
  });

  it("unaffordable upgrade → same reference, nothing consumed (US3 sc.2)", () => {
    const state = { ...withCopper(0), mine: { ...withCopper(0).mine, credits: d(499) } };
    expect(upgradeFurnace(state, miningContent)).toBe(state);
  });

  it("last rung → same reference", () => {
    let state = withCopper(0);
    state = { ...state, mine: { ...state.mine, credits: d(100_000) } };
    for (let i = 0; i < miningContent.furnaceLevels.length - 1; i++) {
      state = upgradeFurnace(state, miningContent);
    }
    expect(upgradeFurnace(state, miningContent)).toBe(state);
  });

  it("R6: an upgrade never re-times a running batch", () => {
    let state = withCopper(60);
    state = queueBatch(state, miningContent, "smelt-copper", 1, T0);
    const started = settleFurnace(state, miningContent, T0);
    const frozen = started.mine.furnace!.queue[0].durationMs;
    const funded = { ...started, mine: { ...started.mine, credits: d(500) } };
    const upgraded = upgradeFurnace(funded, miningContent);
    expect(upgraded.mine.furnace!.queue[0].durationMs).toBe(frozen);
  });
});

describe("engine purity gate (Constitution IV)", () => {
  it("furnace.ts contains no Date.now / Math.random / I/O", () => {
    expect(furnaceSrc).not.toMatch(/Date\.now/);
    expect(furnaceSrc).not.toMatch(/Math\.random/);
    expect(furnaceSrc).not.toMatch(/localStorage|setTimeout|setInterval|fetch\(/);
  });
});

/**
 * 030 (contracts/research-engine.md §5.2, US3 sc.2): the research gate on
 * queueBatch. Smelt Gold / Smelt Redstone are declared by `gold-smelting` /
 * `redstone-smelting`; every 029 recipe is ungated and queues under the
 * existing rules unchanged (FR-009).
 */
describe("queueBatch — 030 research gate (§5.2)", () => {
  function withResearch(state: MiningState, researchedNodeIds: string[]): MiningState {
    return { ...state, mine: { ...state.mine, research: { points: ZERO, researchedNodeIds } } };
  }

  it("locked recipe → reject SAME reference, nothing consumed", () => {
    const state = withResearch(withOres({ gold: 10 }), []);
    expect(queueBatch(state, miningContent, "smelt-gold", 1, T0)).toBe(state);
    expect(state.mine.inventory.gold.eq(d(10))).toBe(true); // untouched
  });

  it("after researching the unlock → queues under the EXISTING rules unchanged", () => {
    const state = withResearch(withOres({ gold: 10 }), ["gold-smelting"]);
    const next = queueBatch(state, miningContent, "smelt-gold", 1, T0);
    expect(next).not.toBe(state);
    expect(next.mine.inventory.gold.eq(0)).toBe(true);
    expect(next.mine.furnace!.queue).toHaveLength(1);
    expect(next.mine.furnace!.queue[0].recipeId).toBe("smelt-gold");
  });

  it("FR-009 regression: every 029 recipe is ungated — research never gates existing recipes", () => {
    for (const recipe of miningContent.smeltRecipes) {
      if (recipe.id === "smelt-gold" || recipe.id === "smelt-redstone") continue;
      expect(
        researchUnlockState(miningContent, [], "unlockRecipe", recipe.id),
      ).toBe("ungated");
    }
  });

  it("settle/sell/upgrade paths untouched by the gate — copper smelt still settles at the authored duration", () => {
    const state = withResearch(withOres({ copper: 20 }), []);
    const queued = queueBatch(state, miningContent, "smelt-copper", 1, T0);
    expect(queued).not.toBe(state);
    // One settle pass stamps startMs; completion needs a second tick (§2).
    const started = settleFurnace(queued, miningContent, T0);
    const done = settleFurnace(started, miningContent, T0 + 60_000);
    expect(done.mine.bars!["copper-bars"]!.eq(d(1))).toBe(true);
  });
});
