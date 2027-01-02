import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { App } from "../../src/ui/App";

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => null);
});

describe("core shell smoke", () => {
  it("renders the fullscreen core shell in Forest order on the ?core route", () => {
    window.history.replaceState({}, "", "/?core=1");
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { container } = render(<App />);

    const section = container.querySelector(".core-settings");
    expect(section).not.toBeNull();
    const children = Array.from(section?.children ?? []);
    expect(children[0]?.classList.contains("screen-title")).toBe(true);
    expect(children[1]?.classList.contains("scene-surface")).toBe(true);
    expect(children[2]?.classList.contains("panel")).toBe(true);
    expect(error).not.toHaveBeenCalled();
  });

  it("boots a fresh core profile with no saved state", () => {
    window.history.replaceState({}, "", "/?core=1");
    render(<App />);
    expect(localStorage.getItem("it-core-profile")).toBeNull();
  });

  it("keeps the steam shell as the default route", () => {
    window.history.replaceState({}, "", "/");
    const { container } = render(<App />);
    expect(container.querySelector(".steam-screen")).not.toBeNull();
    expect(container.querySelector(".core-screen")).toBeNull();
  });
});