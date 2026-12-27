import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ProgressBar, clampCurrent } from "../../../src/ui/components/ProgressMeter";

function fillWidth(): string {
  const fill = document.querySelector(".track .fill") as HTMLElement;
  return fill.style.width;
}

describe("clampCurrent", () => {
  it("never returns more than the target", () => {
    expect(clampCurrent(4, 2)).toBe(2);
    expect(clampCurrent(2, 2)).toBe(2);
    expect(clampCurrent(1, 2)).toBe(1);
  });
});

describe("ProgressBar", () => {
  it("shows a proportional count and width below target", () => {
    render(<ProgressBar current={1} target={2} met={false} />);
    expect(screen.getByText("1 / 2")).toBeDefined();
    expect(fillWidth()).toBe("50%");
  });

  it("shows Completed with a full bar when met", () => {
    render(<ProgressBar current={2} target={2} met />);
    expect(screen.getByText("Completed")).toBeDefined();
    expect(fillWidth()).toBe("100%");
    expect(document.querySelector(".progress-count.done")).not.toBeNull();
  });

  it("clamps the width at 100% when progress exceeds target even without met", () => {
    render(<ProgressBar current={4} target={2} met={false} />);
    expect(screen.getByText("2 / 2")).toBeDefined();
    expect(fillWidth()).toBe("100%");
  });
});