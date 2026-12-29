import { type ReactNode } from "react";

export interface CompactActionProps {
  id: string;
  state: string;
  icon: ReactNode;
  noun: string;
  measure: string;
  stateText: string;
  detail?: ReactNode;
  action: ReactNode;
}

export function CompactAction({ id, state, icon, noun, measure, stateText, detail, action }: CompactActionProps) {
  return (
    <div className="compact-row" data-state={state}>
      <div className="compact-copy">
        <div className="pixel-row-name">{icon}<b>{noun}</b></div>
        <div className="compact-measure">{measure}</div>
        {detail ? <div className="compact-detail">{detail}</div> : null}
        <p id={`${id}-reason`} className={state === "ready" ? "compact-ready" : "compact-reason"}>
          {stateText}
        </p>
      </div>
      {action}
    </div>
  );
}
