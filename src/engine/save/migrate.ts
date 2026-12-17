/**
 * Save migration pipeline (pure, Constitution V).
 *
 * v6 introduces a **preserving** lift (v5 → v6) — Principle V applies fully.
 * Pre-v5 saves still chain-collapse to a fresh starter via `discardAndSeed`
 * (the 012 hard-reset path; legacy combat fields are gone), but the v5 → v6
 * step preserves rng / credits / equippedPickaxeId / activeMineId / lastTick
 * verbatim and lifts the single-channel `inventory.ore` + `site.remaining`
 * into the FIRST authored `oreType.id` slot ("copper" in MVP authored
 * content). Other channels zero-init; the new `market` slice seeds via one
 * synthetic tick from `(rng.seed, savedAt)` matching `settleMarket`
 * byte-for-byte (see contracts/save-migration.md §5–6).
 *
 * The chain-walker loop is preserved: pre-v5 envelopes walk
 * `discardAndSeed` (→ v5 shape) then `migrateV5toV6` (→ v6 shape) in two
 * walker steps; v5 walks one step; v6 walks zero. A future v7 hop adds
 * one `MIGRATIONS[6]` entry.
 */
import { miningContent, type NodeTypeDef } from "../../content/mining";
import { d } from "../../lib/decimal";
import { createRng, rollDecimal } from "../rng";
import type { RngState } from "../model";
import { rollDeposit, selectVein } from "../mining/veins";
import { createInitialMiningState } from "../state";
import {
  CURRENT_SAVE_VERSION,
  serialize,
  type RawEnvelope,
  type SaveEnvelope,
  type SerializedMarketState,
  type SerializedState,
} from "./schema";

/**
 * Drop the loaded state entirely and re-seed a fresh v5 starter mine, then
 * shape it as a raw envelope at v5 so the chain walker can apply
 * `migrateV5toV6` on the next step. Used by every pre-v5 step.
 *
 * The savedAt anchor is reused for the new state's seeding so offline
 * catch-up (settleMarket on loadGame) starts from the original save.
 */
function discardAndSeed(env: RawEnvelope): RawEnvelope {
  const fresh = createInitialMiningState(miningContent, env.savedAt);
  return {
    version: 5,
    savedAt: env.savedAt,
    state: serialize(fresh) as unknown as Record<string, unknown>,
  };
}

/** Exported for the migration contract — every legacy step collapses to v5. */
export const migrateV1toV5 = discardAndSeed;
export const migrateV2toV5 = discardAndSeed;
export const migrateV3toV5 = discardAndSeed;
export const migrateV4toV5 = discardAndSeed;

/**
 * Seed a v6 market slice from the saved RNG seed + savedAt anchor. Produces
 * the same `MarketState` that `settleMarket` would produce after one
 * synthetic tick from the (lastTickMs = savedAt, tickCount = 0) anchor
 * advanced to (nowMs = savedAt + tickIntervalMs).
 *
 * The seed string format MUST be identical to `settleMarket`'s — see
 * contracts/market.md §2.2. Inlining the algorithm here lets the migration
 * run without depending on engine/state.ts's helpers (the migration may run
 * before deserialize completes; we can't construct a full live state to
 * pass to `settleMarket` directly).
 *
 * The synthetic tick uses `finalTickCount = 1` (not 0) and `lastTickMs =
 * savedAt + tickIntervalMs` (not `savedAt`) so the next live load doesn't
 * fire another tick immediately. See contracts/save-migration.md §6.
 */
export function seedMarketAtMigration(
  rngSeed: string,
  savedAt: number,
  content: typeof miningContent,
): SerializedMarketState {
  const tickInterval = content.marketTuning.tickIntervalMs;
  const finalTickCount = 1;
  const prices: Record<string, string> = {};
  for (const ore of content.oreTypes) {
    const seedStr = `${rngSeed}|market|${finalTickCount}|${ore.id}|${content.marketTuning.seedSalt}`;
    const ephRng = createRng(seedStr);
    const draw = rollDecimal(ephRng, ore.sellPriceMin, ore.sellPriceMax);
    prices[ore.id] = draw.value.toString();
  }
  return {
    prices,
    lastTickMs: savedAt + tickInterval,
    tickCount: finalTickCount,
  };
}

/**
 * v5 → v6: preserving lift. The single-channel `inventory.ore` + each site's
 * single Decimal `remaining` map into the FIRST authored `oreType.id` slot;
 * every other authored channel zero-inits. `regenCount` starts at 0 (the v5
 * vein has never been re-surveyed). `market` is seeded via the synthetic
 * tick. All other fields preserved verbatim. See
 * contracts/save-migration.md §5 (binding algorithm + preservation table).
 */
export function migrateV5toV6(env: RawEnvelope): RawEnvelope {
  if (env.version !== 5) {
    throw new Error(`migrateV5toV6 called with version ${env.version}`);
  }

  // FIRST authored oreType id is the lift target ("copper" in MVP).
  const firstOreId = miningContent.oreTypes[0].id;
  const otherOreIds = miningContent.oreTypes.slice(1).map((o) => o.id);

  const v5 = env.state as {
    rng?: { seed?: unknown; counter?: unknown };
    mine?: {
      activeMineId?: unknown;
      sites?: Record<string, { remaining?: unknown }>;
      equippedPickaxeId?: unknown;
      inventory?: { ore?: unknown };
      credits?: unknown;
    };
    lastTick?: unknown;
  };

  // Defensive reads — if any required field is missing, the migration throws
  // and the load boundary catches it (→ fresh state).
  const rngSeed = typeof v5.rng?.seed === "string" ? v5.rng.seed : "";
  const rngCounter = typeof v5.rng?.counter === "number" ? v5.rng.counter : 0;
  if (rngSeed.length === 0 || rngCounter < 0) {
    throw new Error("migrateV5toV6: invalid rng state");
  }

  if (!v5.mine || typeof v5.mine !== "object") {
    throw new Error("migrateV5toV6: missing mine state");
  }
  const v5Mine = v5.mine;
  const activeMineId = typeof v5Mine.activeMineId === "string" ? v5Mine.activeMineId : "";
  const equippedPickaxeId =
    typeof v5Mine.equippedPickaxeId === "string" ? v5Mine.equippedPickaxeId : "";
  const credits = typeof v5Mine.credits === "string" ? v5Mine.credits : "0";
  const v5InventoryOre =
    typeof v5Mine.inventory?.ore === "string" ? v5Mine.inventory.ore : "0";

  // (a) Lift per-site remaining: single Decimal → first-channel slot;
  //     other channels zero-init; regenCount = 0.
  const sites: Record<string, { remaining: Record<string, string>; regenCount: number }> = {};
  const v5Sites = v5Mine.sites ?? {};
  for (const [id, rawSite] of Object.entries(v5Sites)) {
    const v5Remaining = typeof rawSite?.remaining === "string" ? rawSite.remaining : "0";
    const remaining: Record<string, string> = { [firstOreId]: v5Remaining };
    for (const oreId of otherOreIds) remaining[oreId] = "0";
    sites[id] = { remaining, regenCount: 0 };
  }

  // (b) Lift inventory: same first-channel-lift rule.
  const inventory: Record<string, string> = { [firstOreId]: v5InventoryOre };
  for (const oreId of otherOreIds) inventory[oreId] = "0";

  // (c) Seed market via synthetic tick (matches settleMarket byte-for-byte).
  const market = seedMarketAtMigration(rngSeed, env.savedAt, miningContent);

  const lastTick = typeof v5.lastTick === "number" ? v5.lastTick : env.savedAt;

  const v6State: SerializedState = {
    rng: { seed: rngSeed, counter: rngCounter },
    mine: {
      activeMineId,
      activeShaftId: activeMineId || miningContent.tuning.starterMineId,
      unlockedShaftIds: [miningContent.tuning.starterMineId],
      sites,
      equippedPickaxeId,
      ownedPickaxeIds: [miningContent.tuning.starterPickaxeId, equippedPickaxeId].filter(
        (value, index, self) => value.length > 0 && self.indexOf(value) === index,
      ),
      inventory,
      credits,
      lastRefreshCostByMine: Object.fromEntries(miningContent.mines.map((m) => [m.id, "0"])),
      ownedMiners: [],
      backpackCapacity: miningContent.tuning.backpackStarterCapacity.toString(),
    },
    market,
    lastTick,
  };

  return {
    version: 6,
    savedAt: env.savedAt,
    state: v6State as unknown as Record<string, unknown>,
  };
}

export function migrateV6toV7(env: RawEnvelope): RawEnvelope {
  if (env.version !== 6) {
    throw new Error(`migrateV6toV7 called with version ${env.version}`);
  }

  const v6 = env.state as {
    mine?: { activeMineId?: unknown; equippedPickaxeId?: unknown; credits?: unknown };
  };
  const starter = miningContent.tuning.starterMineId;
  const authored = new Set(miningContent.mines.map((m) => m.id));
  const activeMineId = typeof v6.mine?.activeMineId === "string" ? v6.mine.activeMineId : starter;
  const equippedPickaxeId =
    typeof v6.mine?.equippedPickaxeId === "string" ? v6.mine.equippedPickaxeId : "";
  const credits = typeof v6.mine?.credits === "string" ? d(v6.mine.credits) : d(0);
  const unlocked = new Set<string>([starter]);
  for (const shaft of miningContent.mines) {
    if (!shaft.unlockRule) {
      unlocked.add(shaft.id);
      continue;
    }
    if (shaft.unlockRule.kind === "credits-earned" && credits.gte(shaft.unlockRule.threshold)) {
      unlocked.add(shaft.id);
    }
    if (shaft.unlockRule.kind === "pickaxe-tier" && equippedPickaxeId === shaft.unlockRule.threshold) {
      unlocked.add(shaft.id);
    }
  }
  if (authored.has(activeMineId)) unlocked.add(activeMineId);
  const activeShaftId = unlocked.has(activeMineId) ? activeMineId : starter;
  const unlockedShaftIds = miningContent.mines.map((m) => m.id).filter((id) => unlocked.has(id));
  const nextState = {
    ...(env.state as Record<string, unknown>),
    mine: {
      ...((env.state as { mine?: Record<string, unknown> }).mine ?? {}),
      activeMineId: activeShaftId,
      activeShaftId,
      unlockedShaftIds,
    },
  };
  return {
    version: 7,
    savedAt: env.savedAt,
    state: nextState,
  };
}

export function migrateV7toV8(env: RawEnvelope): RawEnvelope {
  if (env.version !== 7) {
    throw new Error(`migrateV7toV8 called with version ${env.version}`);
  }
  const mine = ((env.state as { mine?: Record<string, unknown> }).mine ?? {}) as Record<string, unknown>;
  const equipped =
    typeof mine.equippedPickaxeId === "string"
      ? mine.equippedPickaxeId
      : miningContent.tuning.starterPickaxeId;
  const rawOwned = Array.isArray(mine.ownedPickaxeIds)
    ? (mine.ownedPickaxeIds as unknown[]).filter((x): x is string => typeof x === "string")
    : [];
  const ownedSet = new Set<string>([miningContent.tuning.starterPickaxeId, equipped, ...rawOwned]);
  const rawRefresh = (mine.lastRefreshCostByMine ?? {}) as Record<string, unknown>;
  const lastRefreshCostByMine: Record<string, string> = {};
  for (const authoredMine of miningContent.mines) {
    const raw = rawRefresh[authoredMine.id];
    lastRefreshCostByMine[authoredMine.id] = typeof raw === "string" ? raw : "0";
  }
  return {
    version: 8,
    savedAt: env.savedAt,
    state: {
      ...(env.state as Record<string, unknown>),
      mine: {
        ...mine,
        ownedPickaxeIds: miningContent.pickaxes.map((p) => p.id).filter((id) => ownedSet.has(id)),
        lastRefreshCostByMine,
      },
    },
  };
}

/** v8 → v9: add blockProgress: null to every site (020 hit-based mining). */
export function migrateV8toV9(env: RawEnvelope): RawEnvelope {
  if (env.version !== 8) {
    throw new Error(`migrateV8toV9 called with version ${env.version}`);
  }
  const state = env.state as { mine?: { sites?: Record<string, unknown> } };
  const sites = state.mine?.sites ?? {};
  const patchedSites: Record<string, unknown> = {};
  for (const [id, site] of Object.entries(sites)) {
    patchedSites[id] = { ...(site as Record<string, unknown>), blockProgress: null };
  }
  return {
    version: 9,
    savedAt: env.savedAt,
    state: {
      ...(env.state as Record<string, unknown>),
      mine: {
        ...((env.state as { mine?: Record<string, unknown> }).mine ?? {}),
        sites: patchedSites,
      },
    },
  };
}

/** v9 → v10: add autoMinerTierId (field is optional; no-op migration). */
export function migrateV9toV10(env: RawEnvelope): RawEnvelope {
  if (env.version !== 9) throw new Error(`migrateV9toV10 called with version ${env.version}`);
  return { ...env, version: 10 };
}

/**
 * v10 → v11: replace scalar autoMinerTierId with ownedMiners[] (021 redesign).
 * If autoMinerTierId exists → produce one OwnedMinerState; else → [].
 */
export function migrateV10toV11(env: RawEnvelope): RawEnvelope {
  if (env.version !== 10) throw new Error(`migrateV10toV11 called with version ${env.version}`);
  const mine = ((env.state as { mine?: Record<string, unknown> }).mine ?? {}) as Record<string, unknown>;
  const tierId = typeof mine.autoMinerTierId === "string" ? mine.autoMinerTierId : null;
  const ownedMiners = tierId
    ? [{ tierId, assignedShaftId: null, upgradeLevels: {}, lastSwingMs: env.savedAt }]
    : [];
  const { autoMinerTierId: _dropped, ...mineRest } = mine;
  void _dropped;
  return {
    version: 11,
    savedAt: env.savedAt,
    state: {
      ...(env.state as Record<string, unknown>),
      mine: { ...mineRest, ownedMiners },
    },
  };
}

/** v11 → v12: add mine.backpackCapacity (023). Forward-only, lossless —
 *  legacy inventory over capacity is PRESERVED (not truncated); deposits
 *  clamp to zero headroom until the player sells. */
export function migrateV11toV12(env: RawEnvelope): RawEnvelope {
  if (env.version !== 11) throw new Error(`migrateV11toV12 called with version ${env.version}`);
  const mine = ((env.state as { mine?: Record<string, unknown> }).mine ?? {}) as Record<string, unknown>;
  const starter = miningContent.tuning.backpackStarterCapacity.toString();
  const backpackCapacity = typeof mine.backpackCapacity === "string" ? mine.backpackCapacity : starter;
  return {
    version: 12,
    savedAt: env.savedAt,
    state: {
      ...(env.state as Record<string, unknown>),
      mine: { ...mine, backpackCapacity },
    },
  };
}

/** v12 → v13: seed every owned miner's robot backpack (024). Forward-only,
 *  lossless — a valid pre-existing inventory map is preserved; anything else
 *  defaults to `{}` (empty backpack). Older chain steps (v10→v11) emit miners
 *  without `inventory`; this step completes them. */
export function migrateV12toV13(env: RawEnvelope): RawEnvelope {
  if (env.version !== 12) throw new Error(`migrateV12toV13 called with version ${env.version}`);
  const mine = ((env.state as { mine?: Record<string, unknown> }).mine ?? {}) as Record<string, unknown>;
  const ownedMiners = Array.isArray(mine.ownedMiners) ? mine.ownedMiners : [];
  const patched = ownedMiners.map((m) => {
    const rec = (typeof m === "object" && m !== null && !Array.isArray(m)
      ? m
      : {}) as Record<string, unknown>;
    const inventory =
      typeof rec.inventory === "object" && rec.inventory !== null && !Array.isArray(rec.inventory)
        ? rec.inventory
        : {};
    return { ...rec, inventory };
  });
  return {
    version: 13,
    savedAt: env.savedAt,
    state: {
      ...(env.state as Record<string, unknown>),
      mine: { ...mine, ownedMiners: patched },
    },
  };
}

/**
 * v13 → v14: re-seed every site's transient deposit through the 025 vein
 * model (contracts/save-migration.md — binding algorithm §2). The
 * serialized `SiteState` shape is UNCHANGED; the bump exists because the
 * content model behind `remaining` changed (a v13 map may carry ghost
 * channels no authored vein yields). Threads the save's own seeded RNG
 * (deterministic per save), resets `blockProgress` (the targeted ore may not
 * exist in the new vein set), PRESERVES `regenCount` (lifetime counter).
 * Unknown site ids keep their old map verbatim (dead state); malformed site
 * values reset gracefully with a warning. Everything else — credits,
 * inventory, upgrades, unlocks, miners, backpack, market — preserved 1:1.
 * Never throws on malformed site input (Constitution V).
 */
export function migrateV13toV14(env: RawEnvelope): RawEnvelope {
  if (env.version !== 13) {
    throw new Error(`migrateV13toV14 called with version ${env.version}`);
  }
  const state = env.state as {
    rng?: { seed?: unknown; counter?: unknown };
    mine?: { sites?: Record<string, unknown> };
  };
  const rawRng = state.rng;
  let rng: RngState = {
    seed: typeof rawRng?.seed === "string" ? rawRng.seed : "",
    counter:
      typeof rawRng?.counter === "number" && Number.isInteger(rawRng.counter) && rawRng.counter >= 0
        ? rawRng.counter
        : 0,
  };
  const sites = (state.mine?.sites ?? {}) as Record<string, unknown>;
  const patched: Record<string, unknown> = {};
  for (const [siteId, siteVal] of Object.entries(sites)) {
    // Resolve the site's node type across authored mines (contract §2.3a).
    let nodeType: NodeTypeDef | undefined;
    for (const mine of miningContent.mines) {
      const siteDef = mine.sites.find((s) => s.id === siteId);
      if (siteDef) {
        nodeType = miningContent.nodeTypes.find((n) => n.id === siteDef.nodeTypeId);
        break;
      }
    }
    if (!nodeType) {
      // Deleted content — keep the old map verbatim (dead state, §2.3c).
      patched[siteId] = siteVal;
      continue;
    }
    if (typeof siteVal !== "object" || siteVal === null || Array.isArray(siteVal)) {
      // Malformed site — graceful reset, never throw (§2.3d).
      console.warn(`migrateV13toV14: mine.sites.${siteId} malformed; resetting the site`);
      patched[siteId] = { remaining: {}, regenCount: 0, blockProgress: null };
      continue;
    }
    // Re-seed: fresh vein-model draw (selectVein + rollDeposit), rng threaded.
    const selected = selectVein(nodeType.veins, rng);
    const rolled = rollDeposit(selected.vein, selected.rng);
    rng = rolled.rng;
    const remaining: Record<string, string> = {};
    for (const [oreId, value] of Object.entries(rolled.remaining)) {
      remaining[oreId] = value.toString();
    }
    patched[siteId] = {
      ...(siteVal as Record<string, unknown>),
      remaining,
      blockProgress: null,
    };
  }
  return {
    version: 14,
    savedAt: env.savedAt,
    state: {
      ...(env.state as Record<string, unknown>),
      rng,
      mine: {
        ...((env.state as { mine?: Record<string, unknown> }).mine ?? {}),
        sites: patched,
      },
    },
  };
}

/**
 * Ordered migration steps keyed by the version they upgrade FROM. Each
 * step takes the envelope one version forward; the walker exits when
 * `version === CURRENT_SAVE_VERSION`.
 */
const MIGRATIONS: Record<number, (env: RawEnvelope) => RawEnvelope> = {
  1: migrateV1toV5,
  2: migrateV2toV5,
  3: migrateV3toV5,
  4: migrateV4toV5,
  5: migrateV5toV6,
  6: migrateV6toV7,
  7: migrateV7toV8,
  8: migrateV8toV9,
  9: migrateV9toV10,
  10: migrateV10toV11,
  11: migrateV11toV12,
  12: migrateV12toV13,
  13: migrateV13toV14,
};

/**
 * Apply ordered migration steps until version === CURRENT_SAVE_VERSION.
 * Idempotent at the current version. Throws if no step exists for an older
 * version (caller treats a throw as "start fresh").
 */
export function migrate(env: RawEnvelope): SaveEnvelope {
  let current = env;
  let guard = 0;
  while (current.version < CURRENT_SAVE_VERSION) {
    const step = MIGRATIONS[current.version];
    if (!step) throw new Error(`No migration step from version ${current.version}`);
    current = step(current);
    if (++guard > 100) throw new Error("Migration exceeded step limit");
  }
  if (current.version !== CURRENT_SAVE_VERSION) {
    throw new Error(`Unknown save version ${current.version}`);
  }
  return {
    version: current.version,
    savedAt: current.savedAt,
    state: current.state as unknown as SerializedState,
  };
}
