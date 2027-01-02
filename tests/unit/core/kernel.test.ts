import { describe, expect, it } from "vitest";
import type { CoreStage } from "../../../src/core/contracts";
import { createKernel } from "../../../src/core/kernel";
import { createFreshProfile } from "../../../src/core/state";
import { vanillaBaseCatalog } from "../../../src/core/vanillaBase";

const rollStage: CoreStage = {
  id: "test.roll",
  applies: (action) => action.type === "time:advance",
  apply: (state, action, ctx) => {
    if (action.type !== "time:advance") return state;
    const roll = ctx.rng.next();
    return {
      ...state,
      inventory: [...state.inventory, { itemId: "vanilla:dirt", count: String(Math.floor(roll * 100)) }],
    };
  },
};

function seededKernel(seed: number) {
  return createKernel({
    content: vanillaBaseCatalog,
    state: createFreshProfile(seed),
    stages: [rollStage],
  });
}

describe("core kernel determinism", () => {
  it("same seed + same action sequence produces identical state", () => {
    const a = seededKernel(12345);
    const b = seededKernel(12345);
    const sequence = [
      { type: "time:advance" as const, dtMs: 100 },
      { type: "time:advance" as const, dtMs: 250 },
      { type: "time:advance" as const, dtMs: 0 },
    ];
    for (const action of sequence) {
      a.dispatch(action);
      b.dispatch(action);
    }
    expect(a.getState()).toEqual(b.getState());
  });

  it("different seeds produce different outcomes", () => {
    const a = seededKernel(1);
    const b = seededKernel(2);
    a.dispatch({ type: "time:advance", dtMs: 100 });
    b.dispatch({ type: "time:advance", dtMs: 100 });
    expect(a.getState()).not.toEqual(b.getState());
  });

  it("time arrives as a parameter: ticks advance elapsed time deterministically", () => {
    const kernel = createKernel({ content: vanillaBaseCatalog, state: createFreshProfile(7) });
    kernel.dispatch({ type: "time:advance", dtMs: 1_500 });
    kernel.dispatch({ type: "time:advance", dtMs: 500 });
    const state = kernel.getState();
    expect(state.elapsedMs).toBe(2_000);
    expect(state.ticks).toBe(2);
  });

  it("consecutive rng-consuming actions diverge within one kernel", () => {
    const kernel = seededKernel(4242);
    kernel.dispatch({ type: "time:advance", dtMs: 100 });
    const first = kernel.getState().rngState;
    kernel.dispatch({ type: "time:advance", dtMs: 100 });
    expect(kernel.getState().rngState).not.toBe(first);
  });

  it("profile reset starts a fresh profile", () => {
    const kernel = createKernel({ content: vanillaBaseCatalog, state: createFreshProfile(7) });
    kernel.dispatch({ type: "time:advance", dtMs: 1_000 });
    kernel.dispatch({ type: "profile:reset", seed: 99 });
    const state = kernel.getState();
    expect(state.seed).toBe(99);
    expect(state.ticks).toBe(0);
    expect(state.inventory).toEqual([]);
    expect(state.rngState).toBe(99);
    expect(state.elapsedMs).toBe(0);
  });

  it("notifies subscribers on state change", () => {
    const kernel = createKernel({ content: vanillaBaseCatalog, state: createFreshProfile(7) });
    let notifications = 0;
    const unsubscribe = kernel.subscribe(() => {
      notifications += 1;
    });
    kernel.dispatch({ type: "time:advance", dtMs: 10 });
    unsubscribe();
    kernel.dispatch({ type: "time:advance", dtMs: 10 });
    expect(notifications).toBe(1);
  });
});