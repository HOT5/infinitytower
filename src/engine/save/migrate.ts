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
import { d, ZERO, type Decimal } from "../../lib/decimal";
import { createRng, rollDecimal } from "../rng";
import type { RngState } from "../model";
import { rollDeposit, selectVein } from "../mining/veins";
import { createInitialMiningState, rollFreshRemaining } from "../state";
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
 * v14 → v15 (026 GTNH vein rework): the content UNIVERSE behind the
 * unchanged serialized shape switches — v14 saves carry the 4 old shaft ids /
 * 15 fantasy channels; v15 authors 17 GTNH shafts / 49 material channels.
 * Binding algorithm: contracts/save-migration-v15.md §2. Sites are replaced
 * wholesale (every v15 site is new content; old entries are dropped, not
 * carried — no ghost keys), re-seeded through the 025 vein model with the
 * save's own RNG threaded. Carried ore remaps to the nearest GTNH channel
 * (amounts merge) or value-preserves to credits at frozen legacy midpoints.
 * Shaft unlocks re-derive from retained progress (migrateV6toV7 precedent,
 * corrected to key off OWNED pickaxe ids like store.ts::isUnlockSatisfied).
 * Never throws on malformed input (Constitution V); the version guard's throw
 * is the walker's existing "start fresh" boundary.
 */

/** v14 legacy ids with no GTNH counterpart → credits at frozen midpoints.
 *  One-shot frozen table (contracts §2.4): legacy prices are the v14
 *  content's sellPriceMin/Max midpoints; the old channels no longer exist
 *  to price against, so this table is permanent by design — no upgrade
 *  path, nothing to revisit. */
const LEGACY_VALUE_MIDPOINTS: Record<string, number> = {
  silver: 6.5,
  titanium: 13,
  platinum: 32.5,
  obsidian: 52.5,
  uranium: 77.5,
  palladium: 107.5,
  iridium: 190,
  osmium: 250,
  mythril: 335,
  adamantite: 435,
  voidstone: 600,
};

/** v14 legacy id → v15 channel (data-model §3 remap; amounts merge). */
const LEGACY_ORE_REMAP: Record<string, string> = {
  copper: "copper",
  gold: "gold",
  "iron-ore": "iron",
  tin: "cassiterite",
};

/** Parse a serialized Decimal string; null on malformed/non-finite input. */
function parseAmountString(raw: unknown): Decimal | null {
  if (typeof raw !== "string") return null;
  try {
    const value = d(raw);
    if (!Number.isFinite(value.mantissa) || !Number.isFinite(value.exponent)) return null;
    return value;
  } catch {
    return null;
  }
}

export function migrateV14toV15(env: RawEnvelope): RawEnvelope {
  if (env.version !== 14) {
    throw new Error(`migrateV14toV15 called with version ${env.version}`);
  }
  const state = env.state as {
    rng?: { seed?: unknown; counter?: unknown };
    mine?: Record<string, unknown>;
    market?: Record<string, unknown>;
  };

  // §2.2 — thread the save's own seeded PRNG through the re-seed draws
  // (deterministic per save; mirroring the v13→v14 precedent).
  const rawRng = state.rng;
  let rng: RngState = {
    seed: typeof rawRng?.seed === "string" ? rawRng.seed : "",
    counter:
      typeof rawRng?.counter === "number" && Number.isInteger(rawRng.counter) && rawRng.counter >= 0
        ? rawRng.counter
        : 0,
  };

  // §2.3 — sites: wholesale replacement. All 17 v15 sites are new content,
  // re-seeded fresh (blockProgress null, regenCount 0 — no history). Old
  // site ids are deleted content and are DROPPED, not carried: every site is
  // new, so keeping dead state would only resurrect ghost keys (unlike
  // v13→v14 §2.3c, where deleted sites were kept verbatim).
  const sites: Record<string, unknown> = {};
  for (const mineDef of miningContent.mines) {
    for (const siteDef of mineDef.sites) {
      const nodeType = miningContent.nodeTypes.find((n) => n.id === siteDef.nodeTypeId);
      if (!nodeType) continue; // validator invariant — unreachable
      const selected = selectVein(nodeType.veins, rng);
      const rolled = rollDeposit(selected.vein, selected.rng);
      rng = rolled.rng;
      const remaining: Record<string, string> = {};
      for (const [oreId, value] of Object.entries(rolled.remaining)) {
        remaining[oreId] = value.toString();
      }
      sites[siteDef.id] = { remaining, regenCount: 0, blockProgress: null };
    }
  }

  const mine = (state.mine ?? {}) as Record<string, unknown>;

  // §2.4/§2.5 — ore remap + value-preserve for the player inventory and every
  // robot backpack. Value-preserved gains accumulate into credits; unknown or
  // malformed keys drop with a warning; over-capacity results are preserved,
  // never truncated (023 FR-025 precedent).
  let valueGain = ZERO;
  const remapInventory = (raw: unknown, field: string): Record<string, Decimal> => {
    const out: Record<string, Decimal> = {};
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
      console.warn(`migrateV14toV15: ${field} malformed; resetting to an empty map`);
      return out;
    }
    for (const [legacyId, amountRaw] of Object.entries(raw as Record<string, unknown>)) {
      const amount = parseAmountString(amountRaw);
      if (amount === null || amount.lt(ZERO)) {
        console.warn(`migrateV14toV15: ${field}.${legacyId} malformed; dropping`);
        continue;
      }
      if (amount.lte(ZERO)) continue; // zero balance — nothing to carry
      const target = LEGACY_ORE_REMAP[legacyId];
      if (target !== undefined) {
        out[target] = (out[target] ?? ZERO).add(amount);
        continue;
      }
      const midpoint = LEGACY_VALUE_MIDPOINTS[legacyId];
      if (midpoint !== undefined) {
        valueGain = valueGain.add(amount.mul(d(midpoint)));
        continue;
      }
      // Authored v15 channel id that is not a legacy key (e.g. lignite —
      // written by the v5→v6 lift under the 026 content set): pass through
      // 1:1. Dropping it would lose real player ore on the live save chain
      // (Constitution V — no data loss).
      if (miningContent.oreTypes.some((o) => o.id === legacyId)) {
        out[legacyId] = (out[legacyId] ?? ZERO).add(amount);
        continue;
      }
      console.warn(`migrateV14toV15: ${field}.${legacyId} has no v15 counterpart; dropping`);
    }
    return out;
  };

  let retainedCredits = parseAmountString(mine.credits);
  if (retainedCredits === null) {
    if (mine.credits !== undefined) {
      console.warn("migrateV14toV15: mine.credits malformed; resetting to zero");
    }
    retainedCredits = ZERO;
  }

  // Player inventory: every authored channel is an explicit key (the
  // channel-key completeness invariant — deserialize would otherwise discard
  // the whole save for a missing key).
  const remappedPlayer = remapInventory(mine.inventory, "mine.inventory");
  const inventory: Record<string, string> = {};
  for (const ore of miningContent.oreTypes) {
    inventory[ore.id] = (remappedPlayer[ore.id] ?? ZERO).toString();
  }

  // §2.9 — robots: instances/upgrades/lastSwingMs/assignedShaftId preserved
  // 1:1 (a ghost shaft assignment idles gracefully — advanceRobotMiner and
  // the UI both degrade); only the backpack inventory remaps (§2.4). Robot
  // backpacks are subset-keyed (absent key = zero), no completeness needed.
  const ownedMinersRaw = Array.isArray(mine.ownedMiners) ? mine.ownedMiners : [];
  const ownedMiners = ownedMinersRaw.map((m, idx) => {
    const rec = (typeof m === "object" && m !== null && !Array.isArray(m)
      ? m
      : {}) as Record<string, unknown>;
    const remapped = remapInventory(rec.inventory, `mine.ownedMiners[${idx}].inventory`);
    const serialized: Record<string, string> = {};
    for (const [oreId, amount] of Object.entries(remapped)) serialized[oreId] = amount.toString();
    return { ...rec, inventory: serialized };
  });

  // §2.5 — credits = retained balance + value-preserved gains. Computed AFTER
  // both remaps: valueGain accumulates across the player AND robot inventories.
  const credits = retainedCredits.add(valueGain);

  // §2.6 — shaft state re-derived from retained progress. Unlocks use the
  // FINAL credits (retained + gains) so the derived state is exactly what the
  // next live evaluateShaftUnlocks would produce. Rule handling mirrors
  // store.ts::isUnlockSatisfied (including the lifetime-extracted kind).
  const starter = miningContent.tuning.starterMineId;
  const ownedIds = new Set<string>();
  if (Array.isArray(mine.ownedPickaxeIds)) {
    for (const x of mine.ownedPickaxeIds as unknown[]) {
      if (typeof x === "string") ownedIds.add(x);
    }
  }
  if (typeof mine.equippedPickaxeId === "string") ownedIds.add(mine.equippedPickaxeId);
  const remappedTotal = Object.values(remappedPlayer).reduce((a, x) => a.add(x), ZERO);
  const unlocked = new Set<string>([starter]);
  for (const shaft of miningContent.mines) {
    const rule = shaft.unlockRule;
    if (!rule) {
      unlocked.add(shaft.id);
      continue;
    }
    if (rule.kind === "credits-earned" && credits.gte(rule.threshold)) unlocked.add(shaft.id);
    if (rule.kind === "pickaxe-tier" && ownedIds.has(rule.threshold)) unlocked.add(shaft.id);
    if (rule.kind === "lifetime-extracted" && remappedTotal.gte(rule.threshold)) {
      unlocked.add(shaft.id);
    }
  }
  const retainedActive =
    typeof mine.activeShaftId === "string"
      ? mine.activeShaftId
      : typeof mine.activeMineId === "string"
        ? mine.activeMineId
        : starter;
  // Retained value survives only when still authored AND unlocked (the
  // unlocked set is filtered to authored ids, so the check is implicit);
  // else the starter shaft.
  const activeShaftId = unlocked.has(retainedActive) ? retainedActive : starter;
  const unlockedShaftIds = miningContent.mines.map((m) => m.id).filter((id) => unlocked.has(id));

  // §2.7 — market: retained entries whose ids exist in the new universe
  // (copper, gold) + sellPriceMin for every other channel; dead keys dropped.
  // settleMarket rewrites the whole map from oreTypes on the next tick, so
  // this is a deterministic seed until then. tickCount/lastTickMs 1:1.
  const marketRaw = (state.market ?? {}) as Record<string, unknown>;
  const rawPrices = marketRaw.prices;
  if (
    rawPrices !== undefined &&
    (typeof rawPrices !== "object" || rawPrices === null || Array.isArray(rawPrices))
  ) {
    console.warn("migrateV14toV15: market.prices malformed; reseeding from content");
  }
  const retainedPrices =
    typeof rawPrices === "object" && rawPrices !== null && !Array.isArray(rawPrices)
      ? (rawPrices as Record<string, unknown>)
      : {};
  const prices: Record<string, string> = {};
  for (const ore of miningContent.oreTypes) {
    const raw = retainedPrices[ore.id];
    if (raw === undefined) {
      prices[ore.id] = ore.sellPriceMin.toString();
      continue;
    }
    const kept = parseAmountString(raw);
    if (kept === null) {
      console.warn(`migrateV14toV15: market.prices.${ore.id} malformed; using sellPriceMin`);
      prices[ore.id] = ore.sellPriceMin.toString();
      continue;
    }
    prices[ore.id] = kept.toString();
  }
  let lastTickMs = marketRaw.lastTickMs;
  if (typeof lastTickMs !== "number" || !Number.isFinite(lastTickMs)) {
    console.warn("migrateV14toV15: market.lastTickMs malformed; defaulting to savedAt");
    lastTickMs = env.savedAt;
  }
  let tickCount = marketRaw.tickCount;
  if (typeof tickCount !== "number" || !Number.isInteger(tickCount) || tickCount < 0) {
    console.warn("migrateV14toV15: market.tickCount malformed; defaulting to 0");
    tickCount = 0;
  }

  // §2.8 — lastRefreshCostByMine dropped (keyed by deleted mine ids;
  // Resurvey recomputes it; deserialize defaults the absent field to {}).
  // §2.9 — everything else (equippedPickaxeId, ownedPickaxeIds,
  // backpackCapacity, lastTick, rng.seed) rides the spreads 1:1.
  const { lastRefreshCostByMine: _droppedRefresh, ...mineRest } = mine;
  void _droppedRefresh;

  return {
    version: 15,
    savedAt: env.savedAt,
    state: {
      ...(env.state as Record<string, unknown>),
      rng: { seed: rng.seed, counter: rng.counter },
      mine: {
        ...mineRest,
        sites,
        inventory,
        credits: credits.toString(),
        activeMineId: activeShaftId,
        activeShaftId,
        unlockedShaftIds,
        ownedMiners,
      },
      market: { prices, lastTickMs, tickCount },
    },
  };
}

/**
 * v15 → v16 (028 tool rework): the `rusty` tier is REMOVED and replaced by
 * `wood` (same tier-1 stats); tools gain durability. Binding algorithm:
 * contracts/save-migration-v16.md §2 — rusty → wood remap of owned+equipped
 * (deduped, authored-ladder order), durability seeded FULL for every final
 * owned id, everything else rides the spreads 1:1. Never throws on malformed
 * input (Constitution V); the version guard's throw is the walker's existing
 * "start fresh" boundary.
 */
export function migrateV15toV16(env: RawEnvelope): RawEnvelope {
  if (env.version !== 15) {
    throw new Error(`migrateV15toV16 called with version ${env.version}`);
  }
  const mine = ((env.state as { mine?: Record<string, unknown> }).mine ?? {}) as Record<string, unknown>;

  // §2.1 (1) — collect owned ids: every string in ownedPickaxeIds (non-strings
  // dropped silently) PLUS equippedPickaxeId when it is a string (v7→v8
  // precedent: equipped always counts as owned).
  const rawIds = new Set<string>();
  if (Array.isArray(mine.ownedPickaxeIds)) {
    for (const x of mine.ownedPickaxeIds as unknown[]) {
      if (typeof x === "string") rawIds.add(x);
    }
  }
  if (typeof mine.equippedPickaxeId === "string") rawIds.add(mine.equippedPickaxeId);

  // §2.1 (2) — rusty → wood remap, deduped.
  const remapped = new Set<string>();
  for (const id of rawIds) remapped.add(id === "rusty" ? "wood" : id);

  // §2.1 (4) — equipped: remap rusty → wood; a result that is not an authored
  // pickaxe id falls back to the starter with a warn (malformed equipped must
  // not brick the save). Equipped is always owned, so seed it into the set.
  const rawEquipped =
    typeof mine.equippedPickaxeId === "string" ? mine.equippedPickaxeId : undefined;
  let equippedPickaxeId = rawEquipped === "rusty" ? "wood" : rawEquipped ?? "";
  if (!miningContent.pickaxes.some((p) => p.id === equippedPickaxeId)) {
    console.warn(
      "migrateV15toV16: mine.equippedPickaxeId malformed; falling back to the starter pickaxe",
    );
    equippedPickaxeId = miningContent.tuning.starterPickaxeId;
  }
  remapped.add(equippedPickaxeId);

  // §2.1 (3) — authored-ladder order; ghost ids cannot survive the filter
  // (v7→v8 precedent).
  const ownedPickaxeIds = miningContent.pickaxes
    .map((p) => p.id)
    .filter((id) => remapped.has(id));

  // §2.2 — seed FULL durability for every final owned id (serialized string).
  const pickaxeDurability: Record<string, string> = {};
  for (const id of ownedPickaxeIds) {
    const tier = miningContent.pickaxes.find((p) => p.id === id);
    if (tier) pickaxeDurability[id] = tier.durabilityMax.toString();
  }

  // §2.3 — everything else (credits, inventory, sites, unlocks, miners,
  // backpack, rng, market, lastTick) rides the spreads 1:1.
  return {
    version: 16,
    savedAt: env.savedAt,
    state: {
      ...(env.state as Record<string, unknown>),
      mine: {
        ...mine,
        equippedPickaxeId,
        ownedPickaxeIds,
        pickaxeDurability,
      },
    },
  };
}

/**
 * v16 → v17 (029 smelting): binding algorithm —
 * contracts/save-migration-v17.md §2. Seeds `mine.furnace` and `mine.bars`
 * when absent/non-object; everything else rides the spreads 1:1 (SC-004:
 * zero delta to existing progress). The walker chains every pre-v16 save
 * through this step automatically; no earlier step is edited.
 */
export function migrateV16toV17(env: RawEnvelope): RawEnvelope {
  if (env.version !== 16) {
    throw new Error(`migrateV16toV17 called with version ${env.version}`);
  }
  const mine = ((env.state as { mine?: Record<string, unknown> }).mine ?? {}) as Record<string, unknown>;

  const isPlainObject = (v: unknown): v is Record<string, unknown> =>
    typeof v === "object" && v !== null && !Array.isArray(v);

  return {
    version: 17,
    savedAt: env.savedAt,
    state: {
      ...(env.state as Record<string, unknown>),
      mine: {
        ...mine,
        // Belt-and-braces seeds: a save reaching this step never has these
        // keys (the guard is for hand-edited envelopes); deserialize owns
        // shape validation (contracts/save-migration-v17.md §2–§3).
        furnace: isPlainObject(mine.furnace) ? mine.furnace : { level: 0, queue: [] },
        bars: isPlainObject(mine.bars) ? mine.bars : {},
      },
    },
  };
}

/**
 * v17 → v18 (030 research tree): binding algorithm —
 * contracts/save-migration-v18.md §2. Seeds `mine.research` when
 * absent/non-object; everything else rides the spreads 1:1 (SC-002: zero
 * delta to existing progress). The walker chains every pre-v17 save through
 * this step automatically; no earlier step is edited (research R9).
 */
export function migrateV17toV18(env: RawEnvelope): RawEnvelope {
  if (env.version !== 17) {
    throw new Error(`migrateV17toV18 called with version ${env.version}`);
  }
  const mine = ((env.state as { mine?: Record<string, unknown> }).mine ?? {}) as Record<string, unknown>;

  const isPlainObject = (v: unknown): v is Record<string, unknown> =>
    typeof v === "object" && v !== null && !Array.isArray(v);

  return {
    version: 18,
    savedAt: env.savedAt,
    state: {
      ...(env.state as Record<string, unknown>),
      mine: {
        ...mine,
        // Belt-and-braces seed: a save reaching this step never has this key
        // (the guard is for hand-edited envelopes); deserialize owns shape
        // validation (contracts/save-migration-v18.md §2–§3).
        research: isPlainObject(mine.research) ? mine.research : { points: 0, researchedNodeIds: [] },
      },
    },
  };
}

/**
 * v18 → v19 (036 tier-grouped shafts + mining XP): binding algorithm —
 * contracts/save-migration-v19.md §2. The 17 retired single-vein shaft ids
 * remap onto the THREE consolidated tier shafts (data-model §4.1); `sites`
 * REBUILD (old entries dropped; the three new sites seeded via
 * `rollFreshRemaining` — deposits are regenerable content state, not player
 * progress); miner `assignedShaftId` remaps (unknown → null — an unmapped id
 * would idle the robot forever, autoMiner.ts); the refresh-cost cache
 * rebuilds on the consolidated ids; `miningXp: "0"` is ALWAYS written
 * (belt-and-braces, `migrateV17toV18` precedent). Everything else — credits,
 * inventory, pickaxes, backpack, furnace, bars, research, market, rng seed,
 * lastTick — rides the spreads untouched (FR-008/SC-005). Unknown shaft ids
 * drop gracefully (Constitution V — `evaluateShaftUnlocks` re-adds the
 * starter on the next action). Determinism: site seeding consumes RNG draws
 * → post-migration `rng.counter` differs from the saved value (engine-internal
 * continuity, same as `createInitialMiningState`); same input envelope →
 * byte-identical output (pure step; no clock).
 */

/** 036: retired v18 shaft id → consolidated tier shaft (data-model §4.1). */
const SHAFT_REMAP_V19: Record<string, string> = {
  copper: "tier-1",
  "lignite-coal": "tier-1",
  coal: "tier-1",
  "copper-tin": "tier-1",
  magnetite: "tier-2",
  iron: "tier-2",
  europa: "tier-2",
  "mineral-sand": "tier-2",
  "garnet-tin": "tier-2",
  "kaolinite-zeolite": "tier-2",
  salts: "tier-2",
  soapstone: "tier-2",
  "oil-sand": "tier-2",
  dolomite: "tier-2",
  mica: "tier-2",
  gold: "tier-5",
  redstone: "tier-5",
};

export function migrateV18toV19(env: RawEnvelope): RawEnvelope {
  if (env.version !== 18) {
    throw new Error(`migrateV18toV19 called with version ${env.version}`);
  }
  const state = env.state as {
    rng?: { seed?: unknown; counter?: unknown };
    mine?: Record<string, unknown>;
  };
  const mine = (state.mine ?? {}) as Record<string, unknown>;
  const starter = miningContent.tuning.starterMineId;

  // §2.1 — shaft ids: map → dedupe → authored content order (migrateV6toV7
  // precedent). Unknown ids drop; the starter is re-added by
  // evaluateShaftUnlocks on the next action if the set ends up empty.
  // Chain-seam invariant (migrateV6toV7's authored-check precedent): retired
  // ids remap through the table; ids ALREADY authored in current content pass
  // through untouched — earlier steps re-derive against current content (the
  // v14→v15 unlock re-derivation), so a walked save can legitimately carry
  // tier ids by the time it reaches this step.
  const authoredShaftIds = new Set(miningContent.mines.map((m) => m.id));
  const rawUnlocked = Array.isArray(mine.unlockedShaftIds) ? (mine.unlockedShaftIds as unknown[]) : [];
  const mappedUnlocked = new Set<string>();
  for (const x of rawUnlocked) {
    if (typeof x !== "string") continue;
    const target = SHAFT_REMAP_V19[x];
    if (target !== undefined) {
      mappedUnlocked.add(target);
    } else if (authoredShaftIds.has(x)) {
      mappedUnlocked.add(x);
    }
  }
  const unlockedShaftIds = miningContent.mines.map((m) => m.id).filter((id) => mappedUnlocked.has(id));
  const unlockedSet = new Set(unlockedShaftIds);

  // §2.1 — activeShaftId/activeMineId: map; starter fallback when the mapped
  // id is not unlocked (migrateV6toV7 precedent).
  const rawActive = typeof mine.activeShaftId === "string" ? mine.activeShaftId : starter;
  const mappedActive = SHAFT_REMAP_V19[rawActive] ?? rawActive;
  const activeShaftId = unlockedSet.has(mappedActive) ? mappedActive : starter;

  // §2.2 — sites REBUILD: old entries dropped; the three consolidated sites
  // seeded fresh through the save's own RNG (mirroring the v14→v15 wholesale
  // re-seed precedent; regenCount/blockProgress reset — deposits are
  // regenerable content state, and a pooled site cannot attribute history).
  const rawRng = state.rng;
  let rng: RngState = {
    seed: typeof rawRng?.seed === "string" ? rawRng.seed : "",
    counter:
      typeof rawRng?.counter === "number" && Number.isInteger(rawRng.counter) && rawRng.counter >= 0
        ? rawRng.counter
        : 0,
  };
  const sites: Record<string, unknown> = {};
  for (const mineDef of miningContent.mines) {
    for (const siteDef of mineDef.sites) {
      const nodeType = miningContent.nodeTypes.find((n) => n.id === siteDef.nodeTypeId);
      if (!nodeType) continue; // validator invariant — unreachable
      const rolled = rollFreshRemaining(nodeType, rng);
      rng = rolled.rng;
      const remaining: Record<string, string> = {};
      for (const [oreId, value] of Object.entries(rolled.remaining)) {
        remaining[oreId] = value.toString();
      }
      sites[siteDef.id] = { remaining, regenCount: 0, blockProgress: null };
    }
  }

  // §2.3 — miners: assignedShaftId remapped through the same table; the
  // chain-seam invariant applies (authored tier ids pass through; contract
  // §2.3's unknown → null); everything else on the instance rides the spread.
  const ownedMinersRaw = Array.isArray(mine.ownedMiners) ? mine.ownedMiners : [];
  const ownedMiners = ownedMinersRaw.map((m) => {
    const rec = (typeof m === "object" && m !== null && !Array.isArray(m)
      ? m
      : {}) as Record<string, unknown>;
    const assigned = typeof rec.assignedShaftId === "string" ? rec.assignedShaftId : null;
    const mapped =
      assigned !== null
        ? SHAFT_REMAP_V19[assigned] ?? (authoredShaftIds.has(assigned) ? assigned : null)
        : null;
    return { ...rec, assignedShaftId: mapped };
  });

  // §2.4 — refresh-cost cache rebuilt on the consolidated ids (stale keys
  // would be harmless, but the rebuild keeps the shape honest).
  const lastRefreshCostByMine: Record<string, string> = {};
  for (const m of miningContent.mines) lastRefreshCostByMine[m.id] = "0";

  return {
    version: 19,
    savedAt: env.savedAt,
    state: {
      ...(env.state as Record<string, unknown>),
      rng: { seed: rng.seed, counter: rng.counter },
      mine: {
        ...mine,
        activeMineId: activeShaftId,
        activeShaftId,
        unlockedShaftIds,
        sites,
        ownedMiners,
        lastRefreshCostByMine,
        // §2.5 — belt-and-braces XP seed (a save reaching this step never has
        // the key; the literal guards hand-edited envelopes).
        miningXp: "0",
      },
    },
  };
}

/** v19 → v20 (056): seed mine.prestige empty; everything else verbatim. */
export function migrateV19toV20(env: RawEnvelope): RawEnvelope {
  if (env.version !== 19) {
    throw new Error(`migrateV19toV20 called with version ${env.version}`);
  }
  const mine = ((env.state as { mine?: Record<string, unknown> }).mine ?? {}) as Record<string, unknown>;
  return {
    version: 20,
    savedAt: env.savedAt,
    state: {
      ...(env.state as Record<string, unknown>),
      mine: {
        ...mine,
        prestige: { points: 0, ownedUpgradeIds: [], hasPrestiged: false },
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
  14: migrateV14toV15,
  15: migrateV15toV16,
  16: migrateV16toV17,
  17: migrateV17toV18,
  18: migrateV18toV19,
  19: migrateV19toV20,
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
