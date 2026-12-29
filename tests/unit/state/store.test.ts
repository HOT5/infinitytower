import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createStore } from "../../../src/state/store";

describe("dispatchSteam tick emit", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ["Date"] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("does not rebuild the snapshot or emit when a tick is a no-op", () => {
    vi.setSystemTime(1000);
    const store = createStore();
    const listener = vi.fn();
    store.subscribe(listener);
    const before = store.getSteam();
    vi.setSystemTime(before.state?.cursorMs ?? 0);
    store.dispatchSteam({ kind: "tick" });
    expect(listener).not.toHaveBeenCalled();
    expect(store.getSteam()).toBe(before);
  });

  it("rebuilds the snapshot and emits when a tick changes the state", () => {
    vi.setSystemTime(1000);
    const store = createStore();
    const listener = vi.fn();
    store.subscribe(listener);
    const before = store.getSteam();
    vi.setSystemTime((before.state?.cursorMs ?? 0) + 1000);
    store.dispatchSteam({ kind: "tick" });
    expect(listener).toHaveBeenCalledTimes(1);
    const after = store.getSteam();
    expect(after).not.toBe(before);
    expect(after.state).not.toBe(before.state);
  });
});