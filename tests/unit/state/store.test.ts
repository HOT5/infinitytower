import { beforeEach, describe, expect, it, vi } from "vitest";
import { createStore } from "../../../src/state/store";

describe("dispatchSteam tick emit", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("does not rebuild the snapshot or emit when a tick is a no-op", () => {
    const store = createStore();
    const listener = vi.fn();
    store.subscribe(listener);
    const before = store.getSteam();
    const nowMs = before.state?.cursorMs ?? 0;
    store.dispatchSteam({ kind: "tick", nowMs });
    expect(listener).not.toHaveBeenCalled();
    expect(store.getSteam()).toBe(before);
  });

  it("rebuilds the snapshot and emits when a tick changes the state", () => {
    const store = createStore();
    const listener = vi.fn();
    store.subscribe(listener);
    const before = store.getSteam();
    const nowMs = (before.state?.cursorMs ?? 0) + 1000;
    store.dispatchSteam({ kind: "tick", nowMs });
    expect(listener).toHaveBeenCalledTimes(1);
    const after = store.getSteam();
    expect(after).not.toBe(before);
    expect(after.state).not.toBe(before.state);
  });
});