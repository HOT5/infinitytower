import type { JSX } from "react";
import { NAV_ITEMS, type Screen } from "../screens/types";

interface NavRailProps {
  active: Screen;
  onNavigate: (screen: Screen) => void;
}

/** Decorative hand-drawn icons (aria-hidden) keyed by screen. */
function icon(screen: Screen): JSX.Element {
  switch (screen) {
    case "home":
      // House
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 11l9-7 9 7" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M5 10v9h14v-9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M10 19v-5h4v5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "tower":
      // Stacked tower
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M8 3h8v4H8z" strokeLinejoin="round" />
          <path d="M6 7h12v5H6z" strokeLinejoin="round" />
          <path d="M5 12h14v9H5z" strokeLinejoin="round" />
          <path d="M11 16h2v5h-2z" strokeLinejoin="round" />
        </svg>
      );
    case "stats":
      // Bar chart
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 20V10" strokeLinecap="round" />
          <path d="M10 20V4" strokeLinecap="round" />
          <path d="M16 20v-7" strokeLinecap="round" />
          <path d="M3 20h18" strokeLinecap="round" />
        </svg>
      );
    case "skills":
      // Sword
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14.5 4H20v5.5L9 20.5 3.5 15 14.5 4z" strokeLinejoin="round" />
          <path d="M14.5 4 20 9.5" strokeLinecap="round" />
          <path d="M6.5 12 12 17.5" strokeLinecap="round" />
        </svg>
      );
  }
}

/**
 * Persistent icon navigation (feature 004). Renders one button per screen; the active item
 * carries `aria-current="page"`. Every control is keyboard-operable with a visible focus ring
 * (shared `.sketch-btn` styles); icons are decorative (`aria-hidden`).
 */
export function NavRail({ active, onNavigate }: NavRailProps) {
  return (
    <nav className="nav-rail" aria-label="Primary">
      <ul className="nav-rail__list">
        {NAV_ITEMS.map((item) => {
          const isActive = item.screen === active;
          return (
            <li key={item.screen}>
              <button
                type="button"
                className={`nav-rail__item sketch-btn${isActive ? " nav-rail__item--active" : ""}`}
                aria-current={isActive ? "page" : undefined}
                onClick={() => onNavigate(item.screen)}
              >
                <span className="nav-rail__icon" aria-hidden="true">
                  {icon(item.screen)}
                </span>
                <span className="nav-rail__label">{item.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
