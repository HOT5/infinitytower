import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { steamContent } from "../../../src/content/steam";
import { veinContent } from "../../../src/content/veins";
import { drawLayerMaterial } from "../../../src/engine/vein";
import { createRng } from "../../../src/engine/rng";
import { advanceSteam, applySteamCommand, createInitialSteamState } from "../../../src/engine/steam";
import type { SteamState } from "../../../src/engine/model";
import { SAVE_KEY, STEAM_BACKUP_KEY, STEAM_SAVE_KEY, VEIN_SAVE_KEY } from "../../../src/engine/save/schema";
import { saveSteamGame, saveVeinGame } from "../../../src/engine/save/storage";
import { ZERO, d } from "../../../src/lib/decimal";
import { selectSteamView } from "../../../src/state/steam-selectors";
import { store } from "../../../src/state/store";
import { SteamMvpScreen } from "../../../src/ui/screens/SteamMvpScreen";
import { lvMvSetup, runSteamWalkthrough } from "../steam/fixtures";

function seedSteam(state: SteamState, nowMs: number): void {
  saveSteamGame(state, nowMs);
  store.reinitSteam(nowMs);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date", "performance", "requestAnimationFrame", "cancelAnimationFrame"] });
  vi.setSystemTime(0);
  localStorage.clear();
  store.reinitSteam(0);
  store.reinitVein(0);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Steam MVP shell — focus and tab routing", () => {
  it("announces the blocker in place and keeps the reason attached to a disabled gather", () => {
    render(<SteamMvpScreen />);
    const gather = document.getElementById("forest-water")!;
    expect(gather).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(gather);
    expect(document.getElementById("feedback")?.textContent).toBe("Requires Making Bronze.");
    expect(document.getElementById("forest-water-reason")?.textContent).toBe("Requires a bucket.");
  });

  it("routes tabs with arrow keys and moves focus to the new tab", () => {
    render(<SteamMvpScreen />);
    fireEvent.keyDown(screen.getByRole("tab", { name: "Forest" }), { key: "ArrowRight" });
    const mineTab = screen.getByRole("tab", { name: "Mine" });
    fireEvent.keyDown(screen.getByRole("tab", { name: "Gathering" }), { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "Production" })).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: "ArrowLeft" });
    expect(screen.getByRole("tab", { name: "Gathering" })).toHaveFocus();
    expect(mineTab).toHaveAttribute("aria-selected", "true");
    const mine = within(screen.getByRole("tabpanel", { name: "Mine" }));
    expect(mine.getByRole("heading", { name: "Prospecting" })).toBeInTheDocument();
    expect(mine.getByRole("heading", { name: "Loose stone" })).toBeInTheDocument();
    expect(mine.getByRole("button", { name: "Search for a vein" })).toHaveAttribute("aria-disabled", "true");
    const handTab = screen.getByRole("tab", { name: "Hand" });
    fireEvent.keyDown(mineTab, { key: "ArrowRight" });
    expect(handTab).toHaveAttribute("aria-selected", "true");
    expect(document.activeElement?.id).toBe("tab-hand");
    const hand = within(screen.getByRole("tabpanel", { name: "Hand" }));
    expect(hand.getByRole("heading", { name: "Friendly animals" })).toBeInTheDocument();
    fireEvent.keyDown(handTab, { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "Forest" })).toHaveAttribute("aria-selected", "true");
    expect(document.activeElement?.id).toBe("tab-forest");
    fireEvent.keyDown(screen.getByRole("tab", { name: "Forest" }), { key: "End" });
    expect(handTab).toHaveAttribute("aria-selected", "true");
    expect(document.activeElement?.id).toBe("tab-hand");
    fireEvent.keyDown(handTab, { key: "Home" });
    expect(screen.getByRole("tab", { name: "Forest" })).toHaveAttribute("aria-selected", "true");
    expect(document.activeElement?.id).toBe("tab-forest");
  });
});

describe("Steam MVP shell — machine states", () => {
  it("explains missing boiler fuel on the power tab", () => {
    const state = lvMvSetup(steamContent, ["steam-boiler", "steam-processor"], { water: 5, copper: 1 });
    state.machines["steam-processor"] = { ...state.machines["steam-processor"], runMode: "repeat" };
    seedSteam(state, 0);
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Power" }));
    expect(screen.getByText("No fuel. Need 1 charcoal.")).toBeInTheDocument();
  });

  it("shows furnace-busy reasons and manual slot progress", () => {
    const state = runSteamWalkthrough(steamContent, 140000);
    state.furnaces[0] = { recipeId: "alloy-bronze", ticksRemaining: 2 };
    seedSteam(state, 140000);
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Production" }));
    fireEvent.click(screen.getByTitle("Furnace"));
    expect(screen.getByText("Working · Alloy bronze · 2 s")).toBeVisible();
    expect(screen.queryByRole("button", { name: /Start smelting/ })).toBeNull();
  });

  it("shows the paused processor with the boiler cause", () => {
    let state = runSteamWalkthrough(steamContent, 637000);
    state = advanceSteam(state, 639000, steamContent).state;
    const toggled = applySteamCommand(state, { kind: "toggleMachine", machineId: "steam-boiler", nowMs: 639000 }, steamContent);
    expect(toggled.blockReason).toBeNull();
    state = toggled.state;
    seedSteam(state, 639000);
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Tower" }));
    expect(screen.getByText("Paused at 2/5 s. Insufficient Steam. Boiler paused.")).toBeInTheDocument();
  });

  it("previews the victory and LV milestone after the win", () => {
    const state = runSteamWalkthrough(steamContent, 667000);
    seedSteam(state, 667000);
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Tower" }));
    const victory = document.getElementById("victory");
    expect(victory?.textContent).toContain("Steam Age complete");
    expect(victory?.textContent).toContain("Future LV machines will turn Steam into electrical power.");
    expect(screen.queryByRole("button", { name: /reset/i })).toBeNull();
  });
});

describe("Steam MVP shell — inventory composition", () => {
  it("opens on the Forest tab with the five top tabs and an empty Inventory", () => {
    render(<SteamMvpScreen />);
    expect(within(screen.getByRole("tablist", { name: "Worksites" })).getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "Gathering",
      "Production",
      "Power",
      "Tower",
      "Inventory",
    ]);
    expect(screen.getByRole("tab", { name: "Forest" })).toHaveAttribute("aria-selected", "true");
    expect(document.getElementById("settings-toggle")).not.toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: "Inventory" }));
    expect(document.getElementById("stock")).not.toBeNull();
    expect(document.querySelectorAll("#ledger button")).toHaveLength(0);
    expect(screen.getByText("Inventory is empty.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Gather by hand" })).toBeNull();
    expect(document.querySelector("#inventory button[id^=gather-]")).toBeNull();
    expect(document.querySelector("#inventory [id^=recipe-]")).toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: "Production" }));
    expect(document.getElementById("recipe-build-workbench")).not.toBeNull();
  });

  it("shows held stock, exposes its name and removes spent slots", () => {
    render(<SteamMvpScreen />);
    const wood = screen.getByRole("button", { name: "Cut wood" });
    fireEvent.click(wood);
    fireEvent.click(wood);
    const inventory = screen.getByRole("tab", { name: "Inventory" });
    fireEvent.click(inventory);
    const slot = screen.getByRole("button", { name: "Wood, 2" });
    expect(slot).toHaveTextContent("2");
    fireEvent.focus(slot);
    expect(screen.getByRole("tooltip")).toHaveTextContent("Wood");
    fireEvent.keyDown(slot, { key: "Escape" });
    expect(screen.queryByRole("tooltip")).toBeNull();
    fireEvent.click(slot);
    expect(screen.getByRole("tooltip")).toHaveTextContent("Wood");
    fireEvent.click(screen.getByRole("tab", { name: "Production" }));
    fireEvent.click(document.getElementById("recipe-build-workbench")!);
    fireEvent.click(inventory);
    expect(document.querySelectorAll("#ledger button")).toHaveLength(0);
  });

  it("keeps the exact amount available behind a compact count", () => {
    const state = runSteamWalkthrough(steamContent, 637000);
    state.inventory.wood = d(3820000);
    seedSteam(state, 637000);
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Inventory" }));
    const wood = screen.getByRole("button", { name: "Wood, 3820000" });
    expect(wood).toHaveTextContent("3.82M");
    fireEvent.click(wood);
    expect(screen.getByRole("tooltip")).toHaveTextContent("3820000");
  });

  it("keeps the Inventory ledger free of gather and production controls", () => {
    const state = runSteamWalkthrough(steamContent, 637000);
    seedSteam(state, 637000);
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Inventory" }));
    expect(document.querySelector("#inventory #gather-spring-water")).toBeNull();
    expect(document.querySelector("#inventory #recipe-build-processor")).toBeNull();
    expect(document.querySelector("#inventory #smelt-batch")).toBeNull();
  });

  const openInventoryWith = (mutate: (state: SteamState) => void = () => {}): void => {
    const state = runSteamWalkthrough(steamContent, 637000);
    mutate(state);
    seedSteam(state, 637000);
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Inventory" }));
  };

  const slotLabels = (): string[] =>
    Array.from(document.querySelectorAll("#ledger button")).map((button) => button.getAttribute("aria-label") ?? "");

  const inventorySearch = (): HTMLInputElement => screen.getByRole("searchbox", { name: "Search inventory by name" });

  it("narrows the stock slots to matching displayed names as the query is typed", () => {
    openInventoryWith((state) => {
      state.inventory["brownlimonite"] = d(2);
    });
    fireEvent.change(inventorySearch(), { target: { value: "limon" } });
    expect(slotLabels()).toEqual(["Brown Limonite, 2"]);
  });

  it("matches queries case-insensitively and by partial fragment", () => {
    openInventoryWith((state) => {
      state.inventory["brownlimonite"] = d(2);
    });
    const search = inventorySearch();
    fireEvent.change(search, { target: { value: "LIMON" } });
    expect(slotLabels()).toEqual(["Brown Limonite, 2"]);
    fireEvent.change(search, { target: { value: "lim" } });
    expect(slotLabels()).toEqual(["Brown Limonite, 2"]);
  });

  it("restores every owned slot when the query is cleared or whitespace-only", () => {
    openInventoryWith((state) => {
      state.inventory["brownlimonite"] = d(2);
    });
    const search = inventorySearch();
    const owned = slotLabels().length;
    expect(owned).toBeGreaterThan(1);
    fireEvent.change(search, { target: { value: "limon" } });
    expect(slotLabels()).toHaveLength(1);
    fireEvent.change(search, { target: { value: "" } });
    expect(slotLabels()).toHaveLength(owned);
    fireEvent.change(search, { target: { value: "limon" } });
    fireEvent.change(search, { target: { value: "   " } });
    expect(slotLabels()).toHaveLength(owned);
  });

  it("keeps the search field focusable and labelled for keyboard use", () => {
    openInventoryWith();
    const search = inventorySearch();
    search.focus();
    expect(search).toHaveFocus();
  });

  it("preserves the ledger order when filtering", () => {
    openInventoryWith();
    const before = slotLabels();
    fireEvent.change(inventorySearch(), { target: { value: "copper" } });
    const after = slotLabels();
    expect(after.length).toBeGreaterThan(1);
    expect(after).toEqual(before.filter((label) => label.toLowerCase().includes("copper")));
  });

  it("shows a no-match message when the query matches nothing", () => {
    openInventoryWith((state) => {
      state.inventory["iron"] = ZERO;
      state.inventory["ironIngot"] = ZERO;
    });
    fireEvent.change(inventorySearch(), { target: { value: "iron" } });
    expect(screen.getByText("No matching items.")).toBeInTheDocument();
    expect(slotLabels()).toHaveLength(0);
  });

  it("hides the search field when the inventory is empty", () => {
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Inventory" }));
    expect(screen.getByText("Inventory is empty.")).toBeInTheDocument();
    expect(screen.queryByRole("searchbox")).toBeNull();
  });

  it("recovers from a no-match query by editing it without remounting", () => {
    openInventoryWith((state) => {
      state.inventory["brownlimonite"] = d(2);
    });
    const search = inventorySearch();
    fireEvent.change(search, { target: { value: "zzz" } });
    expect(screen.getByText("No matching items.")).toBeInTheDocument();
    fireEvent.change(search, { target: { value: "limon" } });
    expect(slotLabels()).toEqual(["Brown Limonite, 2"]);
    expect(screen.queryByText("No matching items.")).toBeNull();
    expect(screen.getByRole("searchbox")).toBe(search);
    expect(search).toHaveValue("limon");
  });

  it("drops the outpost panel from the shell", () => {
    const { container } = render(<SteamMvpScreen />);
    expect(container.querySelector("#outpost")).toBeNull();
    expect(container.querySelector("#outpost-map")).toBeNull();
  });
});

describe("Steam MVP shell — recovery and storage", () => {
  it("offers recovery controls for a corrupt save and starts a clean profile", () => {
    localStorage.setItem(STEAM_SAVE_KEY, "{not json");
    store.reinitSteam(0);
    render(<SteamMvpScreen />);
    expect(screen.getByText("Save recovery")).toBeInTheDocument();
    const recovery = document.getElementById("recovery");
    expect(recovery).not.toBeNull();
    expect(within(recovery!).getByRole("button", { name: "Export original data" })).toBeInTheDocument();
    expect(within(recovery!).getByRole("button", { name: "Start a new profile" })).toBeInTheDocument();
    fireEvent.click(within(recovery!).getByRole("button", { name: "Start a new profile" }));
    expect(document.getElementById("recovery")).toHaveAttribute("hidden");
    fireEvent.click(screen.getByRole("tab", { name: "Forest" }));
    fireEvent.click(screen.getByRole("button", { name: "Cut wood" }));
    expect(store.getSteam().state?.inventory["wood"]?.toString()).toBe("1");
    expect(
      screen.getByText("New profile started. Original data is still available for export."),
    ).toBeInTheDocument();
  });

  it("reports a storage failure but keeps the session playable", () => {
    render(<SteamMvpScreen />);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    fireEvent.click(screen.getByRole("tab", { name: "Forest" }));
    fireEvent.click(screen.getByRole("button", { name: "Cut wood" }));
    expect(screen.getByText("Browser storage unavailable. Export to save this session.")).toBeInTheDocument();
    expect(store.getSteam().state?.inventory["wood"]?.toString()).toBe("1");
  });
});

describe("Steam MVP shell — selector stages", () => {
  it("matches selector stages to the catalog walkthrough at 637 seconds", () => {
    const state = runSteamWalkthrough(steamContent, 637000);
    const view = selectSteamView(state, steamContent, "tower");
    const row = (resourceId: string) => view.stockRows.find((r) => r.resourceId === resourceId);
    expect(row("copper")?.available).toBe("6");
    expect(row("water")?.available).toBe("30");
    expect(row("charcoal")?.available).toBe("57");
    expect(row("copperIngot")?.available).toBe("14");
    expect(view.utilityRows).toHaveLength(1);
    const utility = view.utilityRows[0];
    expect([
      utility.supply.toString(),
      utility.request.toString(),
      utility.allocated.toString(),
      utility.unused.toString(),
    ]).toEqual(["6", "4", "4", "2"]);
    expect(view.proof).toMatchObject({ ticks: 0, ticksTarget: 30, batches: 0, batchesTarget: 6, won: false });
    expect(view.machineViews["steam-boiler"]?.paidBurnTicks).toBe(5);
    expect(view.goals.find((g) => g.id === "q-first-steam")?.complete).toBe(true);
    expect(view.machineViews["steam-processor"]?.runMode).toBe("repeat");
  });

  it("applies the offline catch-up on return without an away report", () => {
    const state = runSteamWalkthrough(steamContent, 637000);
    saveSteamGame(state, 637000);
    store.reinitSteam(667000);
    render(<SteamMvpScreen />);
    expect(document.getElementById("offline")).toBeNull();
    expect(store.getSteam().state?.inventory["copperIngot"]?.toString()).toBe("26");
  });
});

describe("Steam MVP shell — forest scene", () => {
  const sceneCanvas = (): HTMLCanvasElement => {
    const canvas = document.getElementById("forest-scene");
    expect(canvas).not.toBeNull();
    return canvas as HTMLCanvasElement;
  };

  const openForest = (): void => {
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Forest" }));
  };

  it("shows the cedar scene by default and swaps the scene column per tab", () => {
    render(<SteamMvpScreen />);
    expect(document.getElementById("forest-scene")).not.toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: "Mine" }));
    expect(document.getElementById("forest-scene")).toBeNull();
    expect(document.querySelector("canvas.vein-field")).not.toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: "Inventory" }));
    expect(document.getElementById("forest-scene")).toBeNull();
    expect(document.querySelector('canvas[width="432"]')).not.toBeNull();
  });

  it("ignores clicks on the display-only scene canvas", () => {
    openForest();
    const stockSnapshot = () =>
      Object.entries(store.getSteam().state?.inventory ?? {}).map(([id, qty]) => [id, qty.toString()]);
    const before = stockSnapshot();
    fireEvent.click(sceneCanvas());
    expect(stockSnapshot()).toEqual(before);
  });

  it("fells a cedar on a Cut wood press and grants exactly one wood per press", () => {
    openForest();
    fireEvent.click(document.getElementById("vein-gather-wood")!);
    expect(store.getSteam().state?.inventory["wood"]?.toString()).toBe("1");
    expect(document.querySelector("#forest-actions .action-result")?.textContent).toBe("Cut wood accepted.");
    expect(document.getElementById("feedback")).toHaveClass("spoken-only");
    expect(document.getElementById("feedback")?.textContent).toContain("Cut wood accepted.");
    fireEvent.click(document.getElementById("vein-gather-wood")!);
    expect(store.getSteam().state?.inventory["wood"]?.toString()).toBe("2");
  });

  it("still cuts on the button with reduced motion enabled", () => {
    vi.spyOn(window, "matchMedia").mockImplementation((query: string) =>
      ({
        matches: query.includes("reduced"),
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
    );
    openForest();
    fireEvent.click(document.getElementById("vein-gather-wood")!);
    expect(store.getSteam().state?.inventory["wood"]?.toString()).toBe("1");
  });

  it("shows the five labeled forest action buttons outside the canvas", () => {
    openForest();
    const actions = document.getElementById("forest-actions");
    expect(actions).not.toBeNull();
    expect(within(actions!).getAllByRole("heading").map((heading) => heading.textContent)).toEqual([
      "Forest edge",
      "Riverbank",
    ]);
    const labels = within(actions!).getAllByRole("button").map((button) => button.textContent);
    expect(labels).toEqual(["Cut wood", "Dig dirt", "Dig clay", "Collect gravel", "Draw water"]);
  });

  it("keeps the scene surface free of interactive controls", () => {
    openForest();
    const scene = document.querySelector(".forest-scene");
    expect(scene).not.toBeNull();
    expect(scene!.querySelectorAll("button, a, input, select, textarea, [tabindex]").length).toBe(0);
  });

  it("grants one clay, gravel or dirt per riverbank press with the announced result", () => {
    openForest();
    fireEvent.click(document.getElementById("forest-clay")!);
    expect(store.getSteam().state?.inventory["clay"]?.toString()).toBe("1");
    expect(document.getElementById("feedback")?.textContent).toContain("Dug 1 clay.");
    fireEvent.click(document.getElementById("forest-gravel")!);
    expect(store.getSteam().state?.inventory["gravel"]?.toString()).toBe("1");
    expect(document.getElementById("feedback")?.textContent).toContain("Collected 1 gravel.");
    fireEvent.click(document.getElementById("forest-dirt")!);
    expect(store.getSteam().state?.inventory["dirt"]?.toString()).toBe("1");
    expect(document.getElementById("feedback")?.textContent).toContain("Dug 1 dirt.");
    fireEvent.click(document.getElementById("forest-clay")!);
    expect(store.getSteam().state?.inventory["clay"]?.toString()).toBe("2");
  });

  it("announces the bronze prerequisite for water before bronze and gathers nothing", () => {
    openForest();
    const water = document.getElementById("forest-water")!;
    expect(water).toHaveAttribute("aria-disabled", "true");
    expect(document.getElementById("forest-water-reason")?.textContent).toBe("Requires a bucket.");
    fireEvent.click(water);
    expect(document.getElementById("feedback")?.textContent).toContain("Requires Making Bronze.");
    expect(store.getSteam().state?.inventory["water"]?.toString()).toBe("0");
  });

  it("fills the bucket for exactly one water after bronze", () => {
    const state = runSteamWalkthrough(steamContent, 637000);
    seedSteam(state, 637000);
    openForest();
    const water = document.getElementById("forest-water")!;
    expect(water).not.toHaveAttribute("aria-disabled", "true");
    const before = Number(store.getSteam().state?.inventory["water"]?.toString() ?? "0");
    fireEvent.click(water);
    expect(Number(store.getSteam().state?.inventory["water"]?.toString() ?? "0")).toBe(before + 1);
    expect(document.getElementById("feedback")?.textContent).toContain("Collected 1 water.");
  });

  it("starts no flint response from a canvas click", () => {
    openForest();
    fireEvent.click(sceneCanvas());
    expect(sceneCanvas().getAttribute("data-forest-flint")).toBe("0");
  });

  const mockReducedMotion = (): void => {
    vi.spyOn(window, "matchMedia").mockImplementation((query: string) =>
      ({
        matches: query.includes("reduced"),
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
    );
  };

  const trackForestFrames = (): (() => number) => {
    const orig = window.requestAnimationFrame;
    let count = 0;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      if ((new Error().stack || "").includes("ForestScene")) count += 1;
      return orig(cb);
    });
    return () => count;
  };

  it("keeps the forest loop ticking while the forest screen is selected", () => {
    const frames = trackForestFrames();
    openForest();
    vi.advanceTimersByTime(1000);
    expect(frames()).toBeGreaterThan(10);
  });

  it("parks the forest loop after one drawn frame when idle under reduced motion", () => {
    mockReducedMotion();
    const frames = trackForestFrames();
    openForest();
    vi.advanceTimersByTime(100);
    expect(frames()).toBe(1);
    vi.advanceTimersByTime(1000);
    expect(frames()).toBe(1);
  });

  it("runs the forest loop through a riverbank pulse window under reduced motion and re-parks", () => {
    mockReducedMotion();
    const frames = trackForestFrames();
    openForest();
    vi.advanceTimersByTime(100);
    expect(frames()).toBe(1);
    fireEvent.click(document.getElementById("forest-dirt")!);
    expect(frames()).toBe(2);
    vi.advanceTimersByTime(1000);
    expect(frames()).toBeGreaterThan(2);
    const afterWindow = frames();
    vi.advanceTimersByTime(1000);
    expect(frames()).toBe(afterWindow);
  });
});

describe("Steam MVP shell — mine prospect lock and identification readout", () => {
  it("locks prospect bare-handed with the workshop reason and dispatches nothing on click", () => {
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Mine" }));
    const prospect = document.getElementById("discover-vein")!;
    expect(prospect).toHaveAttribute("aria-disabled", "true");
    expect(document.getElementById("discover-vein-reason")?.textContent).toBe(
      "Craft a pickaxe first in Production.",
    );
    expect(document.getElementById("identifying-progress")).toBeNull();
    const before = store.getVein().state;
    fireEvent.click(prospect);
    expect(document.getElementById("feedback")?.textContent).toBe("Craft a pickaxe first in Production.");
    expect(store.getVein().state).toBe(before);
  });

  it("unlocks prospect with a crafted pickaxe and shows the 0/10 readout on the walked cell", () => {
    const state = createInitialSteamState(0, steamContent);
    state.inventory["flint"] = d(5);
    state.inventory["wood"] = d(2);
    seedSteam(state, 0);
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Production" }));
    fireEvent.click(document.getElementById("craft-pickaxe-1")!);
    fireEvent.click(screen.getByRole("tab", { name: "Gathering" }));
    fireEvent.click(screen.getByRole("tab", { name: "Mine" }));
    const prospect = document.getElementById("discover-vein")!;
    expect(prospect).toHaveAttribute("aria-disabled", "false");
    expect(document.getElementById("discover-vein-reason")?.textContent).toBe("");
    expect(document.getElementById("identifying-progress")?.textContent).toBe("0 / 10 samples");
    expect(prospect.textContent).toBe("Search for a vein");
    fireEvent.click(prospect);
    expect(prospect.textContent).toBe("Break sample");
    expect(document.getElementById("identifying-progress")?.textContent).toBe("0 / 10 samples");
    fireEvent.click(prospect);
    fireEvent.click(document.getElementById("mine-stone")!);
    expect(document.querySelector("#mine-actions .action-result")?.textContent).toBe("Dug 1 cobblestone.");
    expect(document.getElementById("identifying-progress")?.textContent).toBe("1 / 10 samples");
    for (let i = 1; i < 10; i++) fireEvent.click(prospect);
    expect(prospect.textContent).toBe("Search for a vein");
    expect(document.querySelector("#mine-controls .action-result")?.textContent).toContain("Discovered");
    fireEvent.click(screen.getByRole("tab", { name: "Production" }));
    expect(document.getElementById("feedback")?.textContent).toBe("");
  });
});

describe("Steam MVP shell — mine dig cobblestone row", () => {
  const openMine = (): void => {
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Mine" }));
  };

  const digButton = (): HTMLButtonElement => document.getElementById("mine-stone") as HTMLButtonElement;

  const seedPickaxe = (): void => {
    const state = store.getVein().state;
    saveVeinGame({ ...state, pickaxesOwned: [1] }, 0);
    store.reinitVein(0);
  };

  const mineCanvas = (): HTMLCanvasElement => {
    const canvas = document.querySelector("canvas.vein-field");
    expect(canvas).not.toBeNull();
    return canvas as HTMLCanvasElement;
  };

  const canvasAttributes = (): string[][] => {
    const canvas = mineCanvas();
    const attributes: string[][] = [];
    for (let i = 0; i < canvas.attributes.length; i += 1) {
      const attribute = canvas.attributes.item(i);
      if (attribute !== null) attributes.push([attribute.name, attribute.value]);
    }
    return attributes;
  };

  const sceneInteractiveCount = (): number => {
    const scene = document.querySelector(".scene-surface");
    expect(scene).not.toBeNull();
    return (scene as Element).querySelectorAll("button, a, input, select, textarea, [tabindex]").length;
  };

  it("gates the Dig cobblestone row behind the Flint pickaxe on a fresh profile", () => {
    openMine();
    const actions = document.getElementById("mine-actions");
    expect(actions).not.toBeNull();
    expect(within(actions!).getAllByRole("button")).toHaveLength(1);
    expect(digButton()).toHaveAttribute("aria-disabled", "true");
    expect(digButton()).toHaveAttribute("aria-label", "Dig cobblestone");
    expect(digButton().textContent).toBe("Dig cobblestone");
    expect(document.getElementById("mine-stone-reason")?.textContent).toBe("Requires Flint pickaxe.");
    fireEvent.click(digButton());
    expect(store.getSteam().state?.inventory["cobblestone"]?.toString()).toBe("0");
    expect(document.getElementById("feedback")?.textContent).toBe("Requires Flint pickaxe.");
  });

  it("grants one cobblestone per press with the dug announcement and settles no quest at two digs", () => {
    seedPickaxe();
    openMine();
    expect(digButton()).not.toHaveAttribute("aria-disabled", "true");
    expect(document.getElementById("mine-stone-reason")?.textContent).toBe("+1 Cobblestone per dig");
    expect(store.getSteam().state?.inventory["cobblestone"]?.toString()).toBe("0");
    fireEvent.click(digButton());
    expect(store.getSteam().state?.inventory["cobblestone"]?.toString()).toBe("1");
    expect(document.getElementById("feedback")?.textContent).toContain("Dug 1 cobblestone.");
    fireEvent.click(digButton());
    expect(store.getSteam().state?.inventory["cobblestone"]?.toString()).toBe("2");
    expect(store.getSteam().state?.facts["q-t0-basic-processing"]).toBe(false);
  });

  it("keeps the vein-field scene display-only across digs", () => {
    seedPickaxe();
    openMine();
    const before = canvasAttributes();
    expect(sceneInteractiveCount()).toBe(0);
    fireEvent.click(digButton());
    fireEvent.click(digButton());
    expect(canvasAttributes()).toEqual(before);
    expect(sceneInteractiveCount()).toBe(0);
  });

  it("leaves the forest buttons, the inventory ledger and the mine vein flow unchanged", () => {
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Forest" }));
    const forest = document.getElementById("forest-actions");
    expect(forest).not.toBeNull();
    expect(within(forest!).getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Cut wood",
      "Dig dirt",
      "Dig clay",
      "Collect gravel",
      "Draw water",
    ]);
    fireEvent.click(screen.getByRole("tab", { name: "Inventory" }));
    expect(document.getElementById("inventory-gather")).toBeNull();
    expect(document.getElementById("gather-mine-stone")).toBeNull();
    expect(document.getElementById("stock")).not.toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: "Gathering" }));
    fireEvent.click(screen.getByRole("tab", { name: "Mine" }));
    expect(document.getElementById("discover-vein")).toHaveAttribute("aria-disabled", "true");
    expect(document.getElementById("discover-vein-reason")?.textContent).toBe("Craft a pickaxe first in Production.");
    expect(document.getElementById("mine-block")).toBeNull();
    expect(document.getElementById("vein-counter")?.textContent).toContain("Prospected veins: 0");
  });
});

describe("Steam MVP shell — mine ore list growth invariance", () => {
  const seedIdentifiedVeins = (count: number): void => {
    const state = store.getVein().state;
    const cells = state.cells.map((cell, index) =>
      index < count ? { ...cell, identified: true } : cell,
    );
    saveVeinGame({ ...state, cells }, 0);
    store.reinitVein(0);
  };

  const openMine = (): void => {
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Mine" }));
  };

  const listAttributes = (): string[] => {
    const list = document.getElementById("vein-list");
    expect(list).not.toBeNull();
    return [...(list as HTMLElement).attributes].map((attribute) => attribute.name);
  };

  const rowButtonIds = (): string[] =>
    [...(document.getElementById("vein-list") as HTMLElement).querySelectorAll("button[id^='mine-vein-']")].map(
      (button) => button.id,
    );

  it("renders the fresh profile's empty vein list with no added chrome", () => {
    openMine();
    expect((document.getElementById("vein-list") as HTMLElement).children).toHaveLength(0);
    expect(listAttributes()).toEqual(["id"]);
    expect(document.getElementById("vein-list")).not.toHaveAttribute("style");
  });

  it("renders three identified rows in cell order with the container unchanged", () => {
    seedIdentifiedVeins(3);
    openMine();
    expect(rowButtonIds()).toEqual(["mine-vein-0", "mine-vein-1", "mine-vein-2"]);
    expect(listAttributes()).toEqual(["id"]);
    expect(document.getElementById("vein-list")).not.toHaveAttribute("style");
  });

  it("renders four identified rows in cell order with keyboard scrolling", () => {
    seedIdentifiedVeins(4);
    openMine();
    expect(rowButtonIds()).toEqual(["mine-vein-0", "mine-vein-1", "mine-vein-2", "mine-vein-3"]);
    expect(document.getElementById("vein-list")).toHaveAttribute("tabindex", "0");
  });

  it("keeps ten rows reachable in order while the dig cobblestone row and controls stay outside the list", () => {
    seedIdentifiedVeins(10);
    openMine();
    const expected: string[] = [];
    for (let index = 0; index < 10; index += 1) expected.push(`mine-vein-${index}`);
    expect(rowButtonIds()).toEqual(expected);
    expect(document.getElementById("vein-list")).toHaveAttribute("tabindex", "0");
    const list = document.getElementById("vein-list") as HTMLElement;
    const actions = document.getElementById("mine-actions");
    expect(actions).not.toBeNull();
    expect(within(actions!).getAllByRole("button")).toHaveLength(1);
    expect(list.contains(actions)).toBe(false);
    const controls = document.getElementById("mine-controls");
    expect(controls).not.toBeNull();
    expect(within(controls!).getAllByRole("button")).toHaveLength(1);
    expect(list.contains(controls)).toBe(false);
  });

  it("gates each vein row per layer with the requires and finish-first wording", () => {
    const state = store.getVein().state;
    const cells = state.cells.map((cell, index) => {
      if (index === 1) {
        const remainders = [...cell.remainders] as (typeof state.cells)[number]["remainders"];
        remainders[0] = ZERO;
        return { ...cell, layerIndex: 1, identified: true, discoveredProgress: 10, remainders };
      }
      return index === 0 || index === 2 ? { ...cell, identified: true } : cell;
    });
    saveVeinGame({ ...state, cells, pickaxesOwned: [1] }, 0);
    store.reinitVein(0);
    openMine();
    const rowOf = (index: number): HTMLElement =>
      (document.getElementById(`mine-vein-${index}`) as HTMLElement).closest(
        "article.vein-depth-row",
      ) as HTMLElement;
    const markOf = (index: number, layer: number): HTMLButtonElement =>
      rowOf(index).querySelectorAll(".depth-mark")[layer - 1] as HTMLButtonElement;

    expect(document.getElementById("tool-state")?.textContent).toBe("Flint pickaxe");
    expect(document.getElementById("mine-vein-0")).not.toHaveAttribute("aria-disabled", "true");
    expect(document.getElementById("mine-vein-0-note")?.textContent).toBe("");
    fireEvent.click(markOf(0, 3));
    expect(markOf(0, 1)).toHaveAttribute("aria-current", "true");
    expect(markOf(0, 1)).toHaveAttribute("aria-pressed", "false");
    expect(markOf(0, 3)).toHaveAttribute("aria-pressed", "true");
    expect(markOf(0, 3)).not.toHaveAttribute("aria-current");
    expect(document.getElementById("mine-vein-0")).toHaveAttribute("aria-disabled", "true");
    expect(document.getElementById("mine-vein-0-note")?.textContent).toBe("Finish layer 1 first.");
    fireEvent.click(markOf(0, 3));
    expect(document.getElementById("mine-vein-0-note")?.textContent).toBe("");

    expect(document.getElementById("mine-vein-1")).not.toHaveAttribute("aria-disabled", "true");
    expect(markOf(1, 1)).toHaveAttribute("data-depleted", "true");
    fireEvent.click(markOf(1, 1));
    expect(document.getElementById("mine-vein-1")).toHaveAttribute("aria-disabled", "true");
    expect(document.getElementById("mine-vein-1-note")?.textContent).toBe("Finish layer 2 first.");
    expect(rowOf(1).querySelector("small")?.textContent).toBe("Depleted");
    fireEvent.click(document.getElementById("mine-vein-1")!);
    expect(document.getElementById("feedback")?.textContent).toBe("");

    expect(document.getElementById("mine-vein-2")).toHaveAttribute("aria-disabled", "true");
    expect(document.getElementById("mine-vein-2-note")?.textContent).toBe("Requires a level-2 pickaxe.");
    fireEvent.click(document.getElementById("mine-vein-2")!);
    expect(document.getElementById("mine-vein-2-note")?.textContent).toBe("Requires a level-2 pickaxe.");
    expect(document.getElementById("feedback")?.textContent).toBe("");
    expect(document.body.textContent).not.toContain("Layer depleted.");
    expect(document.body.textContent).not.toContain("You mine");
    expect(document.body.textContent).not.toContain(" · equipped");
  });
});

describe("Steam MVP shell — mine row strike feedback", () => {
  const openMine = (): void => {
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Mine" }));
  };

  const copperGapSeed = (): string => {
    for (let index = 0; index < 1000; index += 1) {
      const seed = `copper-gap-${index}`;
      if (drawLayerMaterial(veinContent, "Copper", 2, createRng(seed)).value === "iron") return seed;
    }
    throw new Error("no copper iron draw seed found");
  };

  const seedStrikeRows = (): void => {
    const state = store.getVein().state;
    const cells = state.cells.map((cell, index) => {
      if (index === 0) {
        const remainders = [...cell.remainders] as (typeof state.cells)[number]["remainders"];
        remainders[0] = ZERO;
        remainders[1] = ZERO;
        return { ...cell, mixId: "Copper", layerIndex: 2, identified: true, discoveredProgress: 10, remainders };
      }
      if (index === 1) return { ...cell, identified: true, discoveredProgress: 10 };
      return cell;
    });
    saveVeinGame({ ...state, cells, pickaxesOwned: [1], rng: createRng(copperGapSeed()) }, 0);
    store.reinitVein(0);
  };

  it("a tool-gap-blocked strike shows the block message in the row and moves no blocks", () => {
    seedStrikeRows();
    openMine();
    expect(document.getElementById("mine-vein-0")).not.toHaveAttribute("aria-disabled", "true");
    const before = store.getVein().state;
    const steamBefore = store.getSteam().state?.inventory;
    fireEvent.click(document.getElementById("mine-vein-0")!);
    expect(document.getElementById("mine-vein-0-note")?.textContent).toBe("Too hard for your pickaxe.");
    expect(document.getElementById("feedback")?.textContent).toBe("Too hard for your pickaxe.");
    expect(document.body.textContent).not.toContain("You mine");
    const after = store.getVein().state;
    expect(after.cells[0].remainders.map(String)).toEqual(before.cells[0].remainders.map(String));
    expect(after.cells[0].layerIndex).toBe(2);
    expect(after.cells[0].identified).toBe(true);
    expect(store.getSteam().state?.inventory).toEqual(steamBefore);
    expect(after.rng).not.toEqual(before.rng);
  });

  it("a successful strike on another row clears the block message and adds no success text", () => {
    seedStrikeRows();
    openMine();
    fireEvent.click(document.getElementById("mine-vein-0")!);
    expect(document.getElementById("mine-vein-0-note")?.textContent).toBe("Too hard for your pickaxe.");
    const before = store.getVein().state;
    fireEvent.click(document.getElementById("mine-vein-1")!);
    expect(document.getElementById("mine-vein-0-note")?.textContent).toBe("");
    expect(document.getElementById("mine-vein-1-note")?.textContent).toBe("");
    expect(document.getElementById("feedback")?.textContent).toBe("");
    expect(document.body.textContent).not.toContain("You mine");
    const after = store.getVein().state;
    expect(after.cells[1].remainders[0].toString()).toBe(before.cells[1].remainders[0].sub(d(1)).toString());
    expect(store.getSteam().state?.inventory["lignite"]?.toString() ?? store.getSteam().state?.inventory["coal"]?.toString()).toBe("1");
    fireEvent.click(screen.getByRole("tab", { name: "Inventory" }));
    expect(screen.getByRole("button", { name: /^(Lignite Coal|Coal), 1$/ })).toHaveTextContent("1");
  });
});

describe("Steam MVP shell — settings popover and reset progress", () => {
  const GAME_KEYS = [SAVE_KEY, STEAM_SAVE_KEY, VEIN_SAVE_KEY, STEAM_BACKUP_KEY];

  const seedProgress = (): void => {
    const state = runSteamWalkthrough(steamContent, 637000);
    saveSteamGame(state, 637000);
    store.reinitSteam(637000);
    const veinState = store.getVein().state;
    const cells = veinState.cells.map((cell, index) => (index < 3 ? { ...cell, identified: true } : cell));
    saveVeinGame({ ...veinState, cells }, 0);
    store.reinitVein(0);
    localStorage.setItem(SAVE_KEY, "coal placeholder");
    localStorage.setItem(STEAM_BACKUP_KEY, "backup placeholder");
  };

  const openSettings = (): void => {
    fireEvent.click(document.getElementById("settings-toggle")!);
  };

  const mouseClickReset = (): void => {
    const reset = document.getElementById("reset-progress")!;
    fireEvent.pointerDown(reset);
    expect(document.getElementById("settings-popover")).not.toHaveAttribute("hidden");
    fireEvent.click(reset);
  };

  const inventoryAllZero = (): boolean =>
    Object.values(store.getSteam().state?.inventory ?? {}).every((qty) => qty.toString() === "0");

  const noDiscoveredVeins = (): boolean => store.getVein().state.cells.every((cell) => !cell.identified);

  const keysAbsent = (): void => {
    GAME_KEYS.forEach((key) => expect(localStorage.getItem(key)).toBeNull());
  };

  it("wipes every key and resets all channels on a single mouse click, persisting the fresh profile across a reload", () => {
    seedProgress();
    render(<SteamMvpScreen />);
    openSettings();
    mouseClickReset();
    expect(document.getElementById("feedback")?.textContent).toBe("Progress reset.");
    expect(document.getElementById("settings-popover")).toHaveAttribute("hidden");
    expect(document.activeElement?.id).toBe("tab-gathering");
    expect(inventoryAllZero()).toBe(true);
    expect(noDiscoveredVeins()).toBe(true);
    expect(store.getVein().state.pickaxesOwned).toEqual([]);
    expect(store.getSteam().storageProblem).toBeNull();
    keysAbsent();
    store.reinitSteam(0);
    store.reinitVein(0);
    expect(inventoryAllZero()).toBe(true);
    expect(noDiscoveredVeins()).toBe(true);
    keysAbsent();
  });

  it("resets identically from any tab because the popover lives in the shared header", () => {
    seedProgress();
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Production" }));
    openSettings();
    mouseClickReset();
    expect(document.getElementById("feedback")?.textContent).toBe("Progress reset.");
    expect(screen.getByRole("tab", { name: "Forest" })).toHaveAttribute("aria-selected", "true");
    expect(document.activeElement?.id).toBe("tab-gathering");
    expect(inventoryAllZero()).toBe(true);
    keysAbsent();
  });

  it("announces the session-only variant when key deletion fails", () => {
    seedProgress();
    render(<SteamMvpScreen />);
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("storage unavailable");
    });
    openSettings();
    mouseClickReset();
    expect(document.getElementById("feedback")?.textContent).toBe(
      "Storage unavailable — reset applies to this session only.",
    );
    expect(document.getElementById("settings-popover")).toHaveAttribute("hidden");
  });

  it("keeps the popover open on an inner pointerdown and closes it on an outside pointerdown with focus back on the toggle", () => {
    render(<SteamMvpScreen />);
    openSettings();
    fireEvent.pointerDown(document.getElementById("export-save")!);
    expect(document.getElementById("settings-popover")).not.toHaveAttribute("hidden");
    fireEvent.pointerDown(document.body);
    expect(document.getElementById("settings-popover")).toHaveAttribute("hidden");
    expect(document.activeElement?.id).toBe("settings-toggle");
  });

  it("closes the popover on Escape", () => {
    render(<SteamMvpScreen />);
    openSettings();
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(document.getElementById("settings-popover")).toHaveAttribute("hidden");
  });

  it("never shows a confirm label across repeated open and close cycles", () => {
    render(<SteamMvpScreen />);
    for (let cycle = 0; cycle < 3; cycle += 1) {
      openSettings();
      expect(document.getElementById("reset-progress")?.textContent).toBe("Reset progress");
      if (cycle % 2 === 0) fireEvent.keyDown(document.body, { key: "Escape" });
      else fireEvent.pointerDown(document.body);
    }
    expect(document.getElementById("settings-popover")).toHaveAttribute("hidden");
  });
});

describe("Steam MVP shell — hand tab", () => {
  const openHand = (): void => {
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Hand" }));
  };

  const held = (resourceId: string): number =>
    Number(store.getSteam().state?.inventory[resourceId]?.toString() ?? "0");

  const feedbackText = (): string => document.getElementById("feedback")?.textContent ?? "";

  it("lists six friendly animals, each with one Hit button", () => {
    openHand();
    const actions = document.getElementById("hand-actions");
    expect(actions).not.toBeNull();
    expect(within(actions!).getAllByRole("heading").map((heading) => heading.textContent)).toEqual([
      "Friendly animals",
    ]);
    expect(
      [...(actions as HTMLElement).querySelectorAll("button[id^='gather-hand-']")].map((button) => button.id),
    ).toEqual([
      "gather-hand-cow",
      "gather-hand-pig",
      "gather-hand-sheep",
      "gather-hand-chicken",
      "gather-hand-slime",
      "gather-hand-bat",
    ]);
    expect(within(actions!).getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Hit",
      "Hit",
      "Hit",
      "Hit",
      "Hit",
      "Hit",
    ]);
  });

  it("keeps every cow hit inside the researched drop ranges and announces the result", () => {
    openHand();
    const cow = document.getElementById("gather-hand-cow")!;
    let gained = 0;
    for (let index = 0; index < 12; index += 1) {
      const beforeBeef = held("rawBeef");
      const beforeLeather = held("leather");
      fireEvent.click(cow);
      const beef = held("rawBeef") - beforeBeef;
      const leather = held("leather") - beforeLeather;
      expect(beef).toBeGreaterThanOrEqual(0);
      expect(beef).toBeLessThanOrEqual(2);
      expect(leather).toBeGreaterThanOrEqual(0);
      expect(leather).toBeLessThanOrEqual(2);
      gained += beef + leather;
      const parts: string[] = [];
      if (beef > 0) parts.push(`+${beef} raw beef`);
      if (leather > 0) parts.push(`+${leather} leather`);
      const expected = parts.length > 0 ? parts.join(" · ") : "The cow wanders off — nothing dropped.";
      expect(feedbackText()).toBe(expected);
      expect(document.querySelector("#hand-actions .action-result")?.textContent).toBe(expected);
    }
    expect(gained).toBeGreaterThan(0);
  });

  it("announces the bat's nothing-drop and keeps the row intact", () => {
    openHand();
    const bat = document.getElementById("gather-hand-bat")!;
    const row = bat.closest(".compact-row") as HTMLElement;
    expect(within(row).getByText("Bat")).toBeInTheDocument();
    expect(row.querySelector(".compact-measure")?.textContent).toBe("No drops");
    fireEvent.click(bat);
    expect(feedbackText()).toBe("The bat flutters by — nothing dropped.");
    expect(held("slimeball")).toBe(0);
    fireEvent.click(bat);
    expect(feedbackText()).toBe("The bat flutters by — nothing dropped.");
    expect(bat.textContent).toBe("Hit");
  });

  it("finds Raw beef through the inventory name filter", () => {
    const state = createInitialSteamState(0, steamContent);
    state.inventory["rawBeef"] = d(3);
    seedSteam(state, 0);
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Inventory" }));
    fireEvent.change(screen.getByRole("searchbox", { name: "Search inventory by name" }), {
      target: { value: "beef" },
    });
    expect(
      [...document.querySelectorAll("#ledger button")].map((button) => button.getAttribute("aria-label")),
    ).toEqual(["Raw beef, 3"]);
  });
});
