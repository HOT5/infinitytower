import { describe, expect, it } from "vitest";
import { orderModule, pressModule, steamModule } from "../../../src/engine/next/builtins";
import { advanceHost, createHost, dispatch } from "../../../src/engine/next/host";
import { createRegistry } from "../../../src/engine/next/registry";

const steamRegistry = () => createRegistry([steamModule]);
const fullRegistry = () => createRegistry([steamModule, pressModule, orderModule]);

function gather(sequence: number, nowMs = 0) {
  return { module: "steam", command: { kind: "gather", sourceId: "forest-wood", nowMs }, nowMs, sequence };
}

describe("next host registry", () => {
  it("rejects duplicate registration", () => {
    expect(() => createRegistry([pressModule, pressModule])).toThrow("duplicate registration press");
  });

  it("resolves the same frozen order for reversed manifest order", () => {
    const forward = createRegistry([steamModule, pressModule, orderModule]);
    const reversed = createRegistry([orderModule, steamModule, pressModule]);
    expect(forward.modules.map((module) => module.id)).toEqual(["press", "order", "steam"]);
    expect(reversed.modules.map((module) => module.id)).toEqual(["press", "order", "steam"]);
    expect(Object.isFrozen(forward.modules)).toBe(true);
  });

  it("rejects missing, incompatible and cyclic requirements", () => {
    expect(() => createRegistry([orderModule])).toThrow("missing requirement press");
    expect(() => createRegistry([{ ...pressModule, release: "2.0.0" }, orderModule])).toThrow(
      "incompatible requirement",
    );
    expect(() =>
      createRegistry([{ ...pressModule, requires: { order: "^1.0.0" } }, orderModule]),
    ).toThrow("module dependency cycle");
  });
});

describe("next host dispatch validation", () => {
  it("rejects invalid input without changing state", () => {
    const registry = steamRegistry();
    const state = createHost(registry, 0);
    const fractional = dispatch(state, registry, { ...gather(1), nowMs: 0.5 });
    expect(fractional.blockReason).toBe("invalid-command");
    expect(fractional.state).toBe(state);
    const unknown = dispatch(state, registry, {
      module: "press",
      command: { kind: "request", item: "brace" },
      nowMs: 0,
      sequence: 1,
    });
    expect(unknown.blockReason).toBe("unknown-module");
    expect(unknown.state).toBe(state);
    const unrelated = dispatch(state, registry, {
      module: "steam",
      command: { kind: "startRecipe", recipeId: "build-workbench", nowMs: 0 },
      nowMs: 0,
      sequence: 1,
    });
    expect(unrelated.blockReason).toBe("invalid-command");
    expect(unrelated.state.modules.steam).toBe(state.modules.steam);
  });

  it("rejects stale sequences, backward time and mismatched command time", () => {
    const registry = steamRegistry();
    const first = dispatch(createHost(registry, 0), registry, gather(1));
    expect(first.blockReason).toBeNull();
    const stale = dispatch(first.state, registry, gather(1));
    expect(stale.blockReason).toBe("stale-sequence");
    const advanced = advanceHost(first.state, registry, 1000);
    const backward = dispatch(advanced, registry, gather(2, 500));
    expect(backward.blockReason).toBe("invalid-command");
    const mismatched = dispatch(advanced, registry, {
      module: "steam",
      command: { kind: "gather", sourceId: "forest-wood", nowMs: 999 },
      nowMs: 1000,
      sequence: 2,
    });
    expect(mismatched.blockReason).toBe("invalid-command");
  });

  it("rejects malformed order payloads without consuming sequence", () => {
    const registry = fullRegistry();
    const state = createHost(registry, 0);
    const malformed = dispatch(state, registry, {
      module: "order",
      command: { kind: "request", item: "nail" },
      nowMs: 0,
      sequence: 1,
    });
    expect(malformed.blockReason).toBe("invalid-command");
    expect(malformed.state.sequence).toBe(0);
    const valid = dispatch(malformed.state, registry, {
      module: "order",
      command: { kind: "request", item: "brace" },
      nowMs: 0,
      sequence: 1,
    });
    expect(valid.blockReason).toBeNull();
    expect(valid.state.sequence).toBe(1);
  });
});
