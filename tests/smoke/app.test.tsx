import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { App } from "../../src/ui/App";

describe("App smoke (US1)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders the tower and Essence counter", () => {
    render(<App />);
    expect(screen.getByText("Essence")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /channel essence/i }),
    ).toBeInTheDocument();
  });

  it("increments the counter when the tower is clicked", () => {
    render(<App />);
    const button = screen.getByRole("button", { name: /channel essence/i });
    fireEvent.click(button);
    expect(screen.getByText("1")).toBeInTheDocument();
    fireEvent.click(button);
    expect(screen.getByText("2")).toBeInTheDocument();
  });
});
