import { fmt } from "./format";
import type { OreChannel } from "./types";

export interface VeinPanelProps {
  nodeTypeName: string;
  shaftName: string;
  richnessTier: string;
  regenCount?: number;
  channels: OreChannel[];
}

export function VeinPanel({ nodeTypeName, shaftName, richnessTier, regenCount = 0, channels }: VeinPanelProps) {
  return (
    <section className="mine-vein sketch-card" aria-label="Vein">
      <h2 className="mine-vein__title">{nodeTypeName}</h2>
      <p className="mine-vein__shaft">{shaftName} · {richnessTier}</p>
      {regenCount > 0 && (
        <span className="mine-vein__regen-badge" aria-label={`Resurveyed ${regenCount} times`}>
          resurveyed × {regenCount}
        </span>
      )}
      <div className="vein-channel-bar" aria-hidden="true">
        {channels.map((ch) => (
          <div
            key={ch.id}
            className={`vein-channel-bar__seg vein-channel-bar__seg--${ch.id}`}
            style={{ flexGrow: Math.max(0, ch.amount) }}
          />
        ))}
      </div>
      <dl className="vein-channel-list">
        {channels.map((ch) => (
          <div key={ch.id} className={`vein-channel${ch.eligible === false ? " vein-channel--blocked" : ""}`}>
            <dt className="vein-channel__name">
              <span className={`vein-channel__dot vein-channel__dot--${ch.id}`} aria-hidden="true" />
              {ch.displayName}
            </dt>
            <dd className="vein-channel__remaining">{fmt(ch.amount)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
