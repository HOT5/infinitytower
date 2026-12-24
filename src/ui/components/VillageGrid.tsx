import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { store } from "../../state/store";
import { ZERO } from "../../lib/decimal";
import { coalResearchViews, drillsRunning, labsRunning, villageView, type VillageView } from "../../engine/power";
import { formatInt, formatPair } from "../../lib/format";

export type CellState = "empty" | "house" | "lit" | "unlit" | "shaft";

export function settlementCells(village: VillageView): CellState[] {
  const cells: CellState[] = Array.from({ length: 256 }, () => "empty" as CellState);
  let index = 0;
  for (const milestone of village.milestones) {
    for (let i = 0; i < milestone.houses && index < 255; i++) {
      cells[index] = milestone.lit ? "lit" : "unlit";
      index++;
    }
  }
  cells[255] = "shaft";
  return cells;
}

export function workerOrigins(count: number, cells: CellState[]): number[] {
  const settlements = cells.map((cell, i) => (cell === "house" || cell === "lit" || cell === "unlit" ? i : -1)).filter((i) => i >= 0);
  return Array.from({ length: count }, (_, i) => settlements[i] ?? 0);
}

export function manhattanPath(from: number, to: number): string {
  const fc = from % 16;
  const fr = Math.floor(from / 16);
  const tc = to % 16;
  const tr = Math.floor(to / 16);
  const sx = fc * 40 + 20;
  const sy = fr * 40 + 20;
  const mx = tc * 40 + 20;
  const my = tr * 40 + 20;
  return `M ${sx} ${sy} L ${mx} ${sy} L ${mx} ${my}`;
}

function WorkerSprite({ index, kind, from }: { index: number; kind: "drill" | "lab"; from: number }) {
  const path = manhattanPath(from, 255);
  const fc = from % 16;
  const fr = Math.floor(from / 16);
  const tiles = Math.abs(15 - fc) + Math.abs(15 - fr);
  const duration = tiles * 0.35 + 1.2;
  return (
    <span
      className={`walker walker--${kind}`}
      aria-hidden="true"
      style={{
        offsetPath: `path('${path}')`,
        animationDuration: `${duration}s`,
        animationDelay: `${index * 1.2}s`,
        ["--tiles" as string]: tiles,
      }}
    >
      <span className="walker__sprite">
        {kind === "drill" ? (
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
            <path d="M3 7c5-3.4 13-3.4 18 0" stroke="var(--gold)" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M11 6 17 21" stroke="var(--ember)" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
            <path d="M10 3h4M11 3v5l-5 10a2 2 0 0 0 2 3h8a2 2 0 0 0 2-3l-5-10V3" stroke="var(--res)" strokeWidth="2" strokeLinecap="round" />
            <circle cx="12" cy="15" r="2" fill="var(--res)" />
          </svg>
        )}
      </span>
    </span>
  );
}

export function VillageGrid() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const village = villageView(state, content);
  const cells = settlementCells(village);
  const kinds: ("drill" | "lab")[] = [
    ...Array.from({ length: drillsRunning(state, content) }, () => "drill" as const),
    ...Array.from({ length: labsRunning(state, content) }, () => "lab" as const),
  ].slice(0, 6);
  const origins = workerOrigins(kinds.length, cells);
  return (
    <div className="village-grid-wrap">
      <div className="village-grid__header">
        <span className="eyebrow">Village</span>
        {village.nextThreshold !== null ? (
          <span className="village-grid__next">Next house at {formatPair(village.totalPower, village.nextThreshold)} power</span>
        ) : village.milestones.length > 0 ? (
          <span className="village-grid__fully-lit">The village is fully lit.</span>
        ) : null}
        <span className="eyebrow">Era goal: Steelworks</span>
      </div>
      <div className="village-grid" role="img" aria-label={`Village grid, ${village.litHouses} houses lit`}>
        {cells.map((cell, i) => (
          <span key={i} className={`village-grid__cell village-grid__cell--${cell}`} aria-hidden="true">
            {cell === "shaft" ? "⛏" : cell !== "empty" ? "⌂" : ""}
          </span>
        ))}
        {kinds.map((kind, i) => (
          <WorkerSprite key={`${kind}-${i}`} index={i} kind={kind} from={origins[i]} />
        ))}
      </div>
    </div>
  );
}

export function VillageStatusCard() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const village = villageView(state, content);
  const goalView = coalResearchViews(state, content).find((view) => view.item.effect.kind === "eraGoal");
  if (!goalView) return null;
  const science = state.mine.power?.science ?? ZERO;
  const achieved = goalView.status === "researched";
  const preview = content.eraEndPreview;
  return (
    <section className="machine-card village-status" aria-label="Village">
      <div className="machine-card__row">
        <span className="eyebrow">Era goal</span>
        <strong className="village-status__goal-name">{goalView.item.displayName}</strong>
        {achieved ? (
          <span className="village-status__achieved" role="status">Era goal achieved</span>
        ) : (
          <>
            <span className="village-status__cost">{formatInt(goalView.item.scienceCost)} science</span>
            <b className="machine-card__num">{formatPair(science, goalView.item.scienceCost)}</b>
          </>
        )}
      </div>
      {village.nextThreshold !== null ? (
        <span className="machine-card__row"><span className="eyebrow">Next house at</span><b className="machine-card__num">{formatPair(village.totalPower, village.nextThreshold)}</b><span className="machine-card__unit">power</span></span>
      ) : village.milestones.length > 0 ? (
        <span className="village-status__fully-lit">The village is fully lit.</span>
      ) : null}
      {achieved ? (
        <div className="village-status__preview">
          <span className="village-status__era-name">{preview.eraName}</span>
          {preview.previewLines.map((line, i) => <span key={i} className="village-status__preview-line">{line}</span>)}
        </div>
      ) : (
        <span className="village-status__teaser">{preview.teaserLine}</span>
      )}
    </section>
  );
}
