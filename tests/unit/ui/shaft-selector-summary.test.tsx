import { beforeEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MineScreen } from "../../../src/ui/screens/MineScreen";
import { store } from "../../../src/state/store";

beforeEach(() => {
  localStorage.clear();
  store.dispatch({ type: "reset" });
});

describe("shaft selector summary", () => {
  it("renders the starter row's richness tier + dominant channels and the locked rows' unlock hints", () => {
    render(<MineScreen />);
    // 036: tier-1 unlocked (richnessTier · dominantOreIds displayNames,
    // authored order); tier-2/tier-5 locked at 0 credits → the authored
    // unlock hints (the diamond-pickaxe gate was retired — FR-005).
    expect(screen.getByText(/Surface · Copper, Chalcopyrite, Coal, Lignite/i)).toBeInTheDocument();
    expect(screen.getByText(/Earn 75 cr to unlock/i)).toBeInTheDocument();
    expect(screen.getByText(/Earn 2500 cr to unlock/i)).toBeInTheDocument();
  });
});
