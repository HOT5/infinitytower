import { fmt } from "./format";
import type { OreChannel } from "./types";

export interface InventoryProps {
  ores: OreChannel[];
  undiscovered?: Array<{ id: string; displayName: string }>;
}

export function Inventory({ ores, undiscovered = [] }: InventoryProps) {
  const discovered = ores.filter((o) => o.amount > 0);

  return (
    <div className="inv-screen" aria-label="Inventory">
      <h2 className="inv-screen__title">Inventory</h2>
      {discovered.length === 0 ? (
        <p className="inv-empty-hint">No ore yet — start mining!</p>
      ) : (
        <div className="inv-grid">
          {discovered.map((ore) => (
            <div key={ore.id} className="inv-card">
              <span className="inv-card__name">
                <span className={`vein-channel__dot vein-channel__dot--${ore.id} inv-card__dot`} aria-hidden="true" />
                {ore.displayName}
              </span>
              <span className="inv-card__bal">{fmt(ore.amount)}</span>
            </div>
          ))}
        </div>
      )}
      {undiscovered.length > 0 && (
        <details className="inv-undiscovered">
          <summary className="inv-undiscovered__toggle">{undiscovered.length} undiscovered ores</summary>
          <div className="inv-undiscovered__grid">
            {undiscovered.map((ore) => (
              <div key={ore.id} className="inv-undiscovered__row">
                <span className={`vein-channel__dot vein-channel__dot--${ore.id}`} aria-hidden="true" />
                <span>{ore.displayName}</span>
                <span>0</span>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
