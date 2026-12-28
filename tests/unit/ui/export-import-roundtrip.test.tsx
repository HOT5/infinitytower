import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { steamContent } from "../../../src/content/steam";
import { STEAM_SAVE_KEY, STEAM_SAVE_VERSION } from "../../../src/engine/save/schema";
import { saveSteamGame } from "../../../src/engine/save/storage";
import { store } from "../../../src/state/store";
import { SteamMvpScreen } from "../../../src/ui/screens/SteamMvpScreen";
import { runSteamWalkthrough, snapshotState } from "../steam/fixtures";

const originalCreateObjectURL = URL.createObjectURL;
const originalRevokeObjectURL = URL.revokeObjectURL;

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
  URL.createObjectURL = originalCreateObjectURL;
  URL.revokeObjectURL = originalRevokeObjectURL;
});

function seedProgressedSave(): void {
  const state = runSteamWalkthrough(steamContent, 637000);
  saveSteamGame(state, 637000);
  store.reinitSteam(637000);
  vi.setSystemTime(637000);
}

function openSettings(): void {
  fireEvent.click(document.getElementById("settings-toggle")!);
}

function readBlob(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

async function captureExports(run: () => void): Promise<string[]> {
  const blobs: Blob[] = [];
  URL.createObjectURL = vi.fn((blob: Blob) => {
    blobs.push(blob);
    return "blob:export-capture";
  });
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  run();
  return Promise.all(blobs.map(readBlob));
}

function feedImportFile(text: string): void {
  const input = document.getElementById("import-save") as HTMLInputElement;
  Object.defineProperty(input, "files", {
    value: [new File([text], "steam-save-v23.json", { type: "application/json" })],
    configurable: true,
  });
  fireEvent.change(input);
}

function feedbackText(): string {
  return document.getElementById("feedback")?.textContent ?? "";
}

describe("export/import round-trip", () => {
  it("round-trips a progressed save: export downloads base64 that import consumes, with identical gameplay state", async () => {
    seedProgressedSave();
    render(<SteamMvpScreen />);
    openSettings();
    const before = snapshotState(store.getSteam().state!);
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const [captured] = await captureExports(() => {
      fireEvent.click(document.getElementById("export-save")!);
    });
    expect(captured).toBeDefined();
    expect(captured!.startsWith("{")).toBe(false);
    const envelope: unknown = JSON.parse(decodeURIComponent(escape(atob(captured!))));
    expect((envelope as { version: number }).version).toBe(STEAM_SAVE_VERSION);
    feedImportFile(captured!);
    await waitFor(() => expect(feedbackText()).toBe("Save imported."));
    expect(snapshotState(store.getSteam().state!)).toBe(before);
    expect(errorSpy).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("round-trips a fresh save: export then import succeeds with empty progress", async () => {
    render(<SteamMvpScreen />);
    openSettings();
    const before = snapshotState(store.getSteam().state!);
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const [captured] = await captureExports(() => {
      fireEvent.click(document.getElementById("export-save")!);
    });
    feedImportFile(captured!);
    await waitFor(() => expect(feedbackText()).toBe("Save imported."));
    expect(snapshotState(store.getSteam().state!)).toBe(before);
    expect(errorSpy).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("rejects a non-save text file with a reason and preserves the active save slot", async () => {
    seedProgressedSave();
    render(<SteamMvpScreen />);
    openSettings();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const before = localStorage.getItem(STEAM_SAVE_KEY);
    const beforeState = snapshotState(store.getSteam().state!);
    feedImportFile("### not a save file ###");
    await waitFor(() => expect(feedbackText()).toBe("invalid save text"));
    expect(localStorage.getItem(STEAM_SAVE_KEY)).toBe(before);
    expect(snapshotState(store.getSteam().state!)).toBe(beforeState);
  });

  it("rejects a valid-JSON file that is not a save envelope and preserves the active save slot", async () => {
    seedProgressedSave();
    render(<SteamMvpScreen />);
    openSettings();
    const before = localStorage.getItem(STEAM_SAVE_KEY);
    const beforeState = snapshotState(store.getSteam().state!);
    feedImportFile(btoa(JSON.stringify({ hello: "world" })));
    await waitFor(() => {
      const text = feedbackText();
      expect(text).not.toBe("");
      expect(text).not.toBe("Save imported.");
    });
    expect(localStorage.getItem(STEAM_SAVE_KEY)).toBe(before);
    expect(snapshotState(store.getSteam().state!)).toBe(beforeState);
  });
});