/** Shared stroke-style SVG icons. All viewBox 0 0 24 24, fill none, stroke currentColor. */

const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function CoinIcon({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} {...base}>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2" />
    </svg>
  );
}

export function PickaxeIcon({ size = 24 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} {...base}>
      <path d="M3 21 L11 13"/>
      <path d="M9 4 C13 6 17 8 20 11 C18 13 15 14 12 13 C10 11 9 8 9 4 Z"/>
      <path d="M11 13 L12 14"/>
    </svg>
  );
}

export function CrawlerDroneIcon({ size = 32 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} {...base}>
      <ellipse cx="12" cy="13" rx="4.5" ry="3.5"/>
      <circle cx="12" cy="8" r="2.5"/>
      <line x1="10.5" y1="6" x2="8" y2="3"/>
      <line x1="13.5" y1="6" x2="16" y2="3"/>
      <line x1="7.5" y1="11" x2="4" y2="9"/>
      <line x1="7.5" y1="13" x2="3" y2="13"/>
      <line x1="7.5" y1="15" x2="4" y2="17"/>
      <line x1="16.5" y1="11" x2="20" y2="9"/>
      <line x1="16.5" y1="13" x2="21" y2="13"/>
      <line x1="16.5" y1="15" x2="20" y2="17"/>
    </svg>
  );
}

export function MiningBotIcon({ size = 32 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} {...base}>
      <rect x="9" y="3" width="6" height="6" rx="1.5"/>
      <rect x="7" y="10" width="10" height="8" rx="1"/>
      <line x1="7" y1="12" x2="4" y2="16"/>
      <line x1="17" y1="12" x2="20" y2="16"/>
      <line x1="10" y1="18" x2="9" y2="22"/>
      <line x1="14" y1="18" x2="15" y2="22"/>
      <line x1="10" y1="6" x2="14" y2="6"/>
    </svg>
  );
}

export function IndustrialRigIcon({ size = 32 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} {...base}>
      <path d="M12 2 L20 20 L4 20 Z"/>
      <line x1="12" y1="2" x2="12" y2="20"/>
      <line x1="8.5" y1="12" x2="15.5" y2="12"/>
      <line x1="9.5" y1="7" x2="14.5" y2="7"/>
      <line x1="3" y1="20" x2="21" y2="20"/>
      <path d="M11 20 L12 23 L13 20"/>
    </svg>
  );
}

export function QuantumArrayIcon({ size = 32 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} {...base}>
      <circle cx="12" cy="12" r="2.5"/>
      <ellipse cx="12" cy="12" rx="10" ry="4"/>
      <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/>
      <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>
    </svg>
  );
}

/** Miner icon by authored tier id (shop rows + ops column share this map). */
export function MinerIcon({ minerId, size = 20 }: { minerId: string; size?: number }) {
  if (minerId === "crawler") return <CrawlerDroneIcon size={size} />;
  if (minerId === "mining-bot") return <MiningBotIcon size={size} />;
  if (minerId === "industrial") return <IndustrialRigIcon size={size} />;
  return <QuantumArrayIcon size={size} />;
}

export function LockIcon({ size = 14 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} {...base}>
      <rect x="5" y="10" width="14" height="10" rx="2"/>
      <path d="M8 10V7a4 4 0 0 1 8 0v3"/>
    </svg>
  );
}
