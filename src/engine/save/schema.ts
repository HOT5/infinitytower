/**
 * Save schema v6 + pure (de)serialization (Constitution V). No I/O here.
 * Decimals are persisted as strings so JSON round-trips losslessly.
 *
 * v6 changes (see contracts/save-migration.md §3): `inventory` and
 * `site.remaining` are now per-channel `Record<oreId, string>` maps; sites
 * gain a `regenCount: number` field; a new top-level `market` slice holds
 * per-channel `prices`, `lastTickMs`, and `tickCount`. The channel-key
 * completeness invariant is asserted on deserialize: every authored
 * `content.oreTypes[*].id` MUST be a key in `inventory` AND in
 * `market.prices` (a missing key throws → fresh state via the load
 * boundary). `site.remaining` is keyed per the site's vein materials (025;
 * a subset of authored ore ids — originally keyed per `regenMix`), so this
 * stricter check is only on `inventory` and `market.prices`.
 *
 * The load pipeline is version-aware: `validateEnvelope` does only minimal
 * structural checks (so a v1–v5 save survives to `migrate`), `migrate`
 * upgrades the raw state to v6 (chain-collapses pre-v5 saves to fresh v5
 * then lifts to v6), and `deserialize` strictly parses the v6 shape —
 * throwing on malformed input, which the caller treats as "start fresh"
 * (never a silent wipe of a *valid* save).
 */
import { Decimal, d, ZERO } from "../../lib/decimal";
import { miningContent, type MiningTuning } from "../../content/mining";
import type {
  FurnaceState,
  MarketState,
  MineState,
  MiningState,
  OwnedMinerState,
  PowerState,
  QueuedBatch,
  PrestigeState,
  ResearchState,
  RngState,
  SiteState,
} from "../model";

// Coal-era sandbox branch: distinct save key so main's saves stay invisible
// here (fresh start). No migration while experimenting — decided at merge time.
export const SAVE_KEY = "infinity-tower/coal-era-save";
export const CURRENT_SAVE_VERSION = 20;

export interface SerializedRngState {
  seed: string;
  counter: number;
}

export interface SerializedSiteState {
  /** v6: per-channel remaining (keyed per oreId; Decimal → string). */
  remaining: Record<string, string>;
  /** v6: lifetime regen counter; native number. */
  regenCount: number;
  /** v9: current block in progress; null when no block targeted. Absent in pre-v9 saves. */
  blockProgress?: { oreId: string; hitsLanded: number } | null;
}

/** v11: serialized form of OwnedMinerState. v13: gains `inventory` (robot backpack). */
export interface SerializedOwnedMinerState {
  tierId: string;
  assignedShaftId: string | null;
  upgradeLevels: Record<string, number>;
  lastSwingMs: number;
  /** v13 (024): per-ore-type carried amounts (Decimal → string). Absent in
   *  pre-v13 saves — `migrateV12toV13` seeds `{}`; deserialize defaults to
   *  `{}` on missing/malformed input with a console.warn, never throws
   *  (Constitution V, FR-012). */
  inventory?: Record<string, string>;
}

export interface SerializedMineState {
  activeMineId: string;
  activeShaftId: string;
  unlockedShaftIds: string[];
  sites: Record<string, SerializedSiteState>;
  equippedPickaxeId: string;
  ownedPickaxeIds?: string[];
  /** 028 (v16): durability per owned pickaxe id (Decimal → string). OPTIONAL
   *  like `ownedPickaxeIds`; `migrateV15toV16` always writes it. Absent/malformed
   *  on deserialize → seeded FULL for owned ∪ equipped ids with a console.warn
   *  (contracts/save-migration-v16.md §3 — never throws). */
  pickaxeDurability?: Record<string, string>;
  /** v6: per-channel inventory (keyed per oreId; Decimal → string).
   *  Every authored `oreType.id` MUST be a key (zero is explicit "0"). */
  inventory: Record<string, string>;
  credits: string;
  lastRefreshCostByMine?: Record<string, string>;
  /** v11: owned auto miner instances (replaces scalar autoMinerTierId). */
  ownedMiners: SerializedOwnedMinerState[];
  /** v12: backpack carry capacity (Decimal → string). Absent in pre-v12 saves —
   *  deserialize falls back to the authored starter default with a warning
   *  (never throws; Constitution V). */
  backpackCapacity: string;
  /** v17 (029): furnace slice. Absent in pre-v17 saves — `migrateV16toV17`
   *  always seeds it; deserialize degrades malformed input gracefully
   *  (contracts/save-migration-v17.md §3 — never throws). */
  furnace?: { level: number; queue: SerializedQueuedBatch[] };
  /** v17 (029): per-bar stock (keyed per `BarDef.id`; Decimal → string).
   *  OPTIONAL on the serialized shape (pre-v17 saves + hand-edited envelopes
   *  lack it); `migrateV16toV17` always writes it, deserialize seeds `{}`. */
  bars?: Record<string, string>;
  /** v18 (030): research slice (data-model §2.3). Absent in pre-v18 saves —
   *  `migrateV17toV18` always seeds it; deserialize degrades malformed input
   *  gracefully (contracts/save-migration-v18.md §3 — never throws). */
  research?: { points: string; researchedNodeIds: string[] };
  /** v19 (036): total player-swing mining XP (Decimal → string). OPTIONAL
   *  (bars/furnace/research precedent): absent in pre-v19 saves and
   *  hand-edited envelopes — `migrateV18toV19` ALWAYS writes it; deserialize
   *  seeds d(0) + console.warn on absent/malformed input, never throws
   *  (contracts/save-migration-v19.md §3). */
  miningXp?: string;
  /** v20 (056): prestige slice. Absent in pre-v20 saves — `migrateV19toV20`
   *  always seeds it; deserialize degrades malformed input gracefully. */
  prestige?: { points: number; ownedUpgradeIds: string[]; hasPrestiged: boolean };
  /** 062 (FR-008/FR-009): power slice — generator count (bounded native
   *  counter, no Decimal fields). NO version bump on the coal-era sandbox
   *  branch (fresh SAVE_KEY — no old-shape save exists under this key; the
   *  migration decision is deferred to merge time). Absent / malformed on
   *  deserialize → seeded default + console.warn, never throws. */
  power?: {
    generatorCount: number;
    drillCount?: number;
    labCount?: number;
    science?: string;
    labSharePercent?: number;
    researchedIds?: string[];
  };
}

/** v17 (029): serialized form of a queued/running smelt batch. */
export interface SerializedQueuedBatch {
  uid: string;
  recipeId: string;
  startMs: number;
  durationMs: number;
}

export interface SerializedMarketState {
  /** v6: per-channel prices (keyed per oreId; Decimal → string). Every
   *  authored `oreType.id` MUST be a key. */
  prices: Record<string, string>;
  lastTickMs: number;
  tickCount: number;
}

/** Decimals serialized as strings; everything JSON-safe (v6). */
export interface SerializedState {
  rng: SerializedRngState;
  mine: SerializedMineState;
  market: SerializedMarketState;
  lastTick: number;
}

export interface SaveEnvelope {
  version: number; // schema version that wrote this save
  savedAt: number; // epoch ms (informational)
  state: SerializedState;
}

/** Loosely-typed envelope as read from disk, before version-specific migration. */
export interface RawEnvelope {
  version: number;
  savedAt: number;
  state: Record<string, unknown>;
}

/** Parse a Decimal string, throwing on malformed/non-finite input. */
function parseDecimal(value: unknown, field: string): Decimal {
  if (typeof value !== "string") {
    throw new Error(`Expected string for ${field}, got ${typeof value}`);
  }
  const result = d(value);
  if (!Number.isFinite(result.mantissa) || !Number.isFinite(result.exponent)) {
    throw new Error(`Malformed Decimal for ${field}: "${value}"`);
  }
  return result;
}

function asObject(value: unknown, field: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`Expected object for ${field}`);
  }
  return value as Record<string, unknown>;
}

function asInt(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`Expected number for ${field}`);
  }
  return value;
}

function asString(value: unknown, field: string): string {
  if (typeof value !== "string") {
    throw new Error(`Expected string for ${field}, got ${typeof value}`);
  }
  return value;
}

function deserializeRng(raw: unknown): RngState {
  const rng = asObject(raw, "rng");
  const counter = asInt(rng.counter, "rng.counter");
  if (counter < 0) throw new Error("rng.counter must be non-negative");
  return { seed: asString(rng.seed, "rng.seed"), counter };
}

/** Deserialize a per-channel Decimal map; every key in the map is parsed. */
function deserializeDecimalMap(raw: unknown, field: string): Record<string, Decimal> {
  const obj = asObject(raw, field);
  const out: Record<string, Decimal> = {};
  for (const [key, value] of Object.entries(obj)) {
    out[key] = parseDecimal(value, `${field}.${key}`);
  }
  return out;
}

/**
 * Assert every authored `oreType.id` is present in `map`. Used by inventory
 * + market.prices (the channel-key completeness invariant; see
 * contracts/save-migration.md §3.1). `site.remaining` is keyed per
 * `regenMix` only, so it is NOT subject to this check.
 */
function assertChannelKeysComplete(map: Record<string, Decimal>, field: string): void {
  for (const ore of miningContent.oreTypes) {
    if (!(ore.id in map)) {
      throw new Error(`Missing oreType "${ore.id}" in ${field}`);
    }
  }
}

function deserializeSites(raw: unknown): Record<string, SiteState> {
  const sites = asObject(raw, "mine.sites");
  const out: Record<string, SiteState> = {};
  for (const [id, value] of Object.entries(sites)) {
    const site = asObject(value, `mine.sites.${id}`);
    const remaining = deserializeDecimalMap(site.remaining, `mine.sites.${id}.remaining`);
    const regenCount = asInt(site.regenCount, `mine.sites.${id}.regenCount`);
    if (regenCount < 0) {
      throw new Error(`mine.sites.${id}.regenCount must be non-negative`);
    }
    let blockProgress: { oreId: string; hitsLanded: number } | null = null;
    if (site.blockProgress !== null && site.blockProgress !== undefined) {
      const bp = asObject(site.blockProgress, `mine.sites.${id}.blockProgress`);
      blockProgress = {
        oreId: asString(bp.oreId, `mine.sites.${id}.blockProgress.oreId`),
        hitsLanded: asInt(bp.hitsLanded, `mine.sites.${id}.blockProgress.hitsLanded`),
      };
    }
    out[id] = { remaining, regenCount, blockProgress };
  }
  return out;
}

function deserializeInventory(raw: unknown): Record<string, Decimal> {
  const inv = deserializeDecimalMap(raw, "mine.inventory");
  assertChannelKeysComplete(inv, "mine.inventory");
  return inv;
}

function deserializeOwnedMiner(raw: unknown, idx: number): OwnedMinerState {
  const m = asObject(raw, `mine.ownedMiners[${idx}]`);
  const upgradeLevels: Record<string, number> = {};
  if (m.upgradeLevels && typeof m.upgradeLevels === "object" && !Array.isArray(m.upgradeLevels)) {
    for (const [k, v] of Object.entries(m.upgradeLevels as Record<string, unknown>)) {
      upgradeLevels[k] = asInt(v, `mine.ownedMiners[${idx}].upgradeLevels.${k}`);
    }
  }
  // v13 (024): robot backpack. Missing → `{}` (the migration seeds it; only
  // hand-edited saves hit this path); malformed → `{}` + warning. Never
  // throws — a bad backpack must not wipe the rest of the save (FR-012).
  let inventory: Record<string, Decimal> = {};
  if (m.inventory !== undefined && m.inventory !== null) {
    try {
      inventory = deserializeDecimalMap(m.inventory, `mine.ownedMiners[${idx}].inventory`);
    } catch {
      inventory = {};
      console.warn(
        `save: mine.ownedMiners[${idx}].inventory malformed; defaulting to an empty robot backpack`,
      );
    }
  }
  return {
    tierId: asString(m.tierId, `mine.ownedMiners[${idx}].tierId`),
    assignedShaftId: typeof m.assignedShaftId === "string" ? m.assignedShaftId : null,
    upgradeLevels,
    lastSwingMs: asInt(m.lastSwingMs, `mine.ownedMiners[${idx}].lastSwingMs`),
    inventory,
  };
}

/** 028 (v16): pickaxe durability map parse — contracts/save-migration-v16.md §3.
 *  Absent (undefined — the legitimate fresh-save case: serialize omits the key) →
 *  seed FULL for owned ∪ equipped ids silently (043 F-11); malformed non-object
 *  (null / 42 / [] / "str") → the same seed with a warn. Well-formed → parsed
 *  entry-by-entry; a malformed or negative value falls back to
 *  full for that id with a warn; values above `durabilityMax` clamp to max;
 *  keys that are not owned are kept as-is (dead state degrades gracefully).
 *  Never throws (Constitution V). */
function parsePickaxeDurability(
  raw: unknown,
  ownedIds: string[],
  equippedId: string,
): Record<string, Decimal> {
  const durabilityMaxOf = (id: string): Decimal | undefined =>
    miningContent.pickaxes.find((p) => p.id === id)?.durabilityMax;
  const absent = raw === undefined;
  if (absent || raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    if (!absent) {
      console.warn(
        "save: mine.pickaxeDurability missing/malformed; seeding full durability for owned tools",
      );
    }
    const seeded: Record<string, Decimal> = {};
    for (const id of new Set([...ownedIds, equippedId])) {
      const max = durabilityMaxOf(id);
      if (max) seeded[id] = max;
    }
    return seeded;
  }
  const out: Record<string, Decimal> = {};
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    const max = durabilityMaxOf(id);
    let parsed: Decimal | null = null;
    try {
      parsed = parseDecimal(value, `mine.pickaxeDurability.${id}`);
    } catch {
      // fall through to the full-durability fallback below
    }
    if (parsed === null || parsed.lt(ZERO)) {
      if (max) {
        console.warn(`save: mine.pickaxeDurability.${id} malformed; seeding full durability`);
        out[id] = max;
      }
      // unknown id + malformed value → dropped (dead state, nothing to seed)
      continue;
    }
    out[id] = max && parsed.gt(max) ? max : parsed;
  }
  return out;
}

/** v17 (029): furnace parse — contracts/save-migration-v17.md §3. Missing /
 *  malformed → seed `{ level: 0, queue: [] }` + warn. Malformed queue entries
 *  (bad uid/recipeId/times, or an unknown `recipeId`) are dropped with a warn;
 *  an out-of-range `level` clamps to 0 + warn. Never throws (Constitution V). */
function parseFurnace(raw: unknown): FurnaceState {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    console.warn("save: mine.furnace missing/malformed; seeding a fresh furnace");
    return { level: 0, queue: [] };
  }
  const obj = raw as Record<string, unknown>;
  let level = 0;
  if (typeof obj.level !== "number" || !Number.isFinite(obj.level)) {
    console.warn("save: mine.furnace.level malformed; seeding level 0");
  } else if (obj.level < 0 || obj.level > miningContent.furnaceLevels.length - 1) {
    console.warn(`save: mine.furnace.level ${obj.level} out of range; clamping to 0`);
  } else {
    level = obj.level;
  }
  const queue: QueuedBatch[] = [];
  if (Array.isArray(obj.queue)) {
    for (const entry of obj.queue) {
      if (
        typeof entry !== "object" ||
        entry === null ||
        Array.isArray(entry)
      ) {
        console.warn("save: mine.furnace.queue entry malformed; dropped");
        continue;
      }
      const b = entry as Record<string, unknown>;
      if (
        typeof b.uid !== "string" ||
        typeof b.recipeId !== "string" ||
        typeof b.startMs !== "number" ||
        !Number.isFinite(b.startMs) ||
        typeof b.durationMs !== "number" ||
        !Number.isFinite(b.durationMs)
      ) {
        console.warn("save: mine.furnace.queue entry malformed; dropped");
        continue;
      }
      if (!miningContent.smeltRecipes.some((r) => r.id === b.recipeId)) {
        console.warn(`save: mine.furnace.queue entry references unknown recipe "${b.recipeId}"; dropped`);
        continue;
      }
      queue.push({ uid: b.uid, recipeId: b.recipeId, startMs: b.startMs, durationMs: b.durationMs });
    }
  } else {
    console.warn("save: mine.furnace.queue malformed; seeding an empty queue");
  }
  return { level, queue };
}

/** v17 (029): bar stock parse — non-object → `{}` + warn; a non-finite value
 *  drops that key + warn; keys not authored in `content.bars` are dropped. */
function parseBars(raw: unknown): Record<string, Decimal> {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    console.warn("save: mine.bars missing/malformed; seeding an empty bar stock");
    return {};
  }
  const out: Record<string, Decimal> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!miningContent.bars.some((b) => b.id === key)) {
      console.warn(`save: mine.bars unknown bar "${key}"; dropped`);
      continue;
    }
    try {
      out[key] = parseDecimal(value, `mine.bars.${key}`);
    } catch {
      console.warn(`save: mine.bars.${key} malformed; dropped`);
    }
  }
  return out;
}

/** v18 (030): research parse — contracts/save-migration-v18.md §3. Missing /
 *  malformed slice → seed `{ points: 0, researchedNodeIds: [] }` + warn;
 *  malformed/non-finite `points` → ZERO + warn; non-string entries dropped
 *  + warn; ids NOT in `content.researchNodes` dropped + warn (029
 *  unknown-`recipeId` precedent); duplicates collapse (FR-005). Never throws
 *  — a bad research slice must not wipe the rest of the save (Constitution V). */
function parseResearch(raw: unknown): ResearchState {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    console.warn("save: mine.research missing/malformed; seeding an empty research slice");
    return { points: ZERO, researchedNodeIds: [] };
  }
  const obj = raw as Record<string, unknown>;
  let points = ZERO;
  if (obj.points !== undefined) {
    try {
      points = parseDecimal(obj.points, "mine.research.points");
    } catch {
      console.warn("save: mine.research.points malformed; defaulting to 0");
    }
  }
  const ids: string[] = [];
  const seen = new Set<string>();
  if (Array.isArray(obj.researchedNodeIds)) {
    for (const entry of obj.researchedNodeIds) {
      if (typeof entry !== "string") {
        console.warn("save: mine.research.researchedNodeIds entry malformed; dropped");
        continue;
      }
      if (!miningContent.researchNodes.some((n) => n.id === entry)) {
        console.warn(`save: mine.research unknown node "${entry}"; dropped`);
        continue;
      }
      if (seen.has(entry)) continue; // duplicates collapse (FR-005)
      seen.add(entry);
      ids.push(entry);
    }
  } else {
    console.warn("save: mine.research.researchedNodeIds malformed; seeding an empty id list");
  }
  return { points, researchedNodeIds: ids };
}

/** v19 (036): mining XP parse — contracts/save-migration-v19.md §3. Absent
 *  or malformed → seed d(0) + warn. Never throws (Constitution V — the
 *  feedback field must not wipe the rest of the save). */
function parseMiningXp(raw: unknown): Decimal {
  if (raw !== undefined) {
    try {
      return parseDecimal(raw, "mine.miningXp");
    } catch {
      console.warn("save: mine.miningXp malformed; defaulting to 0");
    }
  } else {
    console.warn("save: mine.miningXp missing; defaulting to 0");
  }
  return ZERO;
}

/** v20 (056): prestige parse — absent/malformed → seeded empty + warn. Never throws. */
function parsePrestige(raw: unknown): PrestigeState {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    console.warn("save: mine.prestige missing/malformed; seeding an empty prestige slice");
    return { points: 0, ownedUpgradeIds: [], hasPrestiged: false };
  }
  const obj = raw as Record<string, unknown>;
  const points = typeof obj.points === "number" && Number.isFinite(obj.points) && obj.points >= 0 ? Math.trunc(obj.points) : 0;
  const ownedUpgradeIds = Array.isArray(obj.ownedUpgradeIds)
    ? obj.ownedUpgradeIds.filter((x): x is string => typeof x === "string")
    : [];
  return { points, ownedUpgradeIds, hasPrestiged: obj.hasPrestiged === true };
}

/** 062 (FR-008, contracts/generator-engine.md §7): power-slice parse —
 *  absent / non-object / negative / non-finite → the seeded starter count +
 *  console.warn; well-formed finite ≥ 0 → Math.trunc (prestige-points
 *  precedent). Never throws (Constitution V — loadGame never throws to the
 *  UI). No version bump / no migration on this branch (FR-009). */
function parsePower(raw: unknown, tuning: MiningTuning): PowerState {
  const seeded = (): PowerState => {
    console.warn(
      `save: mine.power missing/malformed; seeding the starter counts (generators ${tuning.starterGenerators}, drills ${tuning.starterDrills})`,
    );
    return {
      generatorCount: tuning.starterGenerators,
      drillCount: tuning.starterDrills,
      labCount: tuning.starterLabs,
      science: ZERO,
      labSharePercent: tuning.defaultLabSharePercent,
      researchedIds: [],
    };
  };
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return seeded();
  const obj = raw as Record<string, unknown>;
  if (
    typeof obj.generatorCount !== "number" ||
    !Number.isFinite(obj.generatorCount) ||
    obj.generatorCount < 0
  ) {
    return seeded();
  }
  let drillCount = tuning.starterDrills;
  if (
    typeof obj.drillCount === "number" &&
    Number.isFinite(obj.drillCount) &&
    obj.drillCount >= 0
  ) {
    drillCount = Math.trunc(obj.drillCount);
  } else {
    console.warn(
      `save: mine.power.drillCount missing/malformed; seeding the starter drill count (${tuning.starterDrills})`,
    );
  }
  let labCount = tuning.starterLabs;
  if (
    typeof obj.labCount === "number" &&
    Number.isFinite(obj.labCount) &&
    obj.labCount >= 0
  ) {
    labCount = Math.trunc(obj.labCount);
  } else {
    console.warn(
      `save: mine.power.labCount missing/malformed; seeding the starter lab count (${tuning.starterLabs})`,
    );
  }
  let science = ZERO;
  if (obj.science !== undefined) {
    try {
      science = parseDecimal(obj.science, "mine.power.science");
    } catch {
      console.warn("save: mine.power.science malformed; defaulting to 0");
    }
  } else {
    console.warn("save: mine.power.science missing; defaulting to 0");
  }
  let labSharePercent = tuning.defaultLabSharePercent;
  if (
    typeof obj.labSharePercent === "number" &&
    Number.isFinite(obj.labSharePercent) &&
    obj.labSharePercent >= 0
  ) {
    labSharePercent = Math.min(100, Math.trunc(obj.labSharePercent));
  } else {
    console.warn(
      `save: mine.power.labSharePercent missing/malformed; seeding the default share (${tuning.defaultLabSharePercent})`,
    );
  }
  const researchedIds: string[] = [];
  const seenResearchIds = new Set<string>();
  if (Array.isArray(obj.researchedIds)) {
    for (const entry of obj.researchedIds) {
      if (typeof entry !== "string") {
        console.warn("save: mine.power.researchedIds entry malformed; dropped");
        continue;
      }
      if (!miningContent.coalResearch.some((r) => r.id === entry)) {
        console.warn(`save: mine.power.researchedIds unknown item "${entry}"; dropped`);
        continue;
      }
      if (seenResearchIds.has(entry)) continue;
      seenResearchIds.add(entry);
      researchedIds.push(entry);
    }
  } else {
    console.warn("save: mine.power.researchedIds malformed; seeding an empty id list");
  }
  return {
    generatorCount: Math.trunc(obj.generatorCount),
    drillCount,
    labCount,
    science,
    labSharePercent,
    researchedIds,
  };
}

function deserializeMine(raw: unknown): MineState {
  const mine = asObject(raw, "mine");
  const ownedMiners: OwnedMinerState[] = Array.isArray(mine.ownedMiners)
    ? mine.ownedMiners.map((m, i) => deserializeOwnedMiner(m, i))
    : [];
  const equippedPickaxeId = asString(mine.equippedPickaxeId, "mine.equippedPickaxeId");
  const ownedPickaxeIds = Array.isArray(mine.ownedPickaxeIds)
    ? mine.ownedPickaxeIds.map((x, i) => asString(x, `mine.ownedPickaxeIds[${i}]`))
    : [equippedPickaxeId];
  return {
    activeMineId: asString(mine.activeMineId, "mine.activeMineId"),
    activeShaftId: asString(mine.activeShaftId, "mine.activeShaftId"),
    unlockedShaftIds: Array.isArray(mine.unlockedShaftIds)
      ? mine.unlockedShaftIds.map((x, i) => asString(x, `mine.unlockedShaftIds[${i}]`))
      : (() => {
          throw new Error("Expected array for mine.unlockedShaftIds");
        })(),
    sites: deserializeSites(mine.sites),
    equippedPickaxeId,
    ownedPickaxeIds,
    pickaxeDurability: parsePickaxeDurability(mine.pickaxeDurability, ownedPickaxeIds, equippedPickaxeId),
    inventory: deserializeInventory(mine.inventory),
    credits: parseDecimal(mine.credits, "mine.credits"),
    lastRefreshCostByMine: deserializeDecimalMap(
      mine.lastRefreshCostByMine ?? {},
      "mine.lastRefreshCostByMine",
    ),
    ownedMiners,
    backpackCapacity: parseBackpackCapacity(mine.backpackCapacity),
    furnace: parseFurnace(mine.furnace),
    bars: parseBars(mine.bars),
    research: parseResearch(mine.research),
    miningXp: parseMiningXp(mine.miningXp),
    prestige: parsePrestige(mine.prestige),
    power: parsePower(mine.power, miningContent.tuning),
  };
}

/** v12 capacity parse: absent/malformed/non-positive → authored starter default
 *  with a console warning. Never throws (Constitution V — old saves survive). */
function parseBackpackCapacity(raw: unknown): Decimal {
  const starter = miningContent.tuning.backpackStarterCapacity;
  if (raw === undefined) {
    console.warn(`save: mine.backpackCapacity missing; using starter default "${starter}"`);
    return starter;
  }
  try {
    const value = parseDecimal(raw, "mine.backpackCapacity");
    if (value.gt(ZERO)) return value;
  } catch {
    // fall through to default
  }
  console.warn(`save: mine.backpackCapacity invalid ("${String(raw)}"); using starter default "${starter}"`);
  return starter;
}

function deserializeMarket(raw: unknown): MarketState {
  const market = asObject(raw, "market");
  const prices = deserializeDecimalMap(market.prices, "market.prices");
  assertChannelKeysComplete(prices, "market.prices");
  const lastTickMs = asInt(market.lastTickMs, "market.lastTickMs");
  const tickCount = asInt(market.tickCount, "market.tickCount");
  if (tickCount < 0) throw new Error("market.tickCount must be non-negative");
  return { prices, lastTickMs, tickCount };
}

/** Serialize a per-channel Decimal map (Decimal → string). */
function serializeDecimalMap(map: Record<string, Decimal>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(map)) out[key] = value.toString();
  return out;
}

/** MiningState -> SerializedState (Decimal.toString()). */
export function serialize(state: MiningState): SerializedState {
  const sites: Record<string, SerializedSiteState> = {};
  for (const [id, site] of Object.entries(state.mine.sites)) {
    sites[id] = {
      remaining: serializeDecimalMap(site.remaining),
      regenCount: site.regenCount,
      blockProgress: site.blockProgress,
    };
  }
  return {
    rng: { ...state.rng },
    mine: {
      activeMineId: state.mine.activeMineId,
      activeShaftId: state.mine.activeShaftId,
      unlockedShaftIds: state.mine.unlockedShaftIds,
      sites,
      equippedPickaxeId: state.mine.equippedPickaxeId,
      ownedPickaxeIds: state.mine.ownedPickaxeIds,
      // 028 (v16): absent map stays absent (absent key = FULL durability);
      // the migration always seeds it for migrated saves.
      pickaxeDurability: state.mine.pickaxeDurability
        ? serializeDecimalMap(state.mine.pickaxeDurability)
        : undefined,
      inventory: serializeDecimalMap(state.mine.inventory),
      credits: state.mine.credits.toString(),
      lastRefreshCostByMine: serializeDecimalMap(state.mine.lastRefreshCostByMine ?? {}),
      // v13 (024): mapped explicitly — the old `{ ...m }` spread would leak
      // Decimal objects into JSON instead of lossless strings (research §R6).
      ownedMiners: state.mine.ownedMiners.map((m) => ({
        tierId: m.tierId,
        assignedShaftId: m.assignedShaftId,
        upgradeLevels: m.upgradeLevels,
        lastSwingMs: m.lastSwingMs,
        inventory: serializeDecimalMap(m.inventory),
      })),
      backpackCapacity: state.mine.backpackCapacity.toString(),
      // v17 (029): explicit mapping — Decimals as strings, queue entries
      // field-by-field (the 024 ownedMiners lesson: never spread raw state).
      furnace: state.mine.furnace
        ? {
            level: state.mine.furnace.level,
            queue: state.mine.furnace.queue.map((b) => ({
              uid: b.uid,
              recipeId: b.recipeId,
              startMs: b.startMs,
              durationMs: b.durationMs,
            })),
          }
        : undefined,
      bars: serializeDecimalMap(state.mine.bars ?? {}),
      // v18 (030): explicit mapping — Decimal as string (the 024 ownedMiners
      // lesson: never spread raw state into JSON).
      research: state.mine.research
        ? {
            points: state.mine.research.points.toString(),
            researchedNodeIds: [...state.mine.research.researchedNodeIds],
          }
        : undefined,
      // v19 (036): Decimal → string (the 024 ownedMiners lesson: never spread
      // raw state into JSON).
      miningXp: state.mine.miningXp?.toString(),
      prestige: state.mine.prestige
        ? {
            points: state.mine.prestige.points,
            ownedUpgradeIds: [...state.mine.prestige.ownedUpgradeIds],
            hasPrestiged: state.mine.prestige.hasPrestiged,
          }
        : undefined,
      // 062: explicit field-by-field mapping (the 024 lesson: never spread
      // raw state) — no Decimal fields in this slice.
      power: state.mine.power
        ? {
            generatorCount: state.mine.power.generatorCount,
            drillCount: state.mine.power.drillCount ?? miningContent.tuning.starterDrills,
            labCount: state.mine.power.labCount ?? miningContent.tuning.starterLabs,
            science: (state.mine.power.science ?? ZERO).toString(),
            labSharePercent:
              state.mine.power.labSharePercent ?? miningContent.tuning.defaultLabSharePercent,
            researchedIds: [...(state.mine.power.researchedIds ?? [])],
          }
        : undefined,
    },
    market: {
      prices: serializeDecimalMap(state.market.prices),
      lastTickMs: state.market.lastTickMs,
      tickCount: state.market.tickCount,
    },
    lastTick: state.lastTick,
  };
}

/** SerializedState -> MiningState (new Decimal(...)). Throws on malformed input. */
export function deserialize(s: SerializedState): MiningState {
  return {
    version: CURRENT_SAVE_VERSION,
    rng: deserializeRng(s.rng),
    mine: deserializeMine(s.mine),
    market: deserializeMarket(s.market),
    lastTick: asInt(s.lastTick, "lastTick"),
  };
}

/** Wrap current state into an envelope ready to persist. */
export function toEnvelope(state: MiningState, nowMs: number): SaveEnvelope {
  return {
    version: CURRENT_SAVE_VERSION,
    savedAt: nowMs,
    state: serialize(state),
  };
}

type ValidationResult = { ok: true; value: RawEnvelope } | { ok: false; error: string };

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Minimal structural validation (version-agnostic): an object with a numeric
 * `version`, numeric `savedAt`, and an object `state`. Version-specific shape
 * is enforced later by `migrate` + `deserialize`, so older saves are not
 * rejected here. Never throws.
 */
export function validateEnvelope(raw: unknown): ValidationResult {
  if (!isObject(raw)) return { ok: false, error: "Envelope is not an object" };
  if (typeof raw.version !== "number") return { ok: false, error: "Missing/invalid version" };
  if (typeof raw.savedAt !== "number") return { ok: false, error: "Missing/invalid savedAt" };
  if (!isObject(raw.state)) return { ok: false, error: "Missing/invalid state" };
  return {
    ok: true,
    value: { version: raw.version, savedAt: raw.savedAt, state: raw.state },
  };
}
