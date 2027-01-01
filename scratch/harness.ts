import { d, ZERO, type Decimal } from "../src/lib/decimal";
import { steamContent } from "../src/content/steam";
import { QUESTS } from "../src/content/quest-book";
import { advanceSteam, applySteamCommand, createInitialSteamState } from "../src/engine/steam";
import { toSteamEnvelope } from "../src/engine/save/schema";
import { resumeSteamSave } from "../src/engine/save/migrate";
import type { SteamState } from "../src/engine/model";

const S = steamContent;

type Action =
  | { kind: "gather"; sourceId: string }
  | { kind: "startRecipe"; recipeId: string }
  | { kind: "startSmeltBatch"; ores: Record<string, number> }
  | { kind: "runMachine"; machineId: string; mode: "once" | "repeat" }
  | { kind: "toggleMachine"; machineId: string }
  | { kind: "setAllFurnaceFuel"; resourceId: string }
  | { kind: "loadFurnaceOre"; index: number; oreId: string; amount: Decimal }
  | { kind: "startFurnace"; index: number }
  | { kind: "adjust"; gain: Record<string, Decimal>; spend: Record<string, Decimal> };

interface Step {
  nowMs: number;
  action: Action;
}

function gathers(sourceId: string, fromMs: number, count: number, spacingMs = 1000): Step[] {
  return Array.from({ length: count }, (_, i) => ({
    nowMs: fromMs + i * spacingMs,
    action: { kind: "gather" as const, sourceId },
  }));
}

function recipeBatches(recipeId: string, fromMs: number, count: number, spacingMs: number): Step[] {
  return Array.from({ length: count }, (_, i) => ({
    nowMs: fromMs + i * spacingMs,
    action: { kind: "startRecipe" as const, recipeId },
  }));
}

function smeltBatches(ores: readonly Record<string, number>[], fromMs: number, spacingMs: number): Step[] {
  return ores.map((batch, i) => ({
    nowMs: fromMs + i * spacingMs,
    action: { kind: "startSmeltBatch" as const, ores: { ...batch } },
  }));
}

function at(nowMs: number, ...actions: Action[]): Step[] {
  return actions.map(action => ({ nowMs, action }));
}

const schedule: readonly Step[] = [
  ...gathers("forest-wood", 0, 96, 0),
  ...gathers("forest-sand", 0, 192, 0),
  ...gathers("forest-clay", 0, 128, 0),
  ...gathers("forest-gravel", 0, 18, 0),
  ...gathers("mine-stone", 0, 128, 0),
  ...gathers("field-scavenge", 0, 3, 0),
  ...gathers("mine-coal", 0, 40, 0),
  ...at(128000, { kind: "startRecipe", recipeId: "build-workbench" }),
  ...recipeBatches("craft-flint", 135000, 3, 1000),
  ...at(138000, { kind: "adjust", gain: { stone: d(16) }, spend: {} }),
  ...at(140000, { kind: "startRecipe", recipeId: "build-furnace" }),
  ...at(141000, { kind: "setAllFurnaceFuel", resourceId: "coal" }),
  ...at(251000, { kind: "startRecipe", recipeId: "craft-flint" }),
  ...at(252000, { kind: "startRecipe", recipeId: "craft-mortar" }),
  ...gathers("mine-copper", 252000, 31, 0),
  ...gathers("mine-tin", 252000, 8, 0),
  ...gathers("mine-redstone", 252000, 32, 0),
  ...gathers("mine-cinnabar", 252000, 16, 0),
  ...gathers("mine-ruby", 252000, 8, 0),
  ...at(253000, { kind: "startRecipe", recipeId: "craft-clay-bucket" }),
  ...at(254000, { kind: "startRecipe", recipeId: "fire-clay-bucket" }),
  ...at(258000, { kind: "startRecipe", recipeId: "build-lathe" }),
  ...recipeBatches("lathe-pulp", 259000, 16, 2000),
  ...recipeBatches("craft-paper", 292000, 8, 1000),
  ...at(301000, { kind: "startRecipe", recipeId: "craft-oven-gloves" }),
  ...at(302000, { kind: "startRecipe", recipeId: "craft-blank-pattern" }),
  ...smeltBatches([{ copper: 8 }, { copper: 8 }, { copper: 8 }], 303000, 8000),
  ...smeltBatches([{ tin: 8 }], 327000, 8000),
  ...gathers("mine-iron", 328000, 36, 0),
  ...recipeBatches("alloy-bronze", 336000, 4, 5000),
  ...smeltBatches([{ iron: 8 }, { iron: 8 }, { iron: 8 }, { iron: 8 }, { iron: 4 }], 357000, 8000),
  ...at(401000, { kind: "startRecipe", recipeId: "craft-hammer" }),
  ...at(402000, { kind: "startRecipe", recipeId: "craft-wrench" }),
  ...at(403000, { kind: "startRecipe", recipeId: "craft-file" }),
  ...at(404000, { kind: "startRecipe", recipeId: "craft-screwdriver" }),
  ...at(405000, { kind: "startRecipe", recipeId: "craft-saw" }),
  ...at(406000, { kind: "startRecipe", recipeId: "craft-crowbar" }),
  ...at(407000, { kind: "startRecipe", recipeId: "craft-knife" }),
  ...at(408000, { kind: "startRecipe", recipeId: "craft-wooden-brick-form" }),
  ...recipeBatches("craft-unfired-coke-oven-brick", 409000, 37, 1000),
  ...at(446000,
    { kind: "loadFurnaceOre", index: 0, oreId: "unfired-coke-oven-brick", amount: d(110) },
    { kind: "startFurnace", index: 0 }),
  ...at(557000,
    { kind: "startRecipe", recipeId: "craft-flint" },
    { kind: "startRecipe", recipeId: "craft-flint" },
    { kind: "startRecipe", recipeId: "craft-chest" },
    { kind: "startRecipe", recipeId: "craft-chest" },
    { kind: "startRecipe", recipeId: "craft-iron-plate" },
    { kind: "startRecipe", recipeId: "craft-iron-plate" },
    { kind: "startRecipe", recipeId: "craft-iron-plate" },
    { kind: "startRecipe", recipeId: "craft-iron-plate" },
    { kind: "startRecipe", recipeId: "craft-iron-plate" }),
  ...at(558000, { kind: "startRecipe", recipeId: "alloy-iron-gear" }),
  ...at(564000, { kind: "startRecipe", recipeId: "craft-hopper" }),
  ...Array.from({ length: 6 }, (_, _i) => ({
    nowMs: 565000,
    action: { kind: "startRecipe" as const, recipeId: "craft-bronze-plate" },
  })),
  ...at(566000, { kind: "startRecipe", recipeId: "craft-bronze-fluid-pipe" }),
  ...at(567000, { kind: "startRecipe", recipeId: "craft-coke-oven-controller" }),
  ...Array.from({ length: 24 }, (_, _i) => ({
    nowMs: 568000,
    action: { kind: "startRecipe" as const, recipeId: "craft-coke-oven-casing" },
  })),
  ...at(569000, { kind: "startRecipe", recipeId: "fire-brick" }),
  ...at(573000, { kind: "startRecipe", recipeId: "fire-brick" }),
  ...at(577000, { kind: "startRecipe", recipeId: "craft-coke-oven-hatch" }),
  ...gathers("spring-water", 600000, 35, 100),
  ...at(606000, { kind: "startRecipe", recipeId: "build-coke-oven" }),
  ...at(607000, { kind: "startRecipe", recipeId: "make-charcoal" }),
  ...at(608000,
    { kind: "startRecipe", recipeId: "build-primitive-blast-furnace" },
    ...Array.from({ length: 16 }, () => ({ kind: "startRecipe" as const, recipeId: "grind-redstone" }))),
  ...Array.from({ length: 35 }, (_, k): Step[] => {
    const t = 610000 + k * 3000;
    const batch: Step[] = [{ nowMs: t, action: { kind: "startRecipe", recipeId: "make-charcoal" } }];
    if (t === 622000) batch.push(...at(623000, { kind: "startRecipe", recipeId: "build-boiler" }), ...at(624000, { kind: "startRecipe", recipeId: "build-processor" }));
    if (t === 631000) batch.push(...at(632000, { kind: "toggleMachine", machineId: "steam-boiler" }, { kind: "runMachine", machineId: "steam-processor", mode: "once" }));
    if (t === 637000) batch.push(...at(637000, { kind: "runMachine", machineId: "steam-processor", mode: "repeat" }));
    return batch;
  }).flat(),
];

function withTutorialDone(state: SteamState): SteamState {
  const facts = { ...state.facts };
  for (const quest of QUESTS) {
    if (quest.chapter === "Tutorial") facts[quest.id] = true;
  }
  return { ...state, facts };
}

function apply(state: SteamState, step: Step): SteamState {
  const transition = applySteamCommand(state, { ...step.action, nowMs: step.nowMs } as never, S);
  if (transition.blockReason !== null) {
    throw new Error(`step at ${step.nowMs} (${JSON.stringify(step.action)}) blocked: ${transition.blockReason}`);
  }
  return transition.state;
}

function run(upToMs?: number): SteamState {
  let state = withTutorialDone({ ...createInitialSteamState(0, S), pickaxeTier: 1 });
  let last = -1;
  for (const step of schedule) {
    if (step.nowMs < last) throw new Error(`schedule not monotonic at ${step.nowMs} (after ${last})`);
    last = step.nowMs;
    if (upToMs !== undefined && step.nowMs > upToMs) break;
    state = apply(state, step);
  }
  if (upToMs !== undefined) state = advanceSteam(state, upToMs, S).state;
  return state;
}

function stock(state: SteamState, id: string): string {
  return (state.inventory[id] ?? ZERO).toString();
}

const WATCH = [
  "wood", "sand", "clay", "gravel", "cobblestone", "stone", "coal", "charcoal", "creosote",
  "copper", "tin", "iron", "copperIngot", "tinIngot", "ironIngot", "bronze-ingot",
  "flint", "paper", "wood-pulp", "clay-bucket", "redstone-ore", "redstone-dust",
  "cinnabar", "ruby", "brick", "unfired-coke-oven-brick", "coke-oven-brick",
  "knife", "blank-pattern", "wooden-brick-form", "chest", "hopper",
  "iron-plate", "iron-gear", "bronze-plate", "bronze-fluid-pipe",
  "coke-oven-controller", "coke-oven-casing", "coke-oven-hatch", "water",
];

function dump(label: string, state: SteamState): void {
  const parts = WATCH.map(id => `${id}=${stock(state, id)}`).filter(p => !p.endsWith("=0"));
  console.log(`\n== ${label} (cursor ${state.cursorMs}) ==`);
  console.log(parts.join(" "));
  const facts = Object.entries(state.facts).filter(([, v]) => v).map(([k]) => k).sort();
  console.log(`facts(${facts.length}): ${facts.join(" ")}`);
  console.log(`manualBatch=${JSON.stringify(state.manualBatch)} furnaces=${JSON.stringify(state.furnaces)}`);
  console.log(`furnaceWork0=${JSON.stringify(state.furnaceWork[0] ?? null, (k, v) => typeof v?.toString === "function" ? v.toString() : v)}`);
}

console.log("== full run ==");
const full = run();
console.log(`complete, cursor ${full.cursorMs}`);

const milestones = [140000, 141000, 252000, 256000, 302000, 327000, 335000, 397000, 401000, 406000, 445000, 446000, 556000, 557000, 563000, 604000, 606000, 607000, 608000, 623000, 625000, 628400, 632000, 637000];
for (const ms of milestones) {
  dump(`at ${ms}`, run(ms));
}

console.log("\n== replays from 637 ==");
const base637 = run(637000);
for (const target of [666000, 667000, 668000]) {
  const r = advanceSteam(base637, target, S);
  console.log(`637->${target}: ticks=${r.summary.simulatedTicks} copperIngot=${stock(r.state, "copperIngot")} copper=${stock(r.state, "copper")} water=${stock(r.state, "water")} charcoal=${stock(r.state, "charcoal")} paid=${r.state.machines["steam-boiler"]?.paidBurnTicks} proof=${r.state.proof.batches}/${r.state.proof.ticks} proven=${r.state.facts["q-steam-proven"]} won=${r.summary.wonDuringReplay} smeltCopper=${r.summary.completedRecipeCounts["steam-smelt-copper"]}`);
}
const cap = advanceSteam(base637, 637000 + 9 * 3600 * 1000, S);
console.log(`637->cap: ticks=${cap.summary.simulatedTicks} copperIngot=${stock(cap.state, "copperIngot")} water=${stock(cap.state, "water")} charcoal=${stock(cap.state, "charcoal")} proven=${cap.state.facts["q-steam-proven"]}`);

console.log("\n== missingInput (652 + zero copper) ==");
let mi = run(652000);
mi = { ...mi, inventory: { ...mi.inventory, copper: ZERO } };
console.log(`at652: water=${stock(mi, "water")} charcoal=${stock(mi, "charcoal")}`);
let mi2 = advanceSteam(mi, 653000, S).state;
console.log(`at653: water=${stock(mi2, "water")} charcoal=${stock(mi2, "charcoal")}`);
mi2 = applySteamCommand(mi2, { kind: "gather", sourceId: "mine-copper", nowMs: 653000 } as never, S).state;
mi2 = advanceSteam(mi2, 654000, S).state;
console.log(`at654: water=${stock(mi2, "water")} charcoal=${stock(mi2, "charcoal")} proofTicks=${mi2.proof.ticks} batchRem=${mi2.machines["steam-processor"]?.batchTicksRemaining}`);

console.log("\n== fuel change test (637 -> setFuel coal -> 643) ==");
let fc = run(637000);
fc = applySteamCommand(fc, { kind: "setFuel", machineId: "steam-boiler", resourceId: "coal", nowMs: 637000 } as never, S).state;
fc = { ...fc, inventory: { ...fc.inventory, coal: d(2) } };
fc = advanceSteam(fc, 643000, S).state;
console.log(`at643: paid=${fc.machines["steam-boiler"]?.paidBurnTicks} coal=${stock(fc, "coal")} charcoal=${stock(fc, "charcoal")}`);

console.log("\n== same-timestamp 632 test ==");
let st = run(628400);
st = applySteamCommand(st, { kind: "toggleMachine", machineId: "steam-boiler", nowMs: 632000 } as never, S).state;
st = applySteamCommand(st, { kind: "runMachine", machineId: "steam-processor", mode: "once", nowMs: 632000 } as never, S).state;
console.log(`cursor=${st.cursorMs} paid=${st.machines["steam-boiler"]?.paidBurnTicks} batch=${st.machines["steam-processor"]?.batchRecipeId} copper=${stock(st, "copper")} water=${stock(st, "water")} charcoal=${stock(st, "charcoal")}`);
const st2 = advanceSteam(st, 633000, S).state;
console.log(`at633: batchRem=${st2.machines["steam-processor"]?.batchTicksRemaining} paid=${st2.machines["steam-boiler"]?.paidBurnTicks}`);

console.log("\n== v23 retime (base 606000) ==");
const v23base = run(606000);
const env = toSteamEnvelope(v23base, 606000);
const legacy = { ...env, version: 23, state: { ...env.state, furnaces: undefined,
  inventory: { ...env.state.inventory, wood: "2", flint: "3", cobblestone: "6", charcoal: "0" },
  manualBatch: { recipeId: "make-charcoal", ticksRemaining: 3 } } };
const migrated = resumeSteamSave(legacy, 606000, S);
if (!migrated.ok) throw new Error(`v23: ${migrated.reason}`);
console.log(`migrated: furnaces=${JSON.stringify(migrated.state.furnaces)} manual=${JSON.stringify(migrated.state.manualBatch)} charcoal=${stock(migrated.state, "charcoal")} creosote=${stock(migrated.state, "creosote")}`);
const startCmd = (s: SteamState, recipeId: string) => applySteamCommand(s, { kind: "startRecipe", recipeId, nowMs: 606000 } as never, S);
const built = startCmd(migrated.state, "build-furnace");
console.log(`build-furnace: block=${built.blockReason} flint=${stock(built.state, "flint")} cobble=${stock(built.state, "cobblestone")} furnaces=${JSON.stringify(built.state.furnaces)}`);
const started = startCmd(built.state, "make-charcoal");
console.log(`make-charcoal: block=${started.blockReason} wood=${stock(started.state, "wood")} batch=${JSON.stringify(started.state.manualBatch)}`);
const busy = startCmd(started.state, "make-charcoal");
console.log(`second: block=${busy.blockReason} wood=${stock(busy.state, "wood")}`);
const loaded = resumeSteamSave(toSteamEnvelope(busy.state, 606000), 609000, S);
if (!loaded.ok) throw new Error(`v23 replay: ${loaded.reason}`);
console.log(`at609: furnaces=${JSON.stringify(loaded.state.furnaces)} manual=${JSON.stringify(loaded.state.manualBatch)} charcoal=${stock(loaded.state, "charcoal")} creosote=${stock(loaded.state, "creosote")}`);
const again = resumeSteamSave(toSteamEnvelope(loaded.state, 609000), 611000, S);
if (!again.ok) throw new Error(`v23 again: ${again.reason}`);
console.log(`at611: charcoal=${stock(again.state, "charcoal")}`);

console.log("\n== v29 rng (base 606000) ==");
const walked = run(606000);
const v29env = JSON.parse(JSON.stringify(toSteamEnvelope(walked, 606000))) as Record<string, unknown>;
delete (v29env.state as Record<string, unknown>).rng;
v29env.version = 29;
const v29 = resumeSteamSave(v29env, 606000, S);
if (!v29.ok) throw new Error(`v29: ${v29.reason}`);
console.log(`rng=${JSON.stringify(v29.state.rng)} furnace=${v29.state.machines["furnace"]?.installed} cokeOven=${v29.state.facts["q-t0-coke-oven"]}`);

console.log("\n== quest count ==");
console.log(`QUESTS.length=${QUESTS.length}`);

console.log("\n== manual.test compressed block ==");
{
  let s = withTutorialDone({ ...createInitialSteamState(0, S), pickaxeTier: 1 });
  let t = 0;
  const gather = (sourceId: string, count: number) => {
    for (let i = 0; i < count; i++) {
      const r = applySteamCommand(s, { kind: "gather", sourceId, nowMs: t }, S);
      if (r.blockReason !== null) throw new Error(`block gather ${sourceId}: ${r.blockReason}`);
      s = r.state;
      t += 1000;
    }
  };
  const craft = (recipeId: string) => {
    const r = applySteamCommand(s, { kind: "startRecipe", recipeId, nowMs: t }, S);
    if (r.blockReason !== null) throw new Error(`block craft ${recipeId}: ${r.blockReason}`);
    s = r.state;
    t += 1;
  };
  const cmd = (action: Record<string, unknown>) => {
    const r = applySteamCommand(s, { ...action, nowMs: t } as never, S);
    if (r.blockReason !== null) throw new Error(`block ${JSON.stringify(action)}: ${r.blockReason}`);
    s = r.state;
    t += 1;
    return r;
  };
  gather("forest-sand", 185);
  console.log(`sand fact=${s.facts["q-t0-sand"]} sand=${stock(s, "sand")}`);
  gather("forest-clay", 115);
  console.log(`clay fact=${s.facts["q-t0-clay"]} sky=${s.facts["q-t0-copper-sky"]} fuel=${s.facts["q-t0-coke-fuel"]}`);
  gather("forest-gravel", 3);
  console.log(`after gravel×3: sky=${s.facts["q-t0-copper-sky"]} fuel=${s.facts["q-t0-coke-fuel"]}`);
  gather("forest-wood", 14);
  gather("mine-coal", 20);
  gather("mine-stone", 128);
  gather("forest-gravel", 25);
  console.log(`gathered: wood=${stock(s, "wood")} coal=${stock(s, "coal")} cobble=${stock(s, "cobblestone")} gravel=${stock(s, "gravel")} basic=${s.facts["q-t0-basic-processing"]} upgrade=${s.facts["q-t0-upgrade"]}`);
  const bench = cmd({ kind: "startRecipe", recipeId: "build-workbench" });
  console.log(`bench block=${bench.blockReason} facts=${JSON.stringify(bench.facts)} wood=${stock(s, "wood")}`);
  for (let i = 0; i < 3; i++) { craft("craft-flint"); }
  console.log(`flint=${stock(s, "flint")} gravel=${stock(s, "gravel")}`);
  const furnace = cmd({ kind: "startRecipe", recipeId: "build-furnace" });
  console.log(`furnace block=${furnace.blockReason} flint=${stock(s, "flint")} cobble=${stock(s, "cobblestone")} facts=${JSON.stringify(furnace.facts)}`);
  craft("craft-flint");
  craft("craft-flint");
  craft("craft-flint");
  console.log(`extra flint×3: flint=${stock(s, "flint")} gravel=${stock(s, "gravel")}`);
  cmd({ kind: "setAllFurnaceFuel", resourceId: "coal" });
  cmd({ kind: "loadFurnaceOre", index: 0, oreId: "cobblestone", amount: d(20) });
  console.log(`loaded cobble: held=${stock(s, "cobblestone")} load=${JSON.stringify(s.furnaceWork[0]?.ores)}`);
  const lit = cmd({ kind: "startFurnace", index: 0 });
  console.log(`lit block=${lit.blockReason} coal=${stock(s, "coal")}`);
  s = advanceSteam(s, t + 20000, S).state;
  t += 20001;
  console.log(`smelted: stone=${stock(s, "stone")} cobble=${stock(s, "cobblestone")} coal=${stock(s, "coal")}`);
  craft("craft-mortar");
  console.log(`mortar: stone=${stock(s, "stone")} flint=${stock(s, "flint")} fact=${s.facts["q-t0-mortar"]}`);
  cmd({ kind: "startRecipe", recipeId: "craft-clay-bucket" });
  console.log(`bucket shaped: clay=${stock(s, "clay")} bucket=${stock(s, "clay-bucket")}`);
  cmd({ kind: "startRecipe", recipeId: "fire-clay-bucket" });
  s = advanceSteam(s, t + 2000, S).state;
  t += 2001;
  console.log(`bucket fired: bucket=${stock(s, "clay-bucket")} clay=${stock(s, "clay")} coal=${stock(s, "coal")} barrel=${s.facts["q-t0-barrel"]}`);
  cmd({ kind: "startRecipe", recipeId: "build-lathe" });
  console.log(`lathe: wood=${stock(s, "wood")} stone=${stock(s, "stone")}`);
  for (let i = 0; i < 4; i++) {
    const r = applySteamCommand(s, { kind: "startSmeltBatch", ores: { wood: 0 }, nowMs: t }, S);
    void r;
    break;
  }
  for (let i = 0; i < 4; i++) {
    const r = applySteamCommand(s, { kind: "startRecipe", recipeId: "lathe-pulp", nowMs: t }, S);
    if (r.blockReason !== null) throw new Error(`block lathe-pulp ${i}: ${r.blockReason}`);
    s = r.state;
    t += 2000;
  }
  console.log(`pulp: wood=${stock(s, "wood")} pulp=${stock(s, "wood-pulp")}`);
  for (let i = 0; i < 4; i++) { craft("craft-paper"); }
  console.log(`paper=${stock(s, "paper")} pulp=${stock(s, "wood-pulp")}`);
  gather("mine-copper", 32);
  for (let i = 0; i < 4; i++) {
    const r = applySteamCommand(s, { kind: "startSmeltBatch", ores: { copper: 8 }, nowMs: t }, S);
    if (r.blockReason !== null) throw new Error(`block copper smelt ${i}: ${r.blockReason}`);
    s = r.state;
    t += 8000;
  }
  console.log(`copper smelted: copper=${stock(s, "copper")} copperIngot=${stock(s, "copperIngot")} coal=${stock(s, "coal")} quest-copper=${s.facts["q-t0-copper"]}`);
  gather("mine-iron", 8);
  {
    const r = applySteamCommand(s, { kind: "startSmeltBatch", ores: { iron: 8 }, nowMs: t }, S);
    if (r.blockReason !== null) throw new Error(`block iron smelt: ${r.blockReason}`);
    s = r.state;
    t += 8000;
  }
  s = advanceSteam(s, t, S).state;
  console.log(`iron smelted: iron=${stock(s, "iron")} ironIngot=${stock(s, "ironIngot")} coal=${stock(s, "coal")} furnaceWork=${JSON.stringify(s.furnaceWork[0])}`);
  craft("craft-knife");
  console.log(`knife=${stock(s, "knife")} wood=${stock(s, "wood")} ironIngot=${stock(s, "ironIngot")}`);
  craft("craft-blank-pattern");
  craft("craft-wooden-brick-form");
  console.log(`pattern=${stock(s, "blank-pattern")} form=${stock(s, "wooden-brick-form")} paper=${stock(s, "paper")}`);
  for (let i = 0; i < 37; i++) { craft("craft-unfired-coke-oven-brick"); }
  console.log(`shaped: unfired=${stock(s, "unfired-coke-oven-brick")} clay=${stock(s, "clay")} sand=${stock(s, "sand")} counter0=${s.counters["q-t0-coke-oven#0"]} quest=${s.facts["q-t0-coke-oven"]}`);
  cmd({ kind: "loadFurnaceOre", index: 0, oreId: "unfired-coke-oven-brick", amount: d(110) });
  const fire = cmd({ kind: "startFurnace", index: 0 });
  console.log(`fire: coal=${stock(s, "coal")} reserved=${s.furnaceWork[0]?.fire?.reserved.toString()} unfired=${stock(s, "unfired-coke-oven-brick")}`);
  void fire;
  s = advanceSteam(s, t + 110000, S).state;
  t += 110001;
  console.log(`fired: brick=${stock(s, "brick")} coal=${stock(s, "coal")} fire=${JSON.stringify(s.furnaceWork[0]?.fire ?? null)}`);
  cmd({ kind: "adjust", gain: { "coke-oven-controller": d(1), "coke-oven-casing": d(24), "coke-oven-hatch": d(1) }, spend: {} });
  const oven = cmd({ kind: "startRecipe", recipeId: "build-coke-oven" });
  console.log(`oven block=${oven.blockReason} facts=${JSON.stringify(oven.facts.filter((f: string) => !f.startsWith("q-tut-")))} controller=${stock(s, "coke-oven-controller")} casing=${stock(s, "coke-oven-casing")} hatch=${stock(s, "coke-oven-hatch")} installed=${s.machines["coke-oven"]?.installed}`);
  const woodBefore = stock(s, "wood");
  craft("make-charcoal");
  s = advanceSteam(s, t + 3000, S).state;
  t += 3001;
  console.log(`charcoal: amount=${stock(s, "charcoal")} wood=${stock(s, "wood")} (was ${woodBefore}) creosote=${stock(s, "creosote")} fuel-quest=${s.facts["q-t0-coke-fuel"]}`);
  const coal1 = applySteamCommand(s, { kind: "gather", sourceId: "mine-coal", nowMs: t }, S);
  const copper1 = applySteamCommand(coal1.state, { kind: "gather", sourceId: "mine-copper", nowMs: t }, S);
  const tin1 = applySteamCommand(copper1.state, { kind: "gather", sourceId: "mine-tin", nowMs: t }, S);
  console.log(`gates: coal=${stock(coal1.state, "coal")} copper=${stock(copper1.state, "copper")} tin=${stock(tin1.state, "tin")} blocks=${JSON.stringify([coal1.blockReason, copper1.blockReason, tin1.blockReason])}`);
  console.log(`final facts: clay=${s.facts["q-t0-clay"]} upgrade=${s.facts["q-t0-upgrade"]} basic=${s.facts["q-t0-basic-processing"]} sky=${s.facts["q-t0-copper-sky"]} oven=${s.facts["q-t0-coke-oven"]} fuel=${s.facts["q-t0-coke-fuel"]}`);
}

console.log("\n== budget mixed legacy (637 base) ==");
{
  const base = run(637000);
  console.log(`copper=${stock(base, "copper")} copperIngot=${stock(base, "copperIngot")} charcoal=${stock(base, "charcoal")} boiler=${base.machines["steam-boiler"]?.installed} runMode=${base.machines["steam-processor"]?.runMode}`);
  const end = advanceSteam(base, 637000 + 28800 * 1000, S);
  console.log(`END: copperIngot=${stock(end.state, "copperIngot")} water=${stock(end.state, "water")} charcoal=${stock(end.state, "charcoal")} proven=${end.state.facts["q-steam-proven"]}`);
}