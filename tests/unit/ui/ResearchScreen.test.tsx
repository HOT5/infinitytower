/**
 * ResearchScreen UI (030-research-tree T032) per contracts/research-engine.md
 * §6 + the quickstart table:
 *  - the nav pill renders the screen and the wallet chip shows the balance;
 *  - node badges per status (researched / available / locked) with the
 *    missing prerequisites named on locked rows (SC-005, US4 sc.2);
 *  - conversion enablement mirrors affordability (US1 sc.2, FR-010);
 *  - Buy dispatches buyResearchNode; a researched row has NO buy action
 *    (US4 sc.3).
 *
 * Seeding uses the established smoke idioms: singleton store + adminGrant
 * dispatches, fake timers for the store's Date.now(). Research points arrive
 * ONLY through the conversion bundle (10 000 cr → 25 RP) — there is no
 * passive accrual to test around (US1 sc.3).
 *
 * CI-only per owner policy — never run Vitest locally.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { App } from "../../../src/ui/App";
import { store } from "../../../src/state/store";
import { content } from "../../../src/content";
import { d } from "../../../src/lib/decimal";
import { formatInt } from "../../../src/lib/format";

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

/** Render App and switch to the Research tab. */
function renderResearch() {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Research" }));
}

/** The `.res-node-row` for one authored node. */
function rowFor(nodeId: string): HTMLElement {
  const node = content.researchNodes.find((n) => n.id === nodeId)!;
  const name = screen.getByText(node.displayName);
  return name.closest(".res-node-row") as HTMLElement;
}

function badgeOf(nodeId: string): string | null {
  return rowFor(nodeId).querySelector(".res-node-row__badge")?.textContent ?? null;
}

function convertOnce() {
  act(() => {
    store.dispatch({ type: "convertCreditsToResearch" });
  });
}

describe("ResearchScreen", () => {
  it("the nav pill renders the screen with the balance header and wallet chip (FR-010)", () => {
    renderResearch();
    expect(screen.getByLabelText("Research")).toBeInTheDocument();
    expect(screen.getByText("0 RP")).toBeInTheDocument();
    const chip = document.querySelector(".wallet-chip__value--res");
    expect(chip?.textContent).toBe(formatInt(d(0)));
  });

  it("fresh save: root available, descendants locked with missing prereqs named (SC-005)", () => {
    renderResearch();
    expect(badgeOf("efficient-mining")).toBe("Available");
    expect(badgeOf("gold-smelting")).toBe("Locked");
    expect(badgeOf("deep-drilling")).toBe("Locked");
    expect(badgeOf("redstone-smelting")).toBe("Locked");
    expect(badgeOf("neutronium-forging")).toBe("Locked");
    // US4 sc.2 — locked rows name their missing prerequisites by displayName.
    expect(rowFor("gold-smelting").textContent).toContain("Efficient Mining");
    expect(rowFor("neutronium-forging").textContent).toContain("Deep Drilling");
    expect(rowFor("neutronium-forging").textContent).toContain("Gold Smelting");
  });

  it("conversion enablement mirrors affordability; convert moves the exact bundle (US1 sc.2)", () => {
    renderResearch();
    const bundle = content.tuning.researchConversion;
    // Fresh save: 0 credits → disabled with the shortfall reason.
    expect(screen.getByRole("button", { name: /Not enough credits/ })).toBeDisabled();
    expect(screen.getByText(`Need ${formatInt(bundle.creditsCost)} more cr`)).toBeInTheDocument();

    act(() => {
      store.dispatch({ type: "adminGrant", grant: { kind: "credits", amount: 10_000 } });
    });
    const enabled = screen.getByRole("button", {
      name: `Convert ${formatInt(bundle.creditsCost)} credits to ${formatInt(bundle.pointsGain)} research points`,
    });
    expect(enabled).toBeEnabled();
    fireEvent.click(enabled);
    expect(store.getState().mine.credits.eq(0)).toBe(true);
    expect(store.getState().mine.research!.points.eq(25)).toBe(true);
    // FR-010 — the wallet chip tracks the balance.
    expect(document.querySelector(".wallet-chip__value--res")?.textContent).toBe("25");
  });

  it("Buy dispatches buyResearchNode; a researched row has NO buy action (US4 sc.3)", () => {
    renderResearch();
    // One bundle = exactly EM's cost — buy the root.
    act(() => {
      store.dispatch({ type: "adminGrant", grant: { kind: "credits", amount: 10_000 } });
    });
    convertOnce();
    const buyEm = screen.getByRole("button", {
      name: `Research Efficient Mining for ${formatInt(content.researchNodes[0].cost)} research points`,
    });
    expect(buyEm).toBeEnabled();
    fireEvent.click(buyEm);
    expect(store.getState().mine.research!.researchedNodeIds).toContain("efficient-mining");
    expect(store.getState().mine.research!.points.eq(0)).toBe(true);

    // US4 sc.3 — the researched row shows the badge and NO Buy button.
    expect(badgeOf("efficient-mining")).toBe("Researched");
    expect(within(rowFor("efficient-mining")).queryByRole("button")).toBeNull();
    // Its children flip to Available but stay unaffordable (0 RP left).
    expect(badgeOf("gold-smelting")).toBe("Available");
    expect(
      screen.getByRole("button", { name: "Research Gold Smelting for 50 research points" }),
    ).toBeDisabled();
  });
});