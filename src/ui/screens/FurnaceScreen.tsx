/** FurnaceScreen — smelting view (029-smelting T012/T018/T022).
 *
 *  Design (T002 gate): mirrors the Market screen idioms — header panel-face,
 *  scrollable row stack, gold→ember sell footer. The ember→gold melt bar is
 *  the signature element. Excalifont carries names + numbers, Space Grotesk
 *  carries controls and body copy.
 */
import { useEffect, useState } from "react";
import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { ZERO } from "../../lib/decimal";
import { formatDecimal, formatInt } from "../../lib/format";
import { store } from "../../state/store";
import {
  furnaceLevelDef,
  furnaceSpeedFactor,
  isComplete,
  progressFraction,
  remainingMs,
} from "../../engine/furnace";
import { researchUnlockState } from "../../engine/research";
import { formatCountdown } from "../components/MarketPanel";
import { OreIcon } from "../components/OreIcon";

/** rAF clock for progress + remaining time — same pattern as MarketPanel:
 *  the store tick credits batches, but smooth bars need a local render clock. */
function useNowMs(): number {
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      setNowMs(Date.now());
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return nowMs;
}

export function FurnaceScreen() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const nowMs = useNowMs();

  const furnace = state.mine.furnace ?? { level: 0, queue: [] };
  const bars = state.mine.bars ?? {};
  const level = furnace.level;
  const cur = furnaceLevelDef(content, level);
  const next = level + 1 < content.furnaceLevels.length ? content.furnaceLevels[level + 1] : null;
  const capacityFull = furnace.queue.length >= cur.queueCapacity;

  // Sell-all total: Σ bar balances × flat sell price (fixed price — no market).
  let sellTotal = ZERO;
  const heldRows = content.bars
    .map((bar) => ({ bar, bal: bars[bar.id] ?? ZERO }))
    .filter((row) => row.bal.gt(0));
  for (const { bar, bal } of heldRows) {
    sellTotal = sellTotal.add(bal.mul(bar.sellPrice));
  }

  const canUpgrade = next !== null && state.mine.credits.gte(next.upgradeCost);

  return (
    <section className="furnace-screen" aria-label="Furnace">
      {/* Header: current tier + effects + upgrade */}
      <div className="furnace-header panel-face">
        <span className="furnace-header__label">Furnace</span>
        <span className="furnace-header__level">{cur.displayName}</span>
        <span className="furnace-header__effects">
          {cur.queueCapacity} batch slot{cur.queueCapacity === 1 ? "" : "s"} ·{" "}
          {formatDecimal(cur.speedFactor, 2)}× smelt time
        </span>
        {next ? (
          <button
            type="button"
            className={`mkt-row__sell furnace-upgrade${canUpgrade ? "" : " mkt-row__sell--no"}`}
            onClick={() => store.dispatch({ type: "upgradeFurnace" })}
            disabled={!canUpgrade}
            aria-label={`Upgrade to ${next.displayName}`}
          >
            {canUpgrade
              ? `Upgrade → ${next.displayName} · ${formatInt(next.upgradeCost)} cr`
              : `Next: ${next.displayName} · need ${formatInt(next.upgradeCost.sub(state.mine.credits))} more cr`}
          </button>
        ) : (
          <span className="furnace-header__max">Max tier reached</span>
        )}
      </div>

      {/* Scrollable stack: queue → recipes → bars */}
      <div className="furnace-body">
        {/* Queue */}
        <div className="furn-panel panel-face">
          <div className="furn-section__head">
            <span className="furn-section__eyebrow eyebrow">Queue</span>
            <span className="furn-chip">
              {furnace.queue.length}/{cur.queueCapacity}
            </span>
          </div>
          {furnace.queue.length === 0 && (
            <p className="furn-empty">Nothing smelting — queue a recipe below.</p>
          )}
          {furnace.queue.map((batch) => {
            const recipe = content.smeltRecipes.find((r) => r.id === batch.recipeId);
            if (!recipe) return null;
            const bar = content.bars.find((b) => b.id === recipe.outputBarId);
            const pending = batch.startMs === 0;
            const done = isComplete(batch, nowMs);
            return (
              <div key={batch.uid} className="furn-queue-row">
                <div className="furn-queue-row__meta">
                  <span className="furn-queue-row__name">
                    {formatInt(recipe.inputQty)} {oreName(recipe.inputOreId)} → {formatInt(recipe.outputQty)}{" "}
                    {bar?.displayName ?? recipe.outputBarId}
                  </span>
                  <span
                    className={`furn-queue-row__status${pending ? " furn-queue-row__status--wait" : ""}`}
                  >
                    {pending ? "Waiting for a slot" : done ? "Finishing…" : "Smelting"}
                  </span>
                </div>
                {!pending && (
                  <div
                    className="bar furn-queue-row__progress"
                    role="progressbar"
                    aria-valuenow={Math.round(progressFraction(batch, nowMs) * 100)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${recipe.displayName} progress`}
                  >
                    <span
                      className="bar-fill"
                      style={{ width: `${progressFraction(batch, nowMs) * 100}%` }}
                    />
                  </div>
                )}
                <span className="furn-queue-row__time">
                  {pending ? "—" : formatCountdown(remainingMs(batch, nowMs))}
                </span>
              </div>
            );
          })}
        </div>

        {/* Recipes */}
        <div className="furn-panel panel-face">
          <div className="furn-section__head">
            <span className="furn-section__eyebrow eyebrow">Recipes</span>
          </div>
          {content.smeltRecipes
            .filter(
              // 030 (R6): a research-locked recipe is not advertised until its
              // unlock node is researched; ungated/unlocked rows behave as before.
              (recipe) =>
                researchUnlockState(
                  content,
                  state.mine.research?.researchedNodeIds ?? [],
                  "unlockRecipe",
                  recipe.id,
                ) !== "locked",
            )
            .map((recipe) => {
            const ore = content.oreTypes.find((o) => o.id === recipe.inputOreId);
            const bar = content.bars.find((b) => b.id === recipe.outputBarId);
            const held = state.mine.inventory[recipe.inputOreId] ?? ZERO;
            const short = held.lt(recipe.inputQty);
            const durationMs = Math.round(
              recipe.durationMs * furnaceSpeedFactor(content, level).toNumber(),
            );
            const reason = capacityFull
              ? "Queue full"
              : short
                ? `Need ${formatInt(recipe.inputQty.sub(held))} more ${ore?.displayName ?? ""}`
                : "";
            const enabled = reason === "";
            return (
              <div key={recipe.id} className="furn-recipe-row">
                <div className="furn-recipe-row__who">
                  <OreIcon oreId={recipe.inputOreId} size={40} />
                  <div>
                    <span className="furn-recipe-row__name">{recipe.displayName}</span>
                    <span className="furn-recipe-row__detail">
                      {formatInt(recipe.inputQty)} {ore?.displayName} → {formatInt(recipe.outputQty)}{" "}
                      {bar?.displayName}
                    </span>
                  </div>
                </div>
                <span className="furn-recipe-row__duration">{formatCountdown(durationMs)}</span>
                <span className="furn-recipe-row__held">
                  {formatInt(held)} held · {formatInt(recipe.inputQty)} needed
                </span>
                <button
                  type="button"
                  className={`mkt-row__sell furn-recipe-row__queue${enabled ? "" : " mkt-row__sell--no"}`}
                  onClick={() => store.dispatch({ type: "queueBatch", recipeId: recipe.id })}
                  disabled={!enabled}
                  title={reason || undefined}
                  aria-label={reason ? `${recipe.displayName}: ${reason}` : `Queue ${recipe.displayName}`}
                >
                  {enabled ? "Queue" : reason}
                </button>
              </div>
            );
          })}
        </div>

        {/* Bars */}
        <div className="furn-panel panel-face">
          <div className="furn-section__head">
            <span className="furn-section__eyebrow eyebrow">Bars</span>
          </div>
          {heldRows.length === 0 && (
            <p className="furn-empty">No bars held — smelted metal sells above raw ore.</p>
          )}
          {heldRows.map(({ bar, bal }) => (
            <div key={bar.id} className="furn-bars-row">
              <span className="furn-bars-row__name">{bar.displayName}</span>
              <span className="furn-bars-row__bal">{formatInt(bal)}</span>
              <span className="furn-bars-row__value">{formatInt(bal.mul(bar.sellPrice))} cr</span>
            </div>
          ))}
        </div>
      </div>

      {/* Sell footer */}
      <button
        type="button"
        className="furn-sellall"
        onClick={() => store.dispatch({ type: "sellBars" })}
        disabled={sellTotal.lte(0)}
        aria-label="Sell all bars"
      >
        {sellTotal.gt(0) ? `Sell all bars · +${formatInt(sellTotal)} cr` : "Sell all bars"}
      </button>
    </section>
  );
}

/** Content-validated lookup (validateMiningContent guarantees the refs). */
function oreName(oreId: string): string {
  return content.oreTypes.find((o) => o.id === oreId)?.displayName ?? oreId;
}