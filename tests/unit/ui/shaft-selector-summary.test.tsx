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
    expect(screen.getByText(/Surface · chalcopyrite, copper/i)).toBeInTheDocument();
    expect(screen.getByText(/Earn 10 cr to unlock/i)).toBeInTheDocument();
    expect(screen.getByText(/Own a diamond pickaxe to unlock/i)).toBeInTheDocument();
  });
});
