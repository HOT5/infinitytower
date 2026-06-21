/**
 * Inventory — ore + credits tally + the SELL ALL button (design-notes.md §4.3).
 *
 * Stateless: store binding lives in `<MineScreen>`. The Sell All subtitle
 * shows a live preview of the credits about to be received (ore × sellPrice)
 * so the player sees the conversion before committing.
 */
import { formatInt } from "../../lib/format";
import type { Decimal } from "../../lib/decimal";

export interface InventoryProps {
  ore: Decimal;
  credits: Decimal;
  sellPrice: Decimal;
  onSellAll: () => void;
}

export function Inventory({ ore, credits, sellPrice, onSellAll }: InventoryProps) {
  const canSell = ore.gt(0);
  const payout = ore.mul(sellPrice);
  return (
    <section className="mine-inventory sketch-card" aria-label="Inventory">
      <dl className="mine-inventory__tally">
        <div>
          <dt>Ore</dt>
          <dd className="mine-inventory__ore">{formatInt(ore)}</dd>
        </div>
        <div>
          <dt>Credits</dt>
          <dd className="mine-inventory__credits">{formatInt(credits)}</dd>
        </div>
      </dl>
      <button
        type="button"
        className="mine-inventory__sell sketch-btn"
        onClick={onSellAll}
        disabled={!canSell}
        aria-label="Sell all ore"
      >
        {canSell ? `Sell All · +${formatInt(payout)} cr` : "Sell All"}
      </button>
    </section>
  );
}
