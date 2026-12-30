import { type RefObject } from "react";
import { FurnaceWorkbench } from "../../components/FurnaceWorkbench";
import { Production, type ProductionRow } from "../../components/Production";
import { steamContent, veinContent } from "../../../content";
import { type SteamState } from "../../../engine/model";
import { ZERO } from "../../../lib/decimal";
import { store, type SteamTransition } from "../../../state/store";
import {
  STATION_ROW_NAMES,
  held,
  steamRecipeNoun,
  steamRecipeVerb,
  steamResourceName,
  type SteamActionView,
} from "../../../state/steam-selectors";
import { type ScreenTab, type VeinRow, rowBlocker, rowIconName } from "./shared";

export interface WorkshopPanelProps {
  tab: ScreenTab;
  state: SteamState;
  station: string;
  revision: number;
  pendingFocusRef: RefObject<string | null>;
  openStation: (id: string, focus?: string) => void;
  allTabAction: (id: string) => SteamActionView | undefined;
  onActionClick: (action: SteamActionView, owner?: string) => SteamTransition | null;
  announce: (owner: string, text: string) => void;
  pickaxesOwned: number[];
}

export function WorkshopPanel({
  tab,
  state,
  station,
  revision,
  pendingFocusRef,
  openStation,
  allTabAction,
  onActionClick,
  announce,
  pickaxesOwned,
}: WorkshopPanelProps) {
  const craftingRows = veinContent.pickaxes.map((def): VeinRow => {
    const owned = pickaxesOwned.includes(def.tier);
    const prereqDef =
      def.prerequisiteTier !== null
        ? veinContent.pickaxes.find((entry) => entry.tier === def.prerequisiteTier)
        : undefined;
    const prereqOwned = def.prerequisiteTier === null || pickaxesOwned.includes(def.prerequisiteTier);
    const missing: string[] = [];
    for (const [id, qty] of Object.entries(def.inputs)) {
      const shortfall = qty.sub(held(state, id));
      if (shortfall.gt(ZERO)) {
        missing.push(`${shortfall.toString()} ${steamResourceName(id)}`);
      }
    }
    const missingText = `Need ${missing.join(" and ")}.`;
    const prereqText = `Craft the ${prereqDef?.name ?? "previous pickaxe"} first.`;
    const reason = owned ? "" : !prereqOwned ? prereqText : missing.length > 0 ? missingText : "";
    return {
      id: `craft-pickaxe-${def.tier}`,
      noun: def.name,
      inputs: def.inputs,
      tool: prereqDef && { name: prereqDef.name, owned: prereqOwned, icon: "pick" },
      inputsText: Object.entries(def.inputs)
        .map(([id, qty]) => `${qty.toString()} ${steamResourceName(id)}`)
        .join(" + "),
      outputsText: `1 ${def.name}`,
      verb: "Craft",
      complete: owned,
      completeLabel: "Crafted",
      reason,
      onClick: () => {
        if (owned) {
          announce(`craft-pickaxe-${def.tier}`, `${def.name} is already crafted.`);
          return;
        }
        if (!prereqOwned) {
          announce(`craft-pickaxe-${def.tier}`, prereqText);
          return;
        }
        if (missing.length > 0) {
          announce(`craft-pickaxe-${def.tier}`, missingText);
          return;
        }
        store.dispatchVein({ kind: "craftPickaxe", tier: def.tier });
        announce(`craft-pickaxe-${def.tier}`, `${def.name} crafted.`);
      },
    };
  });

  const product = (id: string) => steamRecipeNoun(id).replace(/\b[a-z]/g, c => c.toUpperCase());
  const productionRows: ProductionRow[] = [];
  if (station === "workbench") {
    productionRows.push(...craftingRows.map(row => ({ ...row, noun: row.noun.replace("pickaxe","Pickaxe") })));
  }
  for (const recipe of steamContent.recipes) {
    const install = recipe.installsStationId;
    if (recipe.id === "smelt-batch" || (station === "build" ? !install || !STATION_ROW_NAMES[install] : recipe.stationId !== station)) continue;
    const action = allTabAction("recipe-" + recipe.id);
    if (!action) continue;
    const requirements = recipe.requirement.kind === "all" ? recipe.requirement.terms : [recipe.requirement];
    const installed = requirements.find(term => term.kind === "installed");
    const reason = action.state === "busy" ? "Crafting in progress" : rowBlocker(action);
    const row = {
      id: action.id, noun: product(recipe.id), icon: Object.keys(recipe.outputs)[0] ?? install ?? rowIconName(action),
      inputs: recipe.inputs, yieldCount: Object.values(recipe.outputs)[0]?.toString(),
      tool: installed && {
        name: product("craft-" + installed.stationId), icon: installed.stationId,
        owned: !!state.machines[installed.stationId]?.installed,
      },
      tools: recipe.tools?.map(toolId => ({
        name: steamResourceName(toolId), owned: held(state, toolId).gte(1), icon: toolId,
      })),
      inputsText: action.inputsText, outputsText: action.outputsText,
      verb: steamRecipeVerb(recipe.id),
      complete: action.state === "complete", completeLabel: station === "build" ? "Built" : "Crafted",
      reason,
      note: action.state === "busy" || (action.blocker?.reason === "locked" && action.blocker.jump?.controlId !== "recipe-craft-mortar") ? reason : undefined,
      onClick: () => onActionClick(action),
    };
    if (recipe.id === "craft-mortar" || recipe.id === "craft-flint" || recipe.id.startsWith("crush-")) productionRows.unshift(row);
    else productionRows.push(row);
  }
  if (station === "build" && !state.machines.workbench?.installed) productionRows.push(craftingRows[0]);

  return (
    <section className="compact-worksite" id="workshop" role="tabpanel" aria-labelledby="tab-workshop" hidden={tab !== "workshop"} data-requirements="M01 M02 M03">
      {tab === "workshop" && <Production resetKey={revision} state={state} stations={STATION_ROW_NAMES} rows={productionRows} station={station} focus={pendingFocusRef.current} open={openStation} product={product} furnaceWorkbench={<FurnaceWorkbench resetKey={revision} state={state} dispatch={store.dispatchSteam} build={() => openStation("build", "recipe-build-furnace")} />} />}
    </section>
  );
}
