import { type ReactNode } from "react";
import { StationScene } from "../../components/StationScene";
import { clampCurrent, MachineProgress } from "../../components/ProgressMeter";
import {
  steamJumpLabel,
  steamProcessorDurationTicks,
  steamProcessorExplainer,
  steamProcessorInputDisplayName,
  steamProcessorItemName,
  steamProofSummary,
  type SteamActionView,
  type SteamJumpTarget,
  type SteamViewModel,
} from "../../../state/steam-selectors";
import type { SteamTransition } from "../../../state/store";
import { type ScreenTab, describeBlocker } from "./shared";

export interface TowerPanelProps {
  tab: ScreenTab;
  view: SteamViewModel;
  runReasonText: string;
  runAction: SteamActionView | undefined;
  repeatAction: SteamActionView | undefined;
  toggleProcessorAction: SteamActionView | undefined;
  stopAction: SteamActionView | undefined;
  onActionClick: (action: SteamActionView, owner?: string) => SteamTransition | null;
  result: (owner: string, existing?: string) => ReactNode;
  jumpTo: (target: SteamJumpTarget) => void;
  renderRow: (action: SteamActionView) => ReactNode;
}

export function TowerPanel({
  tab,
  view,
  runReasonText,
  runAction,
  repeatAction,
  toggleProcessorAction,
  stopAction,
  onActionClick,
  result,
  jumpTo,
  renderRow,
}: TowerPanelProps) {
  const processor = view.machineViews["steam-processor"];
  const batch = view.activeBatches.find((b) => b.machineId === "steam-processor") ?? null;
  const processorBlock = processor.displayBlocker;
  const processorElapsed = batch !== null ? batch.durationTicks - batch.ticksRemaining : 0;
  const processorStatus =
    batch !== null && processorBlock !== null
      ? `Paused at ${processorElapsed}/${batch.durationTicks} s. ${describeBlocker(processorBlock, { view })}`
      : processorBlock !== null
        ? describeBlocker(processorBlock, { view })
        : `Processing ${steamProcessorItemName()}.`;
  const processorShortage = processor.runMode !== "off" && processorBlock !== null;
  const processorJump = processorBlock?.jump ?? null;
  const processorDuration = batch?.durationTicks ?? steamProcessorDurationTicks();
  const processorProgress = `${processorElapsed}/${processorDuration} s${batch !== null ? ` · ${steamProcessorInputDisplayName()} reserved` : ""}`;

  const rows = view.actions.filter((a) => a.kind === "row");

  const processorBody = (
    <>
      <div className="controls" id="processor-controls">
        <span>
          <button
            className="button"
            id="run-steam-processor"
            data-command="once"
            aria-describedby="run-reason"
            aria-disabled={Boolean(runAction?.blocker)}
            onClick={() => {
              if (runAction !== undefined) onActionClick(runAction, "processor");
            }}
          >
            {runAction?.verb}
          </button>
          <small id="run-reason" style={{ display: "block" }}>
            {runReasonText || null}
          </small>
        </span>
        <button
          className="button"
          id="repeat-steam-processor"
          data-command="repeat"
          hidden={repeatAction?.visible !== true}
          aria-disabled={Boolean(repeatAction?.blocker)}
          onClick={() => {
            if (repeatAction !== undefined) onActionClick(repeatAction, "processor");
          }}
        >
          Repeat batches
        </button>
        <button
          className="button"
          id="toggle-steam-processor"
          data-command="processor"
          hidden={processor.runMode === "off"}
          onClick={() => {
            if (toggleProcessorAction !== undefined) onActionClick(toggleProcessorAction, "processor");
          }}
        >
          {toggleProcessorAction?.verb}
        </button>
        <button
          className="button"
          id="stop-repeat-steam-processor"
          data-command="stop"
          hidden={processor.runMode !== "repeat"}
          onClick={() => {
            if (stopAction !== undefined) onActionClick(stopAction, "processor");
          }}
        >
          Finish current batch
        </button>
      </div>
      {result("processor", runReasonText)}
      <p id="processor-status" className={processorShortage ? "shortage" : undefined}>
        {processorStatus}
      </p>
      <button
        className="jump"
        id="processor-jump"
        data-jump={processorJump?.controlId}
        hidden={processorJump === null}
        onClick={() => {
          if (processorJump !== null) jumpTo(processorJump);
        }}
      >
        {processorJump !== null ? steamJumpLabel(processorJump) : null}
      </button>
      <div className="progress">
        <small id="processor-progress">{processorProgress}</small>
        <MachineProgress
          aria-label="Steam batch progress"
          id="processor-meter"
          max={processorDuration}
          value={processorElapsed}
        />
      </div>
      <div className="progress">
        <small id="proof-label">
          {clampCurrent(view.proof.ticks, view.proof.ticksTarget)}/{view.proof.ticksTarget} productive s
        </small>
        <MachineProgress
          aria-label="Uninterrupted Steam proof in seconds"
          id="proof-meter"
          max={view.proof.ticksTarget}
          value={clampCurrent(view.proof.ticks, view.proof.ticksTarget)}
        />
        <small id="proof-batches">
          {clampCurrent(view.proof.batches, view.proof.batchesTarget)}/{view.proof.batchesTarget} repeat batches
        </small>
      </div>
      <div className="notice" id="victory" hidden={!view.proof.won}>
        <h3>Steam Age complete</h3>
        <p>
          {steamProofSummary()} Future LV machines will
          turn Steam into electrical power.
        </p>
      </div>
    </>
  );

  return (
    <section className="compact-worksite" id="tower" role="tabpanel" aria-labelledby="tab-tower" hidden={tab !== "tower"} data-requirements="M03 M04 M05 M09">
      <div className="heading">
        <h2>Tower</h2>
      </div>
      {tab === "tower" ? <div className="scene-surface"><StationScene kind="tower" /></div> : null}
      <div className="panel">
        <div id="tower-actions">
          {tab === "tower" ? rows.map((action) => renderRow(action)) : null}
        </div>
        <p className="muted">{steamProcessorExplainer()}</p>
        {processorBody}
      </div>
    </section>
  );
}
