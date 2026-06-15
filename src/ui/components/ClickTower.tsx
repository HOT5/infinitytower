interface ClickTowerProps {
  onClick: () => void;
}

/** The clickable Tower — each press channels Essence (US1 / FR-002). */
export function ClickTower({ onClick }: ClickTowerProps) {
  return (
    <button
      className="tower"
      type="button"
      onClick={onClick}
      aria-label="Channel Essence"
    >
      <span className="tower__icon" aria-hidden="true">
        🗼
      </span>
      <span className="tower__cta">Channel Essence</span>
    </button>
  );
}
