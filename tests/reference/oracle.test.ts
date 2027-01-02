import { describe, expect, it } from "vitest";
import goldenJson from "./golden/records.json";
import { steamContent } from "../../src/content/steam";
import {
  catalogRevision,
  diffRecords,
  handSeedTrace,
  legacyTrace,
  replayTrace,
  shippedReplayer,
  walkthroughTrace,
  type SteamReplayer,
  type TraceCapture,
} from "./harness";

interface GoldenFile {
  catalogRevision: string;
  traces: Record<string, TraceCapture[]>;
}

const golden = goldenJson as unknown as GoldenFile;

function expectMatchesGolden(captures: TraceCapture[], traceId: string): void {
  const expected = golden.traces[traceId];
  expect(expected, `golden records for ${traceId}`).toBeDefined();
  if (expected === undefined) return;
  expect(captures.map((capture) => capture.label)).toEqual(
    expected.map((capture) => capture.label),
  );
  for (const [index, capture] of captures.entries()) {
    expect(diffRecords(expected[index].record, capture.record), `${traceId}/${capture.label}`).toEqual([]);
  }
}

describe("reference oracle", () => {
  it("pins the catalog revision the golden records were captured against", () => {
    expect(catalogRevision(steamContent)).toBe(golden.catalogRevision);
  });

  it("replays the steam walkthrough to the captured expected outputs", () => {
    expectMatchesGolden(replayTrace(shippedReplayer, walkthroughTrace()), "steam-walkthrough");
  });

  it("captures the hand-drop seed and rng stream explicitly and deterministically", () => {
    const captures = replayTrace(shippedReplayer, handSeedTrace());
    expectMatchesGolden(captures, "hand-seed");
    const final = captures[captures.length - 1].record;
    expect(final.rngSeed).toBe("steam-0");
    expect(final.rngCounter).toBeGreaterThan(0);
    const repeat = replayTrace(shippedReplayer, handSeedTrace());
    expect(JSON.stringify(repeat)).toBe(JSON.stringify(captures));
  });

  it("preserves the migrated v21 rng streams through legacy settlement", () => {
    const captures = replayTrace(shippedReplayer, legacyTrace());
    expectMatchesGolden(captures, "legacy-v21");
    const initial = captures[0].record;
    expect(initial.rngSeed).toBe("steam-61000");
    expect(initial.rngCounter).toBe(0);
    expect(initial.legacyRngSeed).toBe("v21-fixture");
    expect(initial.legacyRngCounter).toBe(7);
    const final = captures[captures.length - 1].record;
    expect(final.legacyRngCounter).toBe(7);
    expect(final.cursorMs).toBe(65000);
  });

  it("flags a divergent candidate engine against the same golden trace", () => {
    const lagging: SteamReplayer = {
      ...shippedReplayer,
      advance(state, _nowMs, content) {
        return shippedReplayer.advance(state, state.cursorMs, content);
      },
    };
    const captures = replayTrace(lagging, legacyTrace());
    const expected = golden.traces["legacy-v21"];
    expect(expected).toBeDefined();
    if (expected === undefined) return;
    const diffs = captures.flatMap((capture, index) =>
      diffRecords(expected[index].record, capture.record),
    );
    expect(diffs.length).toBeGreaterThan(0);
    expect(diffs.some((diff) => diff.startsWith("cursorMs"))).toBe(true);
  });
});