import { type RefObject, type ReactNode } from "react";
import { ForestScene, type ForestSceneHandle } from "../../components/ForestScene";
import { type RiverbankAction } from "../../components/forestRiverbankArt";
import { OreSprite } from "../../components/OreSprite";
import { PixelIcon } from "../../components/PixelIcon";
import { spriteCell } from "../../components/veinAtlas";
import { ZERO } from "../../../lib/decimal";
import { focusById } from "../../../lib/focus";
import { store, type SteamTransition } from "../../../state/store";
import { steamSourceLabel, type SteamActionView } from "../../../state/steam-selectors";
import { CompactAction } from "./CompactAction";
import {
  LOCATIONS,
  type LocationId,
  type ScreenTab,
  type TopTab,
  type VeinRow,
  rowMeasure,
} from "./shared";

function veinRowIconName(id: string): string {
  if (id === "vein-gather-wood") return "wood";
  if (id.startsWith("forest-")) return id.slice("forest-".length);
  if (id.startsWith("craft-pickaxe-")) return "pick";
  if (id.startsWith("smelt-")) return "ingot";
  return "ore";
}

export interface ForestPanelProps {
  topTab: TopTab;
  tab: ScreenTab;
  location: LocationId;
  setLocation: (id: LocationId) => void;
  sceneRef: RefObject<ForestSceneHandle>;
  allTabAction: (id: string) => SteamActionView | undefined;
  onActionClick: (action: SteamActionView, owner?: string) => SteamTransition | null;
  announce: (owner: string, text: string) => void;
  result: (owner: string, existing?: string) => ReactNode;
  message: { owner: string; text: string; sequence: number };
  children: ReactNode;
}

export function ForestPanel({
  topTab,
  tab,
  location,
  setLocation,
  sceneRef,
  allTabAction,
  onActionClick,
  announce,
  result,
  message,
  children,
}: ForestPanelProps) {
  const onVeinGather = (sourceId: string, label: string, id: string): void => {
    if (sourceId === "forest-wood") sceneRef.current?.fell();
    const action = allTabAction(`gather-${sourceId}`);
    if (action === undefined || action.command === null) return;
    store.dispatchSteam(action.command);
    announce(id, `${label} accepted.`);
  };

  const renderVeinRow = (row: VeinRow) => {
    const complete = row.complete === true;
    const reasonText = complete ? "Already crafted." : row.reason ?? "";
    const sprite = row.spriteId !== undefined
      ? spriteCell("mix", row.spriteId)
      : row.id.startsWith("smelt-") ? spriteCell("material", row.id.slice("smelt-".length)) : null;
    return (
      <CompactAction
        key={row.id}
        id={row.id}
        state={complete ? "complete" : reasonText ? "blocked" : "ready"}
        icon={sprite !== null ? <OreSprite cell={sprite} /> : <PixelIcon name={veinRowIconName(row.id)} />}
        noun={row.noun}
        measure={rowMeasure(row.inputsText, row.outputsText)}
        stateText={reasonText}
        detail={row.detail || message.owner === row.id ? (
          <>{row.detail && <small>{row.detail}</small>}{result(row.id, reasonText)}</>
        ) : null}
        action={<button
          className={row.primary ? "button primary" : "button"}
          id={row.id}
          aria-describedby={`${row.id}-reason`}
          aria-disabled={reasonText !== ""}
          aria-label={row.verb}
          onClick={row.onClick}
        >
          {complete && row.completeLabel != null ? row.completeLabel : row.verb}
        </button>}
      />
    );
  };

  const renderActionGroup = (name: string, actions: readonly VeinRow[]) => (
    <section className="compact-group" key={name}>
      <h3>{name}</h3>
      {actions.map((action) => renderVeinRow(action))}
    </section>
  );

  const forestEdgeRows: VeinRow[] = [
    {
      id: "vein-gather-wood",
      noun: "Wood",
      outputsText: "1 Wood",
      verb: steamSourceLabel("forest-wood"),
      primary: true,
      onClick: () => onVeinGather("forest-wood", steamSourceLabel("forest-wood"), "vein-gather-wood"),
    },
    {
      id: "forest-dirt",
      noun: "Dirt",
      outputsText: "1 Dirt",
      verb: steamSourceLabel("forest-dirt"),
      primary: true,
      onClick: () => onRiverbankPress("dirt"),
    },
  ];

  const riverWater = allTabAction("gather-spring-water");
  const onRiverbankPress = (resource: RiverbankAction): void => {
    const action = resource === "water" ? riverWater : allTabAction(`gather-forest-${resource}`);
    if (action === undefined) return;
    const transition = onActionClick(action, `forest-${resource}`);
    const gain = transition?.gain[resource] ?? ZERO;
    if (!gain.gt(ZERO)) return;
    const verb = resource === "clay" || resource === "dirt" ? "Dug" : "Collected";
    announce(`forest-${resource}`, `${verb} ${gain.toString()} ${resource}.`);
    sceneRef.current?.pulse(resource);
  };
  const riverbankVeinRows: VeinRow[] = [
    {
      id: "forest-clay",
      noun: "Clay",
      outputsText: "1 Clay",
      verb: steamSourceLabel("forest-clay"),
      primary: true,
      onClick: () => onRiverbankPress("clay"),
    },
    {
      id: "forest-gravel",
      noun: "Gravel",
      outputsText: "1 Gravel",
      verb: steamSourceLabel("forest-gravel"),
      primary: true,
      onClick: () => onRiverbankPress("gravel"),
    },
    {
      id: "forest-water",
      noun: "Water",
      outputsText: "1 Water",
      verb: steamSourceLabel("spring-water"),
      primary: true,
      reason: riverWater?.blocker == null ? "" : "Requires a bucket.",
      onClick: () => onRiverbankPress("water"),
    },
  ];

  return (
    <section id="gathering" role="tabpanel" aria-labelledby="tab-gathering" hidden={topTab !== "gathering"}>
      <nav className="rail" role="tablist" aria-label="Gathering locations" aria-orientation="vertical"
        onKeyDown={(event) => {
          const index = LOCATIONS.findIndex((entry) => entry.id === location);
          let next: number;
          if (event.key === "Home") next = 0;
          else if (event.key === "End") next = LOCATIONS.length - 1;
          else if (["ArrowUp", "ArrowLeft"].includes(event.key)) next = (index - 1 + LOCATIONS.length) % LOCATIONS.length;
          else if (["ArrowDown", "ArrowRight"].includes(event.key)) next = (index + 1) % LOCATIONS.length;
          else return;
          event.preventDefault();
          const id = LOCATIONS[next].id;
          setLocation(id);
          focusById(`tab-${id}`);
        }}
      >
        {LOCATIONS.map(({ id, label }) => (
          <button key={id} className="plate" role="tab" id={`tab-${id}`} title={label}
            aria-controls={id} aria-selected={location === id} tabIndex={location === id ? 0 : -1}
            onClick={() => setLocation(id)}
          >
            <PixelIcon name={id} /><span className="caption">{label}</span>
          </button>
        ))}
      </nav>
      <section className="compact-worksite" id="forest" role="tabpanel" aria-labelledby="tab-forest" data-requirements="M01 M02" hidden={tab !== "forest"}>
        <h2 className="screen-title">Forest</h2>
        {tab === "forest" ? <div className="scene-surface"><ForestScene ref={sceneRef} /></div> : null}
        <div id="forest-actions" className="panel compact-actions" aria-label="Available actions">
          {tab === "forest" ? [
            renderActionGroup("Forest edge", forestEdgeRows),
            renderActionGroup("Riverbank", riverbankVeinRows),
          ] : null}
        </div>
      </section>
      {children}
    </section>
  );
}
