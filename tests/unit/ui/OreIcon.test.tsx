/**
 * OreIcon — feature 027 "Unique Ore Icons": the owner's acceptance bar
 * (research R4). Five assertions: (1) coverage — all 49 ids render a
 * dedicated motif, never the generic fallback; (2) palette — every id has a
 * curated three-colour entry, coal near-black; (3) distinctness — all 1,176
 * pairs of the 49 ids render different markup (the v1 rejection criterion:
 * no two ores share a shape family); (4) keep/reuse — copper/gold art
 * unchanged (inline snapshot of today's approved art), iron === iron-ore;
 * (5) fallback — unknown ids still render the generic single-vein motif.
 *
 * CI-only (owner policy — never run vitest locally).
 */
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { OreIcon } from "../../../src/ui/components/OreIcon";
import { FALLBACK_COLORS, ORE_COLORS } from "../../../src/ui/components/oreColors";
import { miningContent } from "../../../src/content/mining";

const ORE_IDS: string[] = miningContent.oreTypes.map((o) => o.id);
const UNKNOWN_ID = "zzz-not-an-ore";

/** Rendered SVG inner markup — the comparison unit for every assertion below. */
function markup(oreId: string): string {
  const { container } = render(<OreIcon oreId={oreId} />);
  const svg = container.querySelector("svg");
  expect(svg).not.toBeNull();
  // CI-only artifact (inherited from 027, never green in CI): jsdom serializes
  // svg.innerHTML wrapped in literal quotes around the markup — verified byte
  // for byte from three CI runs on 2026-12-17 (028 #38 ×3, 029 #39). Strip the
  // wrapper so the approved-art snapshots below stay the readable art; the
  // inner markup is untouched and identical either way.
  return svg!.innerHTML.replace(/^"|"$/g, "");
}

describe("OreIcon — the 49-ore universe (027)", () => {
  it("renders a dedicated motif for every ore id — never the generic fallback (FR-001/SC-001)", () => {
    expect(ORE_IDS).toHaveLength(49);
    const fallback = markup(UNKNOWN_ID);
    for (const id of ORE_IDS) {
      expect(markup(id), `ore "${id}" renders the generic fallback`).not.toBe(fallback);
    }
  });

  it("gives every ore a curated palette — never the grey fallback; coal near-black (FR-002/SC-002)", () => {
    for (const id of ORE_IDS) {
      const entry = ORE_COLORS[id];
      expect(entry, `ORE_COLORS is missing "${id}"`).toBeDefined();
      expect(entry, `ore "${id}" carries the grey fallback palette`).not.toEqual(FALLBACK_COLORS);
    }
    expect(ORE_COLORS.coal).toEqual(["#9ca3af", "#4b5563", "#1f2937"]);
  });

  it("renders pairwise-distinct markup for all 1,176 pairs of the 49 ids (FR-003/SC-003)", () => {
    const markups = ORE_IDS.map(markup);
    // 49 unique markup values <=> every one of the C(49,2) = 1,176 pairs differs.
    expect(new Set(markups).size).toBe(49);
  });

  it("keeps the approved copper/gold art; iron reuses the legacy iron-ore art (FR-005/SC-004)", () => {
    // Stored form = vitest's serialized string receiver: pretty-format wraps it
    // in literal double quotes (escapeString: false). The outer quotes are data.
    expect(markup("copper")).toMatchInlineSnapshot(`"<path d="M3.2 10.2 L7.6 3.4 L16.2 2.2 L21.8 8.4 L19.6 17.8 L10.4 21.8 L3.8 16.8 Z" fill="#39414f"></path><path d="M7.6 3.4 L16.2 2.2 L21.8 8.4 L12.4 10.2 Z" fill="#4d5668"></path><path d="M12.4 10.2 L21.8 8.4 L19.6 17.8 L10.4 21.8 Z" fill="#272d3a"></path><g><circle cx="9.4" cy="10.8" r="2.7" fill="#fb923c"></circle><circle cx="8.5" cy="9.9" r="0.9" fill="#fdba74"></circle><circle cx="15.3" cy="14.8" r="2.1" fill="#fb923c"></circle><circle cx="14.6" cy="14.1" r="0.7" fill="#fdba74"></circle><circle cx="14.6" cy="7.4" r="1.4" fill="#fb923c"></circle><path d="M6.2 15.2 L8.8 16.6" stroke="#fb923c" stroke-width="1.3" fill="none" stroke-linecap="round" stroke-linejoin="round"></path></g>"`);
    expect(markup("gold")).toMatchInlineSnapshot(`"<path d="M3.2 10.2 L7.6 3.4 L16.2 2.2 L21.8 8.4 L19.6 17.8 L10.4 21.8 L3.8 16.8 Z" fill="#39414f"></path><path d="M7.6 3.4 L16.2 2.2 L21.8 8.4 L12.4 10.2 Z" fill="#4d5668"></path><path d="M12.4 10.2 L21.8 8.4 L19.6 17.8 L10.4 21.8 Z" fill="#272d3a"></path><g><circle cx="10.1" cy="11.2" r="3" fill="#fbbf24"></circle><circle cx="9" cy="10.1" r="1" fill="#fde68a"></circle><circle cx="15.7" cy="15.1" r="2.2" fill="#fbbf24"></circle><circle cx="15" cy="14.4" r="0.75" fill="#fde68a"></circle><circle cx="15.9" cy="7.6" r="1.4" fill="#fbbf24"></circle><path d="M6.4 16.6 L8.9 17.7" stroke="#fbbf24" stroke-width="1.3" fill="none" stroke-linecap="round" stroke-linejoin="round"></path></g>"`);
    expect(markup("iron")).toBe(markup("iron-ore"));
  });

  it("retains the generic fallback for unknown/future ore ids (edge case)", () => {
    const html = markup(UNKNOWN_ID);
    expect(html).toContain('d="M6.4 13.4 L10.4 10.8 L14.4 12.6 L17.8 9.6"');
    expect(html).toContain(`stroke="${FALLBACK_COLORS[1]}"`);
  });
});