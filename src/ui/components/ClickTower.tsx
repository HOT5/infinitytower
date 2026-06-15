interface ClickTowerProps {
  onClick: () => void;
}

/** The clickable Tower — each press channels Essence (US1 / FR-002). */
export function ClickTower({ onClick }: ClickTowerProps) {
  return (
    <button
      className="tower sketch-btn"
      type="button"
      onClick={onClick}
      aria-label="Channel Essence"
    >
      <span className="tower__icon" aria-hidden="true">
        <svg
          viewBox="0 0 48 56"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* hand-drawn stacked tower: three floors, roof, and a little flag */}
          <path d="M11 51 L37 51 L34 41 L14 41 Z" />
          <path d="M15 41 L33 41 L31 31 L17 31 Z" />
          <path d="M18 31 L30 31 L29 21 L19 21 Z" />
          <path d="M17 21 L31 21 L24 12 Z" />
          <path d="M24 12 L24 6" />
          <path d="M24 6 L31 8 L24 11" />
          <path d="M21 47 L27 47" />
          <path d="M22 37 L26 37" />
        </svg>
      </span>
      <span className="tower__cta">Channel Essence</span>
    </button>
  );
}
