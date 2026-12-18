/**
 * ToolPanel — 028 tool rework (supersedes the 019 Buy-flow polish tests).
 *
 * Coverage keeps the shipped invariants (rank badge per row, single delta
 * line on the next-up row, lock affordance on the chain-locked row, Equip
 * on owned rows) and replaces the credit-purchase assertions with the 028
 * contract (contracts/tool-economy.md §6):
 *  - NO credit-purchase control anywhere (SC-002)
 *  - Craft enabled iff stock covers the recipe; missing materials listed
 *    when disabled (FR-004)
 *  - durability `current / max` per owned row (FR-008) + worn indicator
 *  - Repair below max durability, enabled iff stock covers the flat cost
 *
 * Synthetic 3-tier set + chosen equipped/durability/inventory props; the
 * engine/store are untouched.
 */
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { d } from "../../../src/lib/decimal";
import { ToolPanel } from "../../../src/ui/components/ToolPanel";
import type { PickaxeTier } from "../../../src/content/mining";

const pickaxes: PickaxeTier[] = [
  {
    id: "a", displayName: "A", tier: 1, maxHardnessTier: 1, maxDensityTier: 1,
    yieldMin: d(1), yieldMax: d(2), hitsPerSwing: 1,
    repairCost: [{ oreId: "x", qty: d(5) }], durabilityMax: d(100), wearPerSwing: d(1),
  },
  {
    id: "b", displayName: "B", tier: 2, maxHardnessTier: 2, maxDensityTier: 1,
    yieldMin: d(3), yieldMax: d(5), hitsPerSwing: 2, prereqTierId: "a",
    recipe: [{ oreId: "x", qty: d(10) }, { oreId: "y", qty: d(4) }],
    repairCost: [{ oreId: "x", qty: d(2) }], durabilityMax: d(200), wearPerSwing: d(1),
  },
  {
    id: "c", displayName: "C", tier: 3, maxHardnessTier: 3, maxDensityTier: 2,
    yieldMin: d(8), yieldMax: d(12), hitsPerSwing: 3, prereqTierId: "b",
    recipe: [{ oreId: "y", qty: d(6) }],
    repairCost: [{ oreId: "y", qty: d(3) }], durabilityMax: d(300), wearPerSwing: d(1),
  },
];

const NOOP = () => undefined;

describe("ToolPanel — 028 craft/repair surface", () => {
  it("renders rank badges, the single delta line, and the lock on the chain-locked row — with NO credit-purchase control anywhere (SC-002)", () => {
    const { container } = render(
      <ToolPanel pickaxes={pickaxes} equippedPickaxeId="a" onCraft={NOOP} onRepair={NOOP} onEquip={NOOP} />,
    );

    // Rank badge on every row.
    expect(container.querySelectorAll('[aria-label^="Tier "]').length).toBe(3);
    expect(container.querySelector('[aria-label="Tier 1"]')).not.toBeNull();
    expect(container.querySelector('[aria-label="Tier 2"]')).not.toBeNull();
    expect(container.querySelector('[aria-label="Tier 3"]')).not.toBeNull();

    // Exactly one delta line, on the next-up row (B).
    const deltas = container.querySelectorAll(".mine-tools__delta");
    expect(deltas.length).toBe(1);
    expect(deltas[0].textContent).toContain("Δ");
    expect(deltas[0].textContent).toContain("+2");
    expect(deltas[0].textContent).toContain("H1→H2");
    expect(deltas[0].textContent).not.toContain("D");

    // The locked row (C) has the lock affordance and NO craft control.
    expect(container.querySelector('[aria-label="Locked"]')).not.toBeNull();
    expect(container.querySelector('[aria-label="Craft C"]')).toBeNull();

    // SC-002 — zero credit-purchase controls: no "Buy" labels, no "cr" text.
    expect(container.querySelector('[aria-label^="Buy "]')).toBeNull();
    expect(container.textContent).not.toContain(" cr");
  });

  it("craft is disabled and lists the missing materials when stock is short (FR-004)", () => {
    const { container } = render(
      <ToolPanel
        pickaxes={pickaxes}
        equippedPickaxeId="a"
        inventory={{ x: d(5), y: d(1) }}
        onCraft={NOOP}
        onRepair={NOOP}
        onEquip={NOOP}
      />,
    );

    const craftB = container.querySelector('[aria-label="Craft B"]') as HTMLButtonElement | null;
    expect(craftB).not.toBeNull();
    expect(craftB!.disabled).toBe(true);

    // Both short entries appear as `have/need` danger rows.
    const missing = container.querySelectorAll(".mat-row__item--short");
    expect(missing.length).toBe(2);
    const text = container.textContent ?? "";
    expect(text).toContain("5/10"); // x: have 5, need 10
    expect(text).toContain("1/4"); // y: have 1, need 4
  });

  it("craft enables when stock covers the recipe and reports the tier id on click", () => {
    const crafted: string[] = [];
    const { container } = render(
      <ToolPanel
        pickaxes={pickaxes}
        equippedPickaxeId="a"
        inventory={{ x: d(10), y: d(4) }}
        onCraft={(id) => crafted.push(id)}
        onRepair={NOOP}
        onEquip={NOOP}
      />,
    );

    const craftB = container.querySelector('[aria-label="Craft B"]') as HTMLButtonElement | null;
    expect(craftB).not.toBeNull();
    expect(craftB!.disabled).toBe(false);
    expect(container.querySelectorAll(".mat-row__item--short").length).toBe(0);
    craftB!.click();
    expect(crafted).toEqual(["b"]);
  });

  it("owned-but-unequipped rows get Equip (reporting the id) and a full-durability readout; the equipped row keeps its tag", () => {
    const equipped: string[] = [];
    const { container } = render(
      <ToolPanel
        pickaxes={pickaxes}
        equippedPickaxeId="a"
        ownedPickaxeIds={["a", "c"]}
        onCraft={NOOP}
        onRepair={NOOP}
        onEquip={(id) => equipped.push(id)}
      />,
    );

    // C is owned (though not next-up) → Equip, not lock, not craft.
    const equipC = container.querySelector('[aria-label="Equip C"]') as HTMLButtonElement | null;
    expect(equipC).not.toBeNull();
    expect(container.querySelector('[aria-label="Locked"]')).toBeNull();
    expect(container.querySelector('[aria-label="Craft C"]')).toBeNull();
    equipC!.click();
    expect(equipped).toEqual(["c"]);

    // FR-008 — absent durability keys read FULL: "300 / 300" on owned C,
    // "100 / 100" on equipped A; no repair control at full durability.
    expect(container.textContent).toContain("100 / 100");
    expect(container.textContent).toContain("300 / 300");
    expect(container.querySelector('[aria-label^="Repair "]')).toBeNull();

    // The equipped row still shows its state tag, no Equip button for it.
    expect(container.textContent).toContain("Equipped");
    expect(container.querySelector('[aria-label="Equip A"]')).toBeNull();
  });

  it("worn owned rows show the worn indicator and an enabled Repair when stock covers the flat cost", () => {
    const repaired: string[] = [];
    const { container } = render(
      <ToolPanel
        pickaxes={pickaxes}
        equippedPickaxeId="a"
        ownedPickaxeIds={["a", "c"]}
        pickaxeDurability={
          // 10 < 0.25 × 100 → worn band; 250 ≥ 0.25 × 300 → healthy on C.
          { a: d(10), c: d(250) }
        }
        inventory={{ x: d(5) }} // covers a's repairCost (x×5), not c's (y×3)
        onCraft={NOOP}
        onRepair={(id) => repaired.push(id)}
        onEquip={NOOP}
      />,
    );

    // Worn indicator on A only (C is outside the band).
    const chips = container.querySelectorAll(".dur-chip");
    expect(chips.length).toBe(1);
    expect(chips[0].textContent).toBe("Worn");
    expect(container.textContent).toContain("10 / 100");
    expect(container.textContent).toContain("250 / 300");

    // Repair on A (stock covers) — enabled, reports the id; on C (short) disabled.
    const repairA = container.querySelector('[aria-label="Repair A"]') as HTMLButtonElement | null;
    expect(repairA).not.toBeNull();
    expect(repairA!.disabled).toBe(false);
    repairA!.click();
    expect(repaired).toEqual(["a"]);
    const repairC = container.querySelector('[aria-label="Repair C"]') as HTMLButtonElement | null;
    expect(repairC).not.toBeNull();
    expect(repairC!.disabled).toBe(true);
  });
});