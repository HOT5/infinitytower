/**
 * Research gating in the existing screens (030-research-tree T033) per
 * contracts/research-engine.md §6.3 + the quickstart table:
 *  - a locked recipe is hidden from the Furnace recipe list until its unlock
 *    node is researched; existing recipes render unchanged (R6, US3 sc.2/3);
 *  - a locked tier is absent from the craftable set until researched — the
 *    ToolPanel row keeps its lock glyph, the EquipmentScreen next-tier card
 *    stays hidden, and both appear after the unlock (R5, US3 sc.1/3).
 *
 * Research points arrive ONLY through the conversion bundle (10 000 cr →
 * 25 RP); the smoke idioms (singleton store + adminGrant + fake timers) are
 * the FurnaceScreen.test.tsx precedent.
 *
 * CI-only per owner policy — never run Vitest locally.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { App } from "../../../src/ui/App";
import { store } from "../../../src/state/store";
import { content } from "../../../src/content";
import { d } from "../../../src/lib/decimal";
import { ToolPanel } from "../../../src/ui/components/ToolPanel";

const ANCHOR = 1_700_000_000_000;

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["Date", "performance", "requestAnimationFrame", "cancelAnimationFrame"],
  });
  vi.setSystemTime(ANCHOR);
  localStorage.clear();
  store.dispatch({ type: "reset" });
});

afterEach(() => {
  vi.useRealTimers();
});

/** Research `nodeIds` in order through the store (fund + convert + buy). */
function researchNodes(...nodeIds: string[]) {
  const cost = nodeIds.reduce(
    (sum, id) => sum + content.researchNodes.find((n) => n.id === id)!.cost.toNumber(),
    0,
  );
  const bundles = Math.ceil(cost / content.tuning.researchConversion.pointsGain.toNumber());
  act(() => {
    store.dispatch({ type: "adminGrant", grant: { kind: "xp", level: 20 } });
    store.dispatch({ type: "adminGrant", grant: { kind: "credits", amount: bundles * 10_000 } });
    for (let i = 0; i < bundles; i++) {
      store.dispatch({ type: "convertCreditsToResearch" });
    }
    for (const id of nodeIds) {
      store.dispatch({ type: "buyResearchNode", nodeId: id });
    }
  });
  expect(store.getState().mine.research!.researchedNodeIds).toEqual(nodeIds);
}

describe("gated recipes — FurnaceScreen (R6)", () => {
  it("locked recipes are hidden before research; the 029 recipes render unchanged (US3 sc.3)", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Furnace" }));
    // Existing recipes are ungated — still there.
    // Fresh save has no copper stock — the disabled row's aria-label is the
    // smelt wording + reason ("Smelt Copper: Need …"), not "Smelt Copper".
    expect(screen.getByRole("button", { name: /Copper/ })).toBeInTheDocument();
    // The two research-gated recipes are not advertised.
    expect(screen.queryByRole("button", { name: /Gold/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Redstone/ })).toBeNull();
  });

  it("a researched recipe appears in the list; its sibling stays hidden (US3 sc.2)", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Furnace" }));
    researchNodes("efficient-mining", "gold-smelting");
    expect(screen.getByRole("button", { name: /Gold/ })).toBeInTheDocument();
    // redstone-smelting is still unresearched → still hidden.
    expect(screen.queryByRole("button", { name: /Redstone/ })).toBeNull();
  });
});

describe("gated tier — craftable set (R5)", () => {
  const NOOP = () => undefined;
  const ladder = content.pickaxes;
  const stock = { gold: d(100), redstone: d(100) };

  it("ToolPanel: the locked tier shows the lock glyph, never Craft — Craft appears after the unlock", () => {
    const { container, rerender } = render(
      <ToolPanel
        pickaxes={ladder}
        equippedPickaxeId="quantum"
        ownedPickaxeIds={ladder.filter((t) => t.id !== "neutronium").map((t) => t.id)}
        inventory={stock}
        onCraft={NOOP}
        onRepair={NOOP}
        onEquip={NOOP}
      />,
    );
    expect(container.querySelector('[aria-label="Locked"]')).not.toBeNull();
    expect(container.querySelector('[aria-label="Craft Neutronium Pickaxe"]')).toBeNull();

    rerender(
      <ToolPanel
        pickaxes={ladder}
        equippedPickaxeId="quantum"
        ownedPickaxeIds={ladder.filter((t) => t.id !== "neutronium").map((t) => t.id)}
        inventory={stock}
        researchedIds={["neutronium-forging"]}
        onCraft={NOOP}
        onRepair={NOOP}
        onEquip={NOOP}
      />,
    );
    expect(container.querySelector('[aria-label="Craft Neutronium Pickaxe"]')).not.toBeNull();
  });

  it("EquipmentScreen: the next-tier card hides the gated tier until researched, then shows it (US3 sc.1)", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Equipment" }));
    act(() => {
      store.dispatch({ type: "adminGrant", grant: { kind: "pickaxe", pickaxeId: "quantum" } });
      store.dispatch({ type: "equipPickaxe", pickaxeId: "quantum" });
    });
    // Gated: no next tier advertised → the maxed card.
    const preview = document.querySelector(".eq-upgrade-preview") as HTMLElement;
    expect(preview.textContent).toContain("Max tier");

    researchNodes("efficient-mining", "gold-smelting", "deep-drilling", "neutronium-forging");
    const unlocked = document.querySelector(".eq-upgrade-preview") as HTMLElement;
    expect(unlocked.textContent).toContain("Neutronium Pickaxe");
    expect(unlocked.textContent).not.toContain("Max tier");
  });

  it("FR-009 regression: ungated tiers/recipes behave exactly as before research", () => {
    const { container } = render(
      <ToolPanel
        pickaxes={ladder}
        equippedPickaxeId="wood"
        inventory={{ chalcopyrite: d(30), coal: d(15) }}
        onCraft={NOOP}
        onRepair={NOOP}
        onEquip={NOOP}
      />,
    );
    // The ungated next tier (iron) still offers Craft with no research involved.
    expect(container.querySelector('[aria-label="Craft Iron Pickaxe"]')).not.toBeNull();
  });
});