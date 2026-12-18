/**
 * Furnace engine (029 smelting) — pure deterministic reducers implementing
 * contracts/furnace-engine.md §1–§5. No wall-clock reads, no RNG, no I/O
 * (Constitution IV): `nowMs` is an engine input. Every reducer returns the
 * SAME state reference on reject / no-op (the store's same-reference
 * convention).
 */
import { ZERO } from "../lib/decimal";
import type { Decimal } from "../lib/decimal";
import type { MiningContent, FurnaceLevelDef } from "../content/mining";
import type { FurnaceState, MiningState, QueuedBatch } from "./model";
import { researchUnlockState } from "./research";

// ============================================================================
// §1. Derived helpers (read-only)
// ============================================================================

/** Clamp `level` to `[0, furnaceLevels.length − 1]`; never throws. */
export function furnaceLevelDef(content: MiningContent, level: number): FurnaceLevelDef {
  const clamped = Math.min(Math.max(level, 0), content.furnaceLevels.length - 1);
  return content.furnaceLevels[clamped];
}

/** Concurrent running-batch capacity at `level`. */
export function furnaceCapacity(content: MiningContent, level: number): number {
  return furnaceLevelDef(content, level).queueCapacity;
}

/** Batch-duration multiplier at `level` (lower = faster). */
export function furnaceSpeedFactor(content: MiningContent, level: number): Decimal {
  return furnaceLevelDef(content, level).speedFactor;
}

/** True while the batch is smelting (started, not yet complete). */
export function isRunning(batch: QueuedBatch, nowMs: number): boolean {
  return batch.startMs > 0 && nowMs - batch.startMs < batch.durationMs;
}

/** True once `durationMs` of smelting has elapsed. */
export function isComplete(batch: QueuedBatch, nowMs: number): boolean {
  return batch.startMs > 0 && nowMs - batch.startMs >= batch.durationMs;
}

/** Smelt progress 0..1; pending (startMs === 0) → 0. */
export function progressFraction(batch: QueuedBatch, nowMs: number): number {
  if (batch.startMs === 0) return 0;
  const fraction = (nowMs - batch.startMs) / batch.durationMs;
  return Math.min(Math.max(fraction, 0), 1);
}

/** Ms of smelting left; max(0, durationMs − elapsed) per contract §1. */
export function remainingMs(batch: QueuedBatch, nowMs: number): number {
  return Math.max(0, batch.durationMs - (nowMs - batch.startMs));
}

/** Capacity of the furnace's CURRENT level. */
export function queueCapacity(furnace: FurnaceState, content: MiningContent): number {
  return furnaceCapacity(content, furnace.level);
}

// ============================================================================
// §2. settleFurnace — the ONE pass (contract §2)
// ============================================================================

/**
 * One ordered pass per tick / offline catch-up: credit every complete batch,
 * then start pending batches head-first while a furnace slot is free.
 * Returns the input reference when nothing changed (store no-op convention).
 */
export function settleFurnace(
  state: MiningState,
  content: MiningContent,
  nowMs: number,
): MiningState {
  const furnace = state.mine.furnace;
  if (!furnace || furnace.queue.length === 0) return state;

  let changed = false;
  let bars = state.mine.bars ?? {};

  // (1) Complete — any position, queue order (deterministic).
  let queue: QueuedBatch[] = [];
  for (const batch of furnace.queue) {
    if (!isComplete(batch, nowMs)) {
      queue.push(batch);
      continue;
    }
    const recipe = content.smeltRecipes.find((r) => r.id === batch.recipeId);
    // An unknown recipeId cannot complete a real batch (deserialize drops it);
    // defensive drop keeps dead state from looping forever.
    if (!recipe) continue;
    bars = { ...bars, [recipe.outputBarId]: (bars[recipe.outputBarId] ?? ZERO).add(recipe.outputQty) };
    changed = true;
  }
  if (queue.length !== furnace.queue.length) changed = true;

  // (2) Start pending — head-first, queue order: while a slot is free, stamp
  // the FIRST pending batch in place (a started head must not block the
  // pendings behind it); `durationMs` was frozen at queue time (R6).
  const capacity = furnaceCapacity(content, furnace.level);
  let runningCount = queue.filter((b) => b.startMs > 0).length;
  let idx = queue.findIndex((b) => b.startMs === 0);
  while (runningCount < capacity && idx !== -1) {
    queue = [...queue.slice(0, idx), { ...queue[idx], startMs: nowMs }, ...queue.slice(idx + 1)];
    changed = true;
    runningCount += 1;
    idx = queue.findIndex((b) => b.startMs === 0);
  }

  if (!changed) return state;
  const nextFurnace: FurnaceState = { level: furnace.level, queue };
  return { ...state, mine: { ...state.mine, bars, furnace: nextFurnace } };
}

// ============================================================================
// §3. queueBatch (contract §3)
// ============================================================================

/**
 * Queue one smelt batch. Rejects (same reference, nothing consumed) on an
 * unknown recipe, a full queue (capacity counts the WHOLE queue — running +
 * pending, FR-006), or insufficient ore stock. `queueSeq` is supplied by the
 * store; `_nowMs` is deliberately unused — a queued batch starts pending
 * (`startMs: 0`) and the next `settleFurnace` stamps it (contract §3.4).
 */
export function queueBatch(
  state: MiningState,
  content: MiningContent,
  recipeId: string,
  queueSeq: number,
  _nowMs: number,
): MiningState {
  const recipe = content.smeltRecipes.find((r) => r.id === recipeId);
  if (!recipe) return state;

  const furnace = state.mine.furnace ?? { level: 0, queue: [] };
  if (furnace.queue.length >= furnaceCapacity(content, furnace.level)) return state;

  const balance = state.mine.inventory[recipe.inputOreId] ?? ZERO;
  if (balance.lt(recipe.inputQty)) return state;

  // 030 research gate (contracts/research-engine.md §5.2): a recipe declared
  // by an UNRESEARCHED node is rejected same-reference; existing recipes are
  // "ungated" and queue under the existing rules unchanged (FR-009).
  const researchedIds = state.mine.research?.researchedNodeIds ?? [];
  if (researchUnlockState(content, researchedIds, "unlockRecipe", recipeId) === "locked") {
    return state;
  }

  const speed = furnaceSpeedFactor(content, furnace.level);
  const batch: QueuedBatch = {
    uid: `${recipeId}-${queueSeq}`,
    recipeId,
    startMs: 0,
    // Frozen at queue time: an upgrade mid-queue never re-times a batch (R6).
    durationMs: Math.round(recipe.durationMs * speed.toNumber()),
  };

  return {
    ...state,
    mine: {
      ...state.mine,
      inventory: { ...state.mine.inventory, [recipe.inputOreId]: balance.sub(recipe.inputQty) },
      furnace: { level: furnace.level, queue: [...furnace.queue, batch] },
    },
  };
}

// ============================================================================
// §4. sellBars (contract §4)
// ============================================================================

/** Sell every authored bar at its fixed price; no-op (same reference) at ≤ 0. */
export function sellBars(state: MiningState, content: MiningContent): MiningState {
  let total = ZERO;
  const bars = state.mine.bars ?? {};
  for (const bar of content.bars) {
    const qty = bars[bar.id] ?? ZERO;
    if (qty.gt(0)) total = total.add(qty.mul(bar.sellPrice));
  }
  if (total.lte(0)) return state;

  const cleared: Record<string, Decimal> = {};
  for (const bar of content.bars) cleared[bar.id] = ZERO;
  return {
    ...state,
    mine: {
      ...state.mine,
      credits: state.mine.credits.add(total),
      bars: cleared,
    },
  };
}

/**
 * Sell ONE bar type's entire holding at its flat price (031,
 * contracts/bar-sales.md §1). Same-reference rejects on an unknown `barId`
 * or a held amount ≤ 0. `state.market` is NEVER read — bar prices are the
 * authored fixed price (FR-007), so there is no settle step.
 */
export function sellBar(state: MiningState, content: MiningContent, barId: string): MiningState {
  const bar = content.bars.find((b) => b.id === barId);
  if (!bar) return state;
  const held = (state.mine.bars ?? {})[barId] ?? ZERO;
  if (held.lte(ZERO)) return state;
  return {
    ...state,
    mine: {
      ...state.mine,
      credits: state.mine.credits.add(held.mul(bar.sellPrice)),
      bars: { ...(state.mine.bars ?? {}), [barId]: ZERO },
    },
  };
}

// ============================================================================
// §5. upgradeFurnace (contract §5)
// ============================================================================

/** Buy the next furnace rung; rejects (same reference) at max / unaffordable. */
export function upgradeFurnace(state: MiningState, content: MiningContent): MiningState {
  const furnace = state.mine.furnace;
  const level = furnace?.level ?? 0;
  if (level >= content.furnaceLevels.length - 1) return state;

  const cost = content.furnaceLevels[level + 1].upgradeCost;
  if (state.mine.credits.lt(cost)) return state;

  return {
    ...state,
    mine: {
      ...state.mine,
      credits: state.mine.credits.sub(cost),
      furnace: { level: level + 1, queue: furnace?.queue ?? [] },
    },
  };
}