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
  const { oreId, qty } = content.tuning.tapYield;
  const inventory = { ...state.mine.inventory };
  inventory[oreId] = (inventory[oreId] ?? ZERO).add(qty);
  return { ...state, mine: { ...state.mine, inventory } };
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

function theDrill(content: MiningContent) {
  return content.drills[0];
}

function drillCount(state: MiningState, content: MiningContent): number {
  return state.mine.power?.drillCount ?? content.tuning.starterDrills;
}

export function settleDrills(
  state: MiningState,
  content: MiningContent,
  elapsedMs: number,
): MiningState {
  const drill = theDrill(content);
  if (!drill) return state;
  if (elapsedMs <= 0) return state;
  const running = drillsRunning(state, content);
  if (running <= 0) return state;
  const dug = d(running)
    .mul(rateOverrideValue("drillDig", state, content) ?? drill.digPerSec)
    .mul(d(elapsedMs))
    .div(d(1000));
  const balance = state.mine.inventory[drill.digsOreId] ?? ZERO;
  return {
    ...state,
    mine: {
      ...state.mine,
      inventory: { ...state.mine.inventory, [drill.digsOreId]: balance.add(dug) },
    },
  };
}

export function drillsRunning(state: MiningState, content: MiningContent): number {
  const drill = theDrill(content);
  if (!drill) return 0;
  const cap = Math.min(drillCount(state, content), minerCount(state));
  if (cap <= 0) return 0;
  const capacity = drillPower(state, content).div(drill.powerDrawPerSec).floor();
  return capacity.lt(cap) ? capacity.toNumber() : cap;
}

export function drillsStopped(state: MiningState, content: MiningContent): number {
  if (!theDrill(content)) return 0;
  const owned = drillCount(state, content);
  return Math.max(0, owned - drillsRunning(state, content));
}

export function drillStopReason(
  state: MiningState,
  content: MiningContent,
): "starved" | "unstaffed" | "diverted" | "supply" | null {
  if (drillsStopped(state, content) <= 0) return null;
  if (isGeneratorStarved(state, content)) return "starved";
  if (minerCount(state) <= 0) return "unstaffed";
  return labSharePercent(state, content) > 0 ? "diverted" : "supply";
}

export function powerUsedPerSec(state: MiningState, content: MiningContent): Decimal {
  const drill = theDrill(content);
  const lab = theLab(content);
  const drillUsed = drill ? d(drillsRunning(state, content)).mul(drill.powerDrawPerSec) : ZERO;
  const labUsed = lab ? d(labsRunning(state, content)).mul(lab.powerDrawPerSec) : ZERO;
  return drillUsed.add(labUsed);
}

export function powerUnusedPerSec(state: MiningState, content: MiningContent): Decimal {
  return powerMadePerSec(state, content).sub(powerUsedPerSec(state, content));
}

export function drillDigPerSec(state: MiningState, content: MiningContent): Decimal {
  const drill = theDrill(content);
  if (!drill) return ZERO;
  return d(drillsRunning(state, content)).mul(
    rateOverrideValue("drillDig", state, content) ?? drill.digPerSec,
  );
}

export function drillPrice(content: MiningContent, count: number): Decimal {
  const drill = theDrill(content);
  if (!drill) return ZERO;
  const k = Math.max(0, count - content.tuning.starterDrills);
  return drill.basePrice.mul(d(drill.priceGrowth).pow(k));
}

export function buyDrill(state: MiningState, content: MiningContent): MiningState {
  const drill = theDrill(content);
  if (!drill) return state;
  const count = drillCount(state, content);
  const price = drillPrice(content, count);
  const balance = state.mine.inventory[drill.priceOreId] ?? ZERO;
  if (balance.lt(price)) return state;
  const inventory = { ...state.mine.inventory };
  inventory[drill.priceOreId] = balance.sub(price);
  return {
    ...state,
    mine: {
      ...state.mine,
      power: { ...powerSlice(state, content), drillCount: count + 1 },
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
    drillCount: slice?.drillCount ?? content.tuning.starterDrills,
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
  const machines = job === "stoker" ? generatorCount(state, content) : job === "miner" ? drillCount(state, content) : labCount(state, content);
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