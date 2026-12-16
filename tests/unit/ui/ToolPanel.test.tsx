/**
 * ToolPanel — 019 polish: rank, delta, locked vs unaffordable.
 *
 * One render exercises four invariants (FR-001, FR-003, FR-005, FR-010 and
 * the `--progress` style from FR-008). Engine/store untouched, so the test
 * only feeds a synthetic 3-tier pickaxe set and a chosen equipped id.
 */
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { d } from "../../../src/lib/decimal";
import { ToolPanel } from "../../../src/ui/components/ToolPanel";
import type { PickaxeTier } from "../../../src/content/mining";

const pickaxes: PickaxeTier[] = [
  { id: "a", displayName: "A", tier: 1, maxHardnessTier: 1, maxDensityTier: 1, yieldMin: d(1), yieldMax: d(2), hitsPerSwing: 1 },
  { id: "b", displayName: "B", tier: 2, maxHardnessTier: 2, maxDensityTier: 1, yieldMin: d(3), yieldMax: d(5), hitsPerSwing: 2, upgradeCost: d(100), prereqTierId: "a" },
  { id: "c", displayName: "C", tier: 3, maxHardnessTier: 3, maxDensityTier: 2, yieldMin: d(8), yieldMax: d(12), hitsPerSwing: 3, upgradeCost: d(300), prereqTierId: "b" },
];

describe("ToolPanel polish (019)", () => {
  it("renders rank badge on every row, exactly one delta line, lock on the chain-locked row, and a --progress var on the disabled next-up button", () => {
    const { container } = render(
      <ToolPanel pickaxes={pickaxes} equippedPickaxeId="a" credits={d(60)} onBuy={() => undefined} onEquip={() => undefined} />,
    );

    // FR-001 — every row has a rank badge with aria-label="Tier {n}"
    expect(container.querySelectorAll('[aria-label^="Tier "]').length).toBe(3);
    expect(container.querySelector('[aria-label="Tier 1"]')).not.toBeNull();
    expect(container.querySelector('[aria-label="Tier 2"]')).not.toBeNull();
    expect(container.querySelector('[aria-label="Tier 3"]')).not.toBeNull();

    // FR-003/FR-005 — exactly one delta line, on the next-up row (B)
    const deltas = container.querySelectorAll(".mine-tools__delta");
    expect(deltas.length).toBe(1);
    expect(deltas[0].textContent).toContain("Δ");
    expect(deltas[0].textContent).toContain("+2");
    expect(deltas[0].textContent).toContain("H1→H2");
    expect(deltas[0].textContent).not.toContain("D");

    // FR-010 — the locked row (C) has the lock affordance and NO Buy button
    expect(container.querySelector('[aria-label="Locked"]')).not.toBeNull();
    expect(container.querySelector('[aria-label="Buy C"]')).toBeNull();

    // FR-008 — disabled Buy on B has --progress set to 0.600 (60/100)
    const buyB = container.querySelector('[aria-label="Buy B"]') as HTMLButtonElement | null;
    expect(buyB).not.toBeNull();
    expect(buyB!.disabled).toBe(true);
    expect(buyB!.style.getPropertyValue("--progress")).toBe("0.600");
  });

  it("owned-but-unequipped rows get an Equip button that reports the pickaxe id", () => {
    const equipped: string[] = [];
    const { container } = render(
      <ToolPanel
        pickaxes={pickaxes}
        equippedPickaxeId="a"
        ownedPickaxeIds={["a", "c"]}
        credits={d(60)}
        onBuy={() => undefined}
        onEquip={(id) => equipped.push(id)}
      />,
    );

    // C is owned (though not next-up) → Equip, not lock, not Buy.
    const equipC = container.querySelector('[aria-label="Equip C"]') as HTMLButtonElement | null;
    expect(equipC).not.toBeNull();
    expect(container.querySelector('[aria-label="Locked"]')).toBeNull();
    expect(container.querySelector('[aria-label="Buy C"]')).toBeNull();
    equipC!.click();
    expect(equipped).toEqual(["c"]);

    // B is next-up but NOT owned → Buy flow unchanged.
    expect(container.querySelector('[aria-label="Buy B"]')).not.toBeNull();
    // The equipped row still shows its state tag, no Equip button for it.
    expect(container.textContent).toContain("Equipped");
    expect(container.querySelector('[aria-label="Equip A"]')).toBeNull();
  });
});
