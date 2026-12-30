import { type RefObject, type ReactNode } from "react";
import { MachineProgress } from "../../components/ProgressMeter";
import { ResourceIcon } from "../../components/ResourceIcon";
import { VeinDepthRow } from "../../components/VeinDepthRow";
import { VeinField } from "../../components/VeinField";
import { equippedLevel } from "../../../engine/vein";
import { type VeinCell, type VeinState } from "../../../engine/model";
import { veinContent } from "../../../content";
import { ZERO } from "../../../lib/decimal";
import { store, type SteamTransition } from "../../../state/store";
import { steamSourceLabel, type SteamActionView } from "../../../state/steam-selectors";
import { type ScreenTab, rowBlocker } from "./shared";

export interface MinePanelProps {
  tab: ScreenTab;
  veinState: VeinState;
  identifiedCount: number;
  sampling: boolean;
  setSampling: (value: boolean) => void;
  discovery: number | null;
  setDiscovery: (value: number | null) => void;
  announce: (owner: string, text: string) => void;
  result: (owner: string, existing?: string) => ReactNode;
  message: { owner: string; text: string; sequence: number };
  listRef: RefObject<HTMLDivElement>;
  allTabAction: (id: string) => SteamActionView | undefined;
  onActionClick: (action: SteamActionView, owner?: string) => SteamTransition | null;
}

export function MinePanel({
  tab,
  veinState,
  identifiedCount,
  sampling,
  setSampling,
  discovery,
  setDiscovery,
  announce,
  result,
  message,
  listRef,
  allTabAction,
  onActionClick,
}: MinePanelProps) {
  const stoneAction = allTabAction("gather-mine-stone");
  const stoneReason = stoneAction === undefined ? "" : rowBlocker(stoneAction);
  const onMineStonePress = (): void => {
    if (stoneAction === undefined) return;
    const transition = onActionClick(stoneAction, "mine-stone");
    const gain = transition?.gain["cobblestone"] ?? ZERO;
    if (!gain.gt(ZERO)) return;
    announce("mine-stone", `Dug ${gain.toString()} cobblestone.`);
  };

  const equippedTier = equippedLevel(veinState);
  const equippedPick = veinContent.pickaxes.find((entry) => entry.tier === equippedTier);
  const targetCell = veinState.cells[veinState.characterCell];
  const fieldExhausted = identifiedCount >= veinContent.tuning.gridCells;
  const threshold = veinContent.tuning.identificationThreshold;
  const breaking = !targetCell.identified && (sampling || targetCell.discoveredProgress > 0);
  const justIdentified = discovery === veinState.characterCell && targetCell.identified;
  const discoveryText = (mixId: string) =>
    `Discovered ${veinContent.mixes.find((entry) => entry.id === mixId)?.displayName ?? mixId} vein.`;
  const samples = breaking ? targetCell.discoveredProgress : justIdentified ? threshold : 0;
  const prospectReason = equippedTier <= 0 ? "Craft a pickaxe first in Production."
    : fieldExhausted ? "Every cell is already prospected." : "";

  const prospect = () => {
    if (prospectReason) {
      announce("prospect", prospectReason);
      return;
    }
    if (!breaking) {
      store.dispatchVein({ kind: "discover" });
      setSampling(true);
      announce("prospect", "Break samples to identify the vein.");
      return;
    }
    const { state: next } = store.dispatchVein({ kind: "mineBlock" });
    const cell = next.cells[next.characterCell];
    if (cell.identified) {
      setDiscovery(next.characterCell);
      setSampling(false);
      announce("prospect", discoveryText(cell.mixId));
    } else {
      announce("prospect", `Sample collected. ${threshold - cell.discoveredProgress} to go.`);
    }
  };

  const discoveredVeinCells: { index: number; cell: VeinCell }[] = [];
  for (let index = 0; index < veinState.cells.length; index += 1) {
    const cell = veinState.cells[index];
    if (!cell.identified) continue;
    if (index === discovery) discoveredVeinCells.unshift({ index, cell });
    else discoveredVeinCells.push({ index, cell });
  }

  const veinActionResult = (index: number): ReactNode =>
    message.owner === `mine-vein-${index}` && message.text !== ""
      ? <span className="depth-note--warn">{message.text}</span>
      : null;

  const onVeinRowAction = (index: number, mixName: string, blockedNote: string | null): void => {
    if (blockedNote !== null) return;
    const transition = store.dispatchVein({ kind: "mineVein", cellIndex: index });
    if (transition.blockReason === "tool-gap") {
      announce(`mine-vein-${index}`, "Too hard for your pickaxe.");
      return;
    }
    if (!transition.state.cells[index].identified) {
      announce("veins", `${mixName} vein depleted.`);
      return;
    }
    announce(`mine-vein-${index}`, "");
  };

  return (
    <section className="compact-worksite" id="mine" role="tabpanel" aria-labelledby="tab-mine" hidden={tab !== "mine"} data-requirements="M01 M03 M08">
      <div className="heading">
        <h2 className="screen-title">Mine</h2>
        <small id="tool-state">{equippedPick !== undefined ? equippedPick.name : "Bare hands"}</small>
      </div>
      {tab === "mine" ? <div className="scene-surface"><VeinField cells={veinState.cells} characterCell={veinState.characterCell} /></div> : null}
      <div className="panel">
        <div className="mine-tools">
          <section id="mine-controls" className="compact-group">
            <h3>Prospecting</h3>
            <div className="compact-row">
              <div>
                {equippedTier > 0 && (
                  <div className="progress">
                    <div className="compact-measure" id="identifying-progress">{samples} / {threshold} samples</div>
                    <MachineProgress aria-label="Samples" value={samples} max={threshold} />
                  </div>
                )}
                <small id="discover-vein-reason" className="compact-reason">{prospectReason}</small>
                {result("prospect", prospectReason)}
                {!prospectReason && message.owner !== "prospect" && (
                  <small>{breaking ? "Break samples to identify the vein."
                    : justIdentified ? discoveryText(targetCell.mixId) : "Search the rock field."}</small>
                )}
              </div>
              <button className="button primary" id="discover-vein" aria-disabled={!!prospectReason}
                aria-describedby={prospectReason ? "discover-vein-reason" : "identifying-progress"} onClick={prospect}>
                {breaking ? "Break sample" : "Search for a vein"}
              </button>
            </div>
          </section>
          <section id="mine-actions" className="compact-group">
            <h3>Loose stone</h3>
            <div className="compact-row">
              <div>
                <div className="pixel-row-name"><ResourceIcon id="cobblestone" /><b>Cobblestone</b></div>
                {result("mine-stone", stoneReason)}
                <small id="mine-stone-reason" className="compact-reason">
                  {stoneReason !== "" ? stoneReason : message.owner !== "mine-stone" ? "+1 Cobblestone per dig" : ""}
                </small>
              </div>
              <button className="button" id="mine-stone" aria-label={steamSourceLabel("mine-stone")}
                aria-disabled={stoneReason !== ""}
                aria-describedby={stoneReason !== "" ? "mine-stone-reason" : undefined}
                onClick={onMineStonePress}>{steamSourceLabel("mine-stone")}</button>
            </div>
          </section>
        </div>
        <div className="vein-heading">
          <p id="vein-counter">Prospected veins: {identifiedCount} of {veinContent.tuning.gridCells}</p>
          <small id="equipped-pickaxe-level">Equipped pickaxe · Level {equippedTier}</small>
        </div>
        {result("veins")}
        <div id="vein-list" ref={listRef} tabIndex={identifiedCount > 3 ? 0 : undefined}>
          {tab === "mine" ? discoveredVeinCells.map(({ index, cell }) => {
            const mix = veinContent.mixes.find((entry) => entry.id === cell.mixId);
            const mixName = mix?.displayName ?? cell.mixId;
            return (
              <VeinDepthRow
                key={`mine-vein-${index}`}
                cellIndex={index}
                cell={cell}
                mixName={mixName}
                equippedTier={equippedTier}
                content={veinContent}
                actionResult={veinActionResult(index)}
                onAction={(blockedNote) => onVeinRowAction(index, mixName, blockedNote)}
              />
            );
          }) : null}
        </div>
      </div>
    </section>
  );
}
