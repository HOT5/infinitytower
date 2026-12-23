import { useRef, useState } from "react";
import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { Decimal, ZERO } from "../../lib/decimal";
import { selectActiveMineOreRows, selectRefreshQuote, selectShaftSelectorItems, store } from "../../state/store";
import { CoalResearchPanel } from "../components/CoalResearchPanel";
import { OpsColumn } from "../components/OpsColumn";
import { PowerPanel } from "../components/PowerPanel";
import { SwingButton, type FloatItem } from "../components/SwingButton";
import { VeinPanel } from "../components/VeinPanel";
import { VillagePanel } from "../components/VillagePanel";
import { xpProgress } from "../../engine/mining/xp";
import { formatInt } from "../../lib/format";

function firstSite(activeShaftId: string) {
  const shaft = content.mines.find((m) => m.id === activeShaftId);
  if (!shaft || shaft.sites.length === 0) throw new Error(`active shaft "${activeShaftId}" has no sites`);
  return shaft.sites[0];
}

// 043 (F-14): first-run hint dismissal — a UI-local flag bound to the mine's
// RNG seed (research R2): the stored value is the seed at dismiss time. The
// hint renders iff the stored value ≠ the current seed, or is absent/corrupt
// (fail-open toward onboarding). Reset re-seeds a fresh starter mine, so the
// hint returns by construction — no cleanup hooks. Never rides in the save
// payload (schema stays v19); the viewport lib's try/catch idiom guards both
// sides (private mode / quota can throw).
const HINT_FLAG_KEY = "infinity-tower/mine-hint-dismissed";

function readHintFlag(): string | null {
  try {
    return localStorage.getItem(HINT_FLAG_KEY);
  } catch {
    return null;
  }
}

interface YieldFloat {
  items: FloatItem[];
  key: number;
}

export function MineScreen() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const shaftItems = selectShaftSelectorItems(state);
  const activeShaftId = state.mine.activeShaftId;
  const siteDef = firstSite(activeShaftId);
  const shaftDef = content.mines.find((m) => m.id === activeShaftId);
  const site = state.mine.sites[siteDef.id];
  const nodeType = content.nodeTypes.find((n) => n.id === siteDef.nodeTypeId);
  if (!nodeType || !shaftDef) throw new Error("missing shaft content");

  const oreRows = selectActiveMineOreRows(state);
  const refreshQuote = selectRefreshQuote(state);
  // 043 (F-08): the disabled sub-label mirrors the existing selector reason —
  // one shared string feeds the visible label + aria-label so they agree.
  // ready/unknown-mine fall through to today's cost display (null).
  const refreshReasonCopy =
    refreshQuote.reason === "not-depleted"
      ? "Vein healthy"
      : refreshQuote.reason === "insufficient-funds"
        ? `Need ${formatInt(refreshQuote.cost.sub(state.mine.credits))} cr`
        : null;

  // 043 (F-14): hint visibility = the stored flag vs the CURRENT seed, read
  // at render; dismiss writes the flag once and mirrors it into local state
  // so the row disappears without a store dispatch. A reset/import brings a
  // different seed → the hint returns by construction.
  const seed = state.rng.seed;
  const [dismissedSeed, setDismissedSeed] = useState<string | null>(() => readHintFlag());
  const showHint = dismissedSeed !== seed;
  const dismissHint = () => {
    setDismissedSeed(seed);
    try {
      localStorage.setItem(HINT_FLAG_KEY, seed);
    } catch {
      /* storage unavailable — the hint may re-show next visit (fail-open) */
    }
  };

  // 062 (T002 gate decision 4): the hint copy now describes the coal-era
  // loop — the flat tap no longer breaks blocks. Values read
  // tuning.tapYield (no literals — Principle II); the dismiss mechanism
  // (043 F-14) is unchanged.
  const tapOre = content.oreTypes.find((o) => o.id === content.tuning.tapYield.oreId);
  const tapName = tapOre?.displayName ?? content.tuning.tapYield.oreId;

  const bp = site.blockProgress;
  const blockOre = bp ? (content.oreTypes.find((o) => o.id === bp.oreId) ?? null) : null;
  const hitsRequired = blockOre ? blockOre.densityTier * content.tuning.hitsPerDensityTier : 0;
  const hitsLanded = bp?.hitsLanded ?? 0;
  const equippedPickaxe = content.pickaxes.find((p) => p.id === state.mine.equippedPickaxeId);
  // 037 (R2/T004): pass the equipped tier + live durability — the existing
  // `?? durabilityMax` fallback idiom for missing pickaxeDurability entries.
  const equippedDurability = equippedPickaxe
    ? state.mine.pickaxeDurability?.[equippedPickaxe.id] ?? equippedPickaxe.durabilityMax
    : undefined;

  const prevInvRef = useRef<Record<string, Decimal>>(state.mine.inventory);
  const floatRef = useRef<YieldFloat>({ items: [], key: 0 });
  const gained: FloatItem[] = [];
  for (const ore of content.oreTypes) {
    const before = prevInvRef.current[ore.id] ?? ZERO;
    const now = state.mine.inventory[ore.id] ?? ZERO;
    if (now.gt(before)) gained.push({ oreId: ore.id, name: ore.displayName, value: now.sub(before) });
  }
  if (gained.length > 0) {
    floatRef.current = { items: gained, key: floatRef.current.key + 1 };
  }
  prevInvRef.current = state.mine.inventory;

  // 036 (research R6/R8): the mining level is DERIVED from persisted XP —
  // never stored. The level-up toast diffs the derived level against a ref
  // (the prevInvRef pattern above): ONE toast per GAIN regardless of levels
  // crossed, naming the NEW level. No engine state, no timers, no store
  // changes — transient UI state keyed by a counter, like floatRef.
  const xp = xpProgress(state.mine.miningXp ?? ZERO);
  const prevLevelRef = useRef(xp.level);
  const levelToastRef = useRef<{ level: number; key: number } | null>(null);
  if (xp.level > prevLevelRef.current) {
    levelToastRef.current = { level: xp.level, key: (levelToastRef.current?.key ?? 0) + 1 };
  }
  prevLevelRef.current = xp.level;

  return (
    <div className="mine-screen">
      {/* 036: one-shot level-up toast — top-center overlay (R8) */}
      {levelToastRef.current && (
        <div key={levelToastRef.current.key} className="mine-level-toast" aria-live="polite">
          Mining Level {levelToastRef.current.level}
        </div>
      )}
      {/* Left: shaft list (057: level lives in the top bar, prestige on its
          own screen — Mine is for digging) */}
      <div className="mine-screen__shaft-col">
        <section className="shaft-selector" aria-label="Shaft selector">
          <span className="eyebrow shaft-selector__head">Shafts</span>
          <ul className="shaft-selector__list">
            {shaftItems.map((shaft) => (
              <li key={shaft.id}>
                <button
                  type="button"
                  className={`shaft-selector__item${activeShaftId === shaft.id ? " shaft-selector__item--active" : ""}`}
                  disabled={shaft.locked}
                  onClick={() => store.dispatch({ type: "setActiveShaft", shaftId: shaft.id })}
                >
                  <span className="shaft-selector__name">{shaft.displayName}</span>
                  <span className="shaft-selector__meta">
                    {shaft.locked
                      ? shaft.unlockHint ?? "Locked"
                      : `${shaft.richnessTier} · ${shaft.dominantOreIds.map((id) => content.oreTypes.find((o) => o.id === id)?.displayName ?? id).join(", ")}`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Middle: vein panel above the action row */}
      <div className="mine-screen__top">
        <VeinPanel
          remaining={site.remaining}
          regenCount={site.regenCount}
          nodeType={nodeType}
          oreTypes={content.oreTypes}
          shaftName={shaftDef.displayName}
          richnessTier={shaftDef.summary.richnessTier}
          oreRows={oreRows}
          hitsLanded={hitsLanded}
          hitsRequired={hitsRequired}
          blockOreName={blockOre?.displayName ?? null}
          blockOreId={blockOre?.id ?? null}
          equippedPickaxe={equippedPickaxe ?? null}
          equippedDurability={equippedDurability}
        />
      </div>
      <OpsColumn />
      {/* Action row: first-run hint (043 F-14) + 062 power strip + MINE + Resurvey */}
      <div className="mine-screen__bottom">
        {showHint && (
          <p className="ops-hint mine-hint">
            Tap Mine to get {tapName} — each tap: +{formatInt(content.tuning.tapYield.qty)}. Generators burn it to make power.
            <button type="button" onClick={dismissHint}>
              Got it
            </button>
          </p>
        )}
        <VillagePanel />
        <CoalResearchPanel />
        <PowerPanel />
        <SwingButton
          // 062 (T002 gate): the tap NEVER gates — vein depletion and backpack
          // headroom no longer block it (FR-001/FR-012), so `full` is omitted
          // and `depleted` is pinned false; the Mine button is always live.
          depleted={false}
          floats={floatRef.current.items}
          floatKey={floatRef.current.key}
          onSwing={() => store.dispatch({ type: "swing" })}
          hitsLanded={hitsLanded}
          hitsRequired={hitsRequired}
          blockOreName={blockOre?.displayName ?? null}
          blockOreId={blockOre?.id ?? null}
        />
        {/* 043 (F-14): title fallback for the jargon control — mirrors the
            aria-label + sub-label semantics (research R3, gate decision). */}
        <button
          type="button"
          className={`mine-refresh mine-refresh--${refreshQuote.reason}`}
          onClick={() => store.dispatch({ type: "refreshMine" })}
          disabled={!refreshQuote.canRefresh}
          title="Regenerate the vein — a fresh ore lay to swing at. Available once the vein is depleted; the label shows the current reason or cost."
          aria-label={refreshReasonCopy ? `Resurvey mine: ${refreshReasonCopy}` : "Resurvey mine"}
        >
          <strong>Resurvey</strong>
          <span>
            {refreshReasonCopy ?? (refreshQuote.cost.eq(0) ? "Free" : `${formatInt(refreshQuote.cost)} cr`)}
          </span>
        </button>
      </div>
    </div>
  );
}
