/**
 * 062 power engine — the generator system (roadmap v2 "Power Era MVP",
 * step 1; contracts/generator-engine.md §§2–3, §5 binding).
 *
 * Pure and clock-free (Constitution III/IV): every function takes its time
 * inputs as parameters; no `Math.random()`, no `Date.now()`, no I/O. Reject/
 * no-op paths return the SAME state reference (store convention). Content
 * refs are resolved from `MiningContent` — the string of any ore id appears
 * in NO engine file (Principle II).
 *
 * Generators are declarative content: the engine reads `content.generators[0]`
 * as THE generator (scalar slice, research R6 — a second authored type is out
 * of contract until the slice becomes keyed). They burn `fuelOreId` at
 * `burnPerSec` and make `powerPerSec` while fuelled; settlement rides the
 * existing rAF `tick` fan-out. Power made is a FLOW —
 * nothing cumulative is stored (data-model §2.5).
 */
import { d, ZERO, Decimal } from "../lib/decimal";
import type { CoalResearchItemDef, CoalResearchRateTarget, MiningContent } from "../content/mining";
import type { MiningState, PowerState } from "./model";

/** THE generator (scalar slice — contract §1). Undefined only on invalid content (validator-gated). */
function theGenerator(content: MiningContent) {
  return content.generators[0];
}

/** Owned count with the graceful-default read idiom (data-model §2.1). */
function generatorCount(state: MiningState, content: MiningContent): number {
  return state.mine.power?.generatorCount ?? content.tuning.starterGenerators;
}

/**
 * The burn/make pass — the ONLY place coal is consumed by generators
 * (FR-003; contract §2). `elapsedMs` is an INPUT (the store's tick fan-out
 * computes it off `lastTick`); settlement never reads a clock.
 *
 * Demand = count × burnPerSec × elapsed/1000 — every operation a Decimal
 * wrapper call (ms→s conversion INSIDE Decimal; native values enter only via
 * `d(...)` at the boundary). Burn is
 * clamped to the available stock: coal NEVER goes negative (FR-004). A settle
 * that cannot cover demand burns all of it and reports starved — continuous,
 * no cliff between "full" and "zero" (Edge Cases).
 *
 * Nothing else is stored — power made is a flow (data-model §2.5).
 */
export function stokerCount(state: MiningState): number {
  return state.mine.power?.stokerCount ?? 0;
}

export function minerCount(state: MiningState): number {
  return state.mine.power?.minerCount ?? 0;
}

export function researcherCount(state: MiningState): number {
  return state.mine.power?.researcherCount ?? 0;
}

export function staffedGenerators(state: MiningState, content: MiningContent): number {
  return Math.min(generatorCount(state, content), stokerCount(state));
}

export function settleGenerators(
  state: MiningState,
  content: MiningContent,
  elapsedMs: number,
): MiningState {
  const gen = theGenerator(content);
  if (!gen) return state;
  const count = staffedGenerators(state, content);
  if (elapsedMs <= 0 || count <= 0) return state; // same reference (store convention)
  const demand = d(count).mul(gen.burnPerSec).mul(d(elapsedMs)).div(d(1000));
  const balance = state.mine.inventory[gen.fuelOreId] ?? ZERO;
  const available = balance.gt(ZERO) ? balance : ZERO;
  const burned = demand.lt(available) ? demand : available; // min(demand, max(balance, 0))
  if (burned.lte(ZERO)) return state; // starved no-op — same reference
  return {
    ...state,
    mine: {
      ...state.mine,
      inventory: { ...state.mine.inventory, [gen.fuelOreId]: balance.sub(burned) },
    },
  };
}

/**
 * The flat tap (FR-001/FR-012; contract §3, research R2): the tap-to-mine
 * button adds exactly `tuning.tapYield.qty` of `tuning.tapYield.oreId` to the
 * stock. ALWAYS succeeds — no reject path (a tap is never blocked), no RNG
 * consumption (`state.rng` byte-identical), no clamp, no site contact,
 * no wear, no unlock evaluation.
 */
export function applyTap(state: MiningState, content: MiningContent): MiningState {
  const oreId = state.mine.power?.tapOreId ?? content.tuning.tapYield.oreId;
  const qty = content.tuning.tapYield.qty;
  const inventory = { ...state.mine.inventory };
  inventory[oreId] = (inventory[oreId] ?? ZERO).add(qty);
  return { ...state, mine: { ...state.mine, inventory } };
}

export function setTapTarget(state: MiningState, content: MiningContent, oreId: string): MiningState {
  if (!content.oreTypes.some((o) => o.id === oreId)) return state;
  const current = state.mine.power?.tapOreId ?? content.tuning.tapYield.oreId;
  if (oreId === current) return state;
  return {
    ...state,
    mine: { ...state.mine, power: { ...powerSlice(state, content), tapOreId: oreId } },
  };
}

/**
 * Starvation is a DISTINCT, QUERYABLE state (FR-004) driving the visible
 * starvation + fix communication (FR-007): generators exist and the fuel
 * stock is at or below zero. DERIVED — never persisted (data-model §2.5).
 */
export function isGeneratorStarved(state: MiningState, content: MiningContent): boolean {
  const gen = theGenerator(content);
  if (!gen) return false;
  if (generatorCount(state, content) <= 0) return false;
  const balance = state.mine.inventory[gen.fuelOreId] ?? ZERO;
  return balance.lte(ZERO);
}

/**
 * Display helpers (contract §5; FR-006) — read-only, derived, never
 * persisted. Burn = count × burnPerSec. NO power-used helper this row:
 * no consumers exist yet (row 063 makes it real — YAGNI rung 1); the UI
 * displays an honest 0 with copy that says so.
 */
export function generatorBurnPerSec(state: MiningState, content: MiningContent): Decimal {
  const gen = theGenerator(content);
  if (!gen) return ZERO;
  return d(staffedGenerators(state, content)).mul(gen.burnPerSec);
}

/** Power made = count × powerPerSec — ZERO when starved (US2 scenario 2). */
export function powerMadePerSec(state: MiningState, content: MiningContent): Decimal {
  if (!theGenerator(content) || staffedGenerators(state, content) <= 0 || isGeneratorStarved(state, content)) return ZERO;
  return totalPowerCapacity(state, content);
}

/**
 * The price curve (contract §4; research R4): price = basePrice ×
 * growth^k with k = generators bought beyond the starter count — first
 * extra costs exactly basePrice. `k` is a native bounded-counter input
 * the pow reaches Decimal
 * through the wrapper — NO native Math.pow on this curve (the spec's Edge
 * Cases bind it to a Decimal computation at large counts; the legacy
 * economy helpers keep their own bounded-level pattern, out of scope).
 */
export function generatorPrice(content: MiningContent, count: number): Decimal {
  const gen = theGenerator(content);
  if (!gen) return ZERO; // invalid content — validator-gated; unreachable via buyGenerator
  const k = Math.max(0, count - content.tuning.starterGenerators);
  return gen.basePrice.mul(d(gen.priceGrowth).pow(k));
}

/**
 * The purchase (FR-005; contract §4) — the row's only spend sink. Reject
 * paths return the SAME reference with nothing spent: absent generator
 * content, or the price channel strictly below the price (`lt` —
 * affordable AT equality, Decimal comparison, no float drift). Success
 * deducts the price EXACTLY and increments the count.
 */
export function buyGenerator(state: MiningState, content: MiningContent): MiningState {
  const gen = theGenerator(content);
  if (!gen) return state;
  const count = generatorCount(state, content);
  const price = generatorPrice(content, count);
  const balance = state.mine.inventory[gen.priceOreId] ?? ZERO;
  if (balance.lt(price)) return state; // unaffordable — same reference, nothing spent
  const inventory = { ...state.mine.inventory };
  inventory[gen.priceOreId] = balance.sub(price);
  return {
    ...state,
    mine: {
      ...state.mine,
      power: { ...powerSlice(state, content), generatorCount: count + 1 },
      inventory,
    },
  };
}

export interface FleetView {
  oreId: string;
  displayName: string;
  owned: number;
  running: number;
  stopped: number;
  stopReason: "starved" | "unstaffed" | "diverted" | "power-short" | null;
  digPerSec: Decimal;
  nextPrice: Decimal;
}

interface FleetAllocation {
  oreId: string;
  owned: number;
  running: number;
  stopped: number;
  stopReason: "starved" | "unstaffed" | "diverted" | "power-short" | null;
  draw: Decimal;
  digRate: Decimal;
}

function drillCountRead(state: MiningState, oreId: string): number {
  return state.mine.power?.drillCounts?.[oreId] ?? 0;
}

export function totalDrillsOwned(state: MiningState, content: MiningContent): number {
  let total = 0;
  for (const fleet of content.drills) total += drillCountRead(state, fleet.digsOreId);
  return total;
}

function allocateFleets(state: MiningState, content: MiningContent): FleetAllocation[] {
  const override = rateOverrideValue("drillDig", state, content);
  const starved = isGeneratorStarved(state, content);
  const share = labSharePercent(state, content);
  let remainingMiners = minerCount(state);
  let remainingPower = drillPower(state, content);
  return content.drills.map((fleet, index) => {
    const owned = drillCountRead(state, fleet.digsOreId);
    const minersAtTurn = remainingMiners;
    const cap = Math.min(owned, remainingMiners);
    const capacity = remainingPower.div(fleet.powerDrawPerSec).floor();
    const running = capacity.lt(cap) ? capacity.toNumber() : cap;
    remainingPower = remainingPower.sub(d(running).mul(fleet.powerDrawPerSec));
    remainingMiners -= running;
    const stopped = Math.max(0, owned - running);
    let stopReason: FleetAllocation["stopReason"] = null;
    if (stopped > 0) {
      if (starved) stopReason = "starved";
      else if (minersAtTurn <= 0) stopReason = "unstaffed";
      else if (share > 0) stopReason = "diverted";
      else stopReason = "power-short";
    }
    return {
      oreId: fleet.digsOreId,
      owned,
      running,
      stopped,
      stopReason,
      draw: fleet.powerDrawPerSec,
      digRate: index === 0 && override ? override : fleet.digPerSec,
    };
  });
}

export function settleDrills(
  state: MiningState,
  content: MiningContent,
  elapsedMs: number,
): MiningState {
  if (elapsedMs <= 0) return state;
  if (!content.drills.some((fleet) => drillCountRead(state, fleet.digsOreId) > 0)) return state;
  let inventory = state.mine.inventory;
  let copied = false;
  let anyRunning = false;
  for (const row of allocateFleets(state, content)) {
    if (row.running <= 0) continue;
    anyRunning = true;
    const dug = d(row.running).mul(row.digRate).mul(d(elapsedMs)).div(d(1000));
    if (!copied) {
      inventory = { ...inventory };
      copied = true;
    }
    inventory[row.oreId] = (inventory[row.oreId] ?? ZERO).add(dug);
  }
  if (!anyRunning) return state;
  return { ...state, mine: { ...state.mine, inventory } };
}

export function fleetViews(state: MiningState, content: MiningContent): FleetView[] {
  return allocateFleets(state, content).map((row) => {
    const fleet = content.drills.find((f) => f.digsOreId === row.oreId);
    return {
      oreId: row.oreId,
      displayName: fleet?.displayName ?? row.oreId,
      owned: row.owned,
      running: row.running,
      stopped: row.stopped,
      stopReason: row.stopReason,
      digPerSec: d(row.running).mul(row.digRate),
      nextPrice: fleetPrice(content, row.oreId, row.owned),
    };
  });
}

export function powerUsedPerSec(state: MiningState, content: MiningContent): Decimal {
  const lab = theLab(content);
  const drillUsed = allocateFleets(state, content).reduce(
    (sum, row) => sum.add(d(row.running).mul(row.draw)),
    ZERO,
  );
  const labUsed = lab ? d(labsRunning(state, content)).mul(lab.powerDrawPerSec) : ZERO;
  return drillUsed.add(labUsed);
}

export function powerUnusedPerSec(state: MiningState, content: MiningContent): Decimal {
  return powerMadePerSec(state, content).sub(powerUsedPerSec(state, content));
}

export function fleetPrice(content: MiningContent, oreId: string, owned: number): Decimal {
  const fleet = content.drills.find((f) => f.digsOreId === oreId);
  if (!fleet) return ZERO;
  const k = Math.max(0, owned - (oreId === content.drills[0]?.digsOreId ? content.tuning.starterDrills : 0));
  return fleet.basePrice.mul(d(fleet.priceGrowth).pow(k));
}

export function buyDrill(state: MiningState, content: MiningContent, oreId: string): MiningState {
  const fleet = content.drills.find((f) => f.digsOreId === oreId);
  if (!fleet) return state;
  const slice = powerSlice(state, content);
  const owned = slice.drillCounts[oreId] ?? 0;
  const price = fleetPrice(content, oreId, owned);
  const balance = state.mine.inventory[fleet.priceOreId] ?? ZERO;
  if (balance.lt(price)) return state;
  const inventory = { ...state.mine.inventory };
  inventory[fleet.priceOreId] = balance.sub(price);
  return {
    ...state,
    mine: {
      ...state.mine,
      power: { ...slice, drillCounts: { ...slice.drillCounts, [oreId]: owned + 1 } },
      inventory,
    },
  };
}

function theLab(content: MiningContent) {
  return content.labs[0];
}

function labCount(state: MiningState, content: MiningContent): number {
  return state.mine.power?.labCount ?? content.tuning.starterLabs;
}

function labSharePercent(state: MiningState, content: MiningContent): number {
  return state.mine.power?.labSharePercent ?? content.tuning.defaultLabSharePercent;
}

function powerSlice(state: MiningState, content: MiningContent): Required<PowerState> {
  const slice = state.mine.power;
  return {
    generatorCount: slice?.generatorCount ?? content.tuning.starterGenerators,
    drillCounts: slice?.drillCounts ?? { [content.drills[0].digsOreId]: content.tuning.starterDrills },
    tapOreId: slice?.tapOreId ?? content.tuning.tapYield.oreId,
    labCount: slice?.labCount ?? content.tuning.starterLabs,
    science: slice?.science ?? ZERO,
    labSharePercent: slice?.labSharePercent ?? content.tuning.defaultLabSharePercent,
    researchedIds: slice?.researchedIds ?? [],
    houseCount: slice?.houseCount ?? 0,
    population: slice?.population ?? content.village.starterPopulation,
    stokerCount: slice?.stokerCount ?? 0,
    minerCount: slice?.minerCount ?? 0,
    researcherCount: slice?.researcherCount ?? 0,
    arrivalAccumulatorMs: slice?.arrivalAccumulatorMs ?? 0,
  };
}

function labPower(state: MiningState, content: MiningContent): Decimal {
  return powerMadePerSec(state, content)
    .mul(d(labSharePercent(state, content)))
    .div(d(100));
}

function drillPower(state: MiningState, content: MiningContent): Decimal {
  return powerMadePerSec(state, content).sub(labPower(state, content));
}

export function settleLabs(
  state: MiningState,
  content: MiningContent,
  elapsedMs: number,
): MiningState {
  const lab = theLab(content);
  if (!lab) return state;
  if (elapsedMs <= 0) return state;
  const running = labsRunning(state, content);
  if (running <= 0) return state;
  const gain = d(running).mul(lab.sciencePerSec).mul(d(elapsedMs)).div(d(1000));
  const slice = powerSlice(state, content);
  return {
    ...state,
    mine: { ...state.mine, power: { ...slice, science: slice.science.add(gain) } },
  };
}

export const PRODUCER_OFFLINE_CAP_MS = 8 * 3600 * 1000;

export function settleProducers(
  state: MiningState,
  content: MiningContent,
  elapsedMs: number,
): MiningState {
  const windowMs = Math.min(elapsedMs, PRODUCER_OFFLINE_CAP_MS);
  let current = state;
  let remaining = windowMs;
  while (remaining > 0) {
    const stepMs = Math.min(remaining, 1000);
    current = settleVillage(
      settleLabs(
        settleDrills(settleGenerators(current, content, stepMs), content, stepMs),
        content,
        stepMs,
      ),
      content,
      stepMs,
    );
    remaining -= stepMs;
  }
  return current;
}

export function labsRunning(state: MiningState, content: MiningContent): number {
  const lab = theLab(content);
  if (!lab) return 0;
  const cap = Math.min(labCount(state, content), researcherCount(state));
  if (cap <= 0) return 0;
  const capacity = labPower(state, content).div(lab.powerDrawPerSec).floor();
  return capacity.lt(cap) ? capacity.toNumber() : cap;
}

export function labsStopped(state: MiningState, content: MiningContent): number {
  if (!theLab(content)) return 0;
  const owned = labCount(state, content);
  return Math.max(0, owned - labsRunning(state, content));
}

export function labStopReason(
  state: MiningState,
  content: MiningContent,
): "starved" | "unstaffed" | "no-allocation" | "short" | null {
  if (labsStopped(state, content) <= 0) return null;
  if (isGeneratorStarved(state, content)) return "starved";
  if (researcherCount(state) <= 0) return "unstaffed";
  return labSharePercent(state, content) > 0 ? "short" : "no-allocation";
}

export function labSciencePerSec(state: MiningState, content: MiningContent): Decimal {
  const lab = theLab(content);
  if (!lab) return ZERO;
  return d(labsRunning(state, content)).mul(lab.sciencePerSec);
}

export function labPrice(content: MiningContent, count: number): Decimal {
  const lab = theLab(content);
  if (!lab) return ZERO;
  const k = Math.max(0, count - content.tuning.starterLabs);
  return lab.basePrice.mul(d(lab.priceGrowth).pow(k));
}

export function buyLab(state: MiningState, content: MiningContent): MiningState {
  const lab = theLab(content);
  if (!lab) return state;
  const count = labCount(state, content);
  const price = labPrice(content, count);
  const balance = state.mine.inventory[lab.priceOreId] ?? ZERO;
  if (balance.lt(price)) return state;
  const inventory = { ...state.mine.inventory };
  inventory[lab.priceOreId] = balance.sub(price);
  return {
    ...state,
    mine: {
      ...state.mine,
      power: { ...powerSlice(state, content), labCount: count + 1 },
      inventory,
    },
  };
}

export function setLabSharePercent(
  state: MiningState,
  content: MiningContent,
  percent: number,
): MiningState {
  const clamped = Number.isFinite(percent)
    ? Math.min(100, Math.max(0, Math.trunc(percent)))
    : 0;
  if (clamped === labSharePercent(state, content)) return state;
  return {
    ...state,
    mine: { ...state.mine, power: { ...powerSlice(state, content), labSharePercent: clamped } },
  };
}

function researchedCoalIds(state: MiningState): string[] {
  return state.mine.power?.researchedIds ?? [];
}

function rateOverrideValue(
  target: CoalResearchRateTarget,
  state: MiningState,
  content: MiningContent,
): Decimal | null {
  const ids = researchedCoalIds(state);
  for (const item of content.coalResearch) {
    if (item.effect.kind !== "rateOverride") continue;
    if (item.effect.target !== target) continue;
    if (ids.includes(item.id)) return item.effect.value;
  }
  return null;
}

export function buyCoalResearch(
  state: MiningState,
  content: MiningContent,
  itemId: string,
): MiningState {
  const item = content.coalResearch.find((r) => r.id === itemId);
  if (!item) return state;
  const slice = powerSlice(state, content);
  if (slice.researchedIds.includes(itemId)) return state;
  if (item.prereqIds.some((prereq) => !slice.researchedIds.includes(prereq))) return state;
  if (slice.science.lt(item.scienceCost)) return state;
  return {
    ...state,
    mine: {
      ...state.mine,
      power: {
        ...slice,
        science: slice.science.sub(item.scienceCost),
        researchedIds: [...slice.researchedIds, itemId],
      },
    },
  };
}

export interface CoalResearchView {
  item: CoalResearchItemDef;
  status: "researched" | "available" | "locked";
  missingPrereqIds: string[];
}

export function coalResearchViews(
  state: MiningState,
  content: MiningContent,
): CoalResearchView[] {
  const ids = researchedCoalIds(state);
  return content.coalResearch.map((item): CoalResearchView => {
    if (ids.includes(item.id)) {
      return { item, status: "researched", missingPrereqIds: [] };
    }
    const missingPrereqIds = item.prereqIds.filter((id) => !ids.includes(id));
    return { item, status: missingPrereqIds.length > 0 ? "locked" : "available", missingPrereqIds };
  });
}

function totalPowerCapacity(state: MiningState, content: MiningContent): Decimal {
  const gen = theGenerator(content);
  if (!gen) return ZERO;
  return d(staffedGenerators(state, content)).mul(
    rateOverrideValue("generatorPower", state, content) ?? gen.powerPerSec,
  );
}

export type VillageJob = "stoker" | "miner" | "researcher";

export function assignVillager(
  state: MiningState,
  content: MiningContent,
  job: VillageJob,
  delta: 1 | -1,
): MiningState {
  const slice = powerSlice(state, content);
  const assigned = job === "stoker" ? slice.stokerCount : job === "miner" ? slice.minerCount : slice.researcherCount;
  const totalAssigned = slice.stokerCount + slice.minerCount + slice.researcherCount;
  const machines = job === "stoker" ? generatorCount(state, content) : job === "miner" ? totalDrillsOwned(state, content) : labCount(state, content);
  if (delta === 1 && (assigned >= slice.population - totalAssigned || assigned >= machines)) return state;
  if (delta === -1 && assigned <= 0) return state;
  const field = job === "stoker" ? "stokerCount" : job === "miner" ? "minerCount" : "researcherCount";
  return { ...state, mine: { ...state.mine, power: { ...slice, [field]: assigned + delta } } };
}

export function housePrice(content: MiningContent, houseCount: number): Decimal {
  return content.village.basePrice.mul(d(content.village.priceGrowth).pow(houseCount));
}

export function villageBeds(content: MiningContent, houseCount: number): number {
  return content.village.starterPopulation + houseCount * content.village.bedsPerHouse;
}

export function buyHouse(state: MiningState, content: MiningContent): MiningState {
  const slice = powerSlice(state, content);
  if (slice.houseCount >= content.village.maxHouses) return state;
  const price = housePrice(content, slice.houseCount);
  const balance = state.mine.inventory[content.village.housePriceOreId] ?? ZERO;
  if (balance.lt(price)) return state;
  return {
    ...state,
    mine: {
      ...state.mine,
      inventory: { ...state.mine.inventory, [content.village.housePriceOreId]: balance.sub(price) },
      power: { ...slice, houseCount: slice.houseCount + 1 },
    },
  };
}

export function settleVillage(state: MiningState, content: MiningContent, elapsedMs: number): MiningState {
  const slice = powerSlice(state, content);
  const beds = villageBeds(content, slice.houseCount);
  if (slice.population >= beds) {
    return slice.arrivalAccumulatorMs === 0
      ? state
      : { ...state, mine: { ...state.mine, power: { ...slice, arrivalAccumulatorMs: 0 } } };
  }
  const intervalMs = content.village.arrivalIntervalSec * 1000;
  let accumulator = slice.arrivalAccumulatorMs + elapsedMs;
  let population = slice.population;
  while (accumulator >= intervalMs && population < beds) {
    accumulator -= intervalMs;
    population++;
  }
  if (population === slice.population && accumulator === slice.arrivalAccumulatorMs) return state;
  return { ...state, mine: { ...state.mine, power: { ...slice, population, arrivalAccumulatorMs: accumulator } } };
}

export function litHouses(state: MiningState, content: MiningContent): number {
  const slice = powerSlice(state, content);
  const spare = powerUnusedPerSec(state, content).div(content.village.housePowerDraw).floor().toNumber();
  return Math.max(0, Math.min(slice.houseCount, spare));
}

export interface VillageView {
  houses: number;
  population: number;
  beds: number;
  idle: number;
  stokers: number;
  miners: number;
  researchers: number;
  litHouses: number;
  nextHousePrice: Decimal | null;
  maxHouses: number;
}

export function villageView(state: MiningState, content: MiningContent): VillageView {
  const slice = powerSlice(state, content);
  return {
    houses: slice.houseCount,
    population: slice.population,
    beds: villageBeds(content, slice.houseCount),
    idle: slice.population - slice.stokerCount - slice.minerCount - slice.researcherCount,
    stokers: slice.stokerCount,
    miners: slice.minerCount,
    researchers: slice.researcherCount,
    litHouses: litHouses(state, content),
    nextHousePrice: slice.houseCount >= content.village.maxHouses ? null : housePrice(content, slice.houseCount),
    maxHouses: content.village.maxHouses,
  };
}