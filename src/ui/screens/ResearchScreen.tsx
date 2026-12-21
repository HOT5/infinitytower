/** ResearchScreen — research view (030-research-tree, T011/T029).
 *
 *  Design (T002 gate): mirrors the Furnace screen idioms — header panel-face,
 *  scrollable row stack, status-tinted schematic rail (2px vertical bus) as
 *  the signature element. Research points carry a blueprint-blue accent
 *  (--res); everything else stays on the established Charcoal Forge tokens.
 *  Excalifont carries names + numbers, Space Grotesk carries controls.
 */
import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { ZERO } from "../../lib/decimal";
import { store } from "../../state/store";
import { formatInt } from "../../lib/format";
import { researchNodeViews } from "../../engine/research";
import { miningLevelFromXp } from "../../engine/mining/xp";
const xpLevel = miningLevelFromXp;

export function ResearchScreen() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  // research is seeded by createInitialMiningState + the v18 deserialize;
  // the fallback mirrors FurnaceScreen's defensive default.
  const research = state.mine.research ?? { points: ZERO, researchedNodeIds: [] };
  const bundle = content.tuning.researchConversion;
  const canConvert = state.mine.credits.gte(bundle.creditsCost);
  const views = researchNodeViews(state, content);
  const currentLevel = xpLevel(state.mine.miningXp ?? ZERO);
  const displayName = (id: string) =>
    content.researchNodes.find((n) => n.id === id)?.displayName ?? id;

  return (
    <section className="research-screen" aria-label="Research">
      {/* Header: balance + conversion rate */}
      <div className="research-header panel-face">
        <span className="research-header__label">Research</span>
        <span className="research-header__points">{formatInt(research.points)} RP</span>
        <span className="research-header__level">Mining level {currentLevel}</span>
        <span className="research-header__rate">
          {formatInt(bundle.creditsCost)} cr → {formatInt(bundle.pointsGain)} RP
        </span>
      </div>

      {/* Conversion row (US1); node list lands in US4 (T029) */}
      <div className="research-body">
        <div className="res-panel panel-face">
          <div className="furn-section__head">
            <span className="furn-section__eyebrow eyebrow">Conversion</span>
          </div>
          <div className="res-convert-row">
            <span className="res-convert-row__detail">
              Trade {formatInt(bundle.creditsCost)} credits for {formatInt(bundle.pointsGain)}{" "}
              research points. Nothing converts passively.
            </span>
            <button
              type="button"
              className={`mkt-row__sell res-convert-row__btn${canConvert ? "" : " mkt-row__sell--no"}`}
              onClick={() => store.dispatch({ type: "convertCreditsToResearch" })}
              disabled={!canConvert}
              title={canConvert ? undefined : "Not enough credits"}
              aria-label={
                canConvert
                  ? `Convert ${formatInt(bundle.creditsCost)} credits to ${formatInt(bundle.pointsGain)} research points`
                  : `Not enough credits — need ${formatInt(bundle.creditsCost)}`
              }
            >
              {canConvert
                ? `Convert — ${formatInt(bundle.creditsCost)} cr → ${formatInt(bundle.pointsGain)} RP`
                : `Need ${formatInt(bundle.creditsCost.sub(state.mine.credits))} more cr`}
            </button>
          </div>
        </div>

        {/* Research tree (US4): the whole tree at a glance, authored order.
            Status + missing prereqs visible without extra clicks (SC-005). */}
        <div className="res-panel panel-face">
          <div className="furn-section__head">
            <span className="furn-section__eyebrow eyebrow">Research tree</span>
          </div>
          {views.map(({ node, status, missingPrereqIds, requiredLevel, levelBlocked }) => {
            const affordable = research.points.gte(node.cost);
            return (
              <div
                key={node.id}
                className={`res-node-row res-node-row--${status}${levelBlocked ? " res-node-row--level-blocked" : ""}`}
              >
                <div>
                  <span className="res-node-row__name">{node.displayName}</span>
                  <span className="res-node-row__detail">{node.description}</span>
                  {status === "locked" && missingPrereqIds.length > 0 && (
                    <span className="res-node-row__prereq">
                      Needs: {missingPrereqIds.map(displayName).join(", ")}
                    </span>
                  )}
                  {levelBlocked && requiredLevel !== null && (
                    <span className="res-node-row__gate" role="status">
                      Requires Mining level {requiredLevel} — you are {currentLevel}
                    </span>
                  )}
                </div>
                <span className="res-node-row__cost">{formatInt(node.cost)} RP</span>
                <div className="res-node-row__action">
                  {status === "researched" ? (
                    <span className="res-node-row__badge res-node-row__badge--researched">
                      Researched
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        className={`mkt-row__sell res-node-row__btn${
                          status === "available" && affordable && !levelBlocked ? "" : " mkt-row__sell--no"
                        }`}
                        onClick={() => store.dispatch({ type: "buyResearchNode", nodeId: node.id })}
                        disabled={status !== "available" || !affordable || levelBlocked}
                        title={
                          levelBlocked && requiredLevel !== null
                            ? `Requires Mining level ${requiredLevel} — you are ${currentLevel}`
                            : status === "locked"
                              ? "Locked — research the prerequisites first"
                              : !affordable
                                ? "Not enough research points"
                                : undefined
                        }
                        aria-label={`Research ${node.displayName} for ${formatInt(node.cost)} research points`}
                      >
                        Buy
                      </button>
                      <span className={`res-node-row__badge res-node-row__badge--${status}`}>
                        {status === "available" ? "Available" : "Locked"}
                      </span>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}