import type { ComponentProps } from "react";

export function clampCurrent(current: number, target: number): number {
  return Math.min(current, target);
}

export function MachineProgress(props: ComponentProps<"progress">) {
  return <progress {...props} />;
}

export interface ProgressBarProps {
  current: number;
  target: number;
  met: boolean;
}

export function ProgressBar({ current, target, met }: ProgressBarProps) {
  const width = `${Math.min(current / target, 1) * 100}%`;
  return (
    <>
      <span className={`progress-count${met ? " done" : ""}`}>
        {met ? "Completed" : `${clampCurrent(current, target)} / ${target}`}
      </span>
      <div className="track" aria-hidden="true">
        <span className={`fill${met ? " met" : ""}`} style={{ width }} />
      </div>
    </>
  );
}