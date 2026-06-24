import { beforeEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MineScreen } from "../../../src/ui/screens/MineScreen";
import { store } from "../../../src/state/store";

beforeEach(() => {
  localStorage.clear();
  store.dispatch({ type: "reset" });
});

describe("shaft selector summary", () => {
  it("renders richness tier and dominant channels for each shaft row", () => {
    render(<MineScreen />);
    expect(screen.getByText(/Basic · copper, tin/i)).toBeInTheDocument();
    expect(screen.getByText(/Locked · iron-ore, silver, gold/i)).toBeInTheDocument();
    expect(screen.getByText(/Locked · platinum, obsidian, uranium/i)).toBeInTheDocument();
  });
});
