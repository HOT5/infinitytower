import type { ReactElement } from "react";
import type { NavScreen } from "./types";

export interface SidebarProps {
  activeScreen: NavScreen;
  onNavigate: (screen: NavScreen) => void;
}

const ENTRIES: Array<{ screen: NavScreen; label: string }> = [
  { screen: "mine",      label: "Mine"      },
  { screen: "inventory", label: "Inventory" },
  { screen: "equipment", label: "Equipment" },
  { screen: "shop",      label: "Shop"      },
  { screen: "market",    label: "Market"    },
];

function navIcon(screen: NavScreen): ReactElement {
  switch (screen) {
    case "mine":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 21 L11 13" /><path d="M9 4 C13 6 17 8 20 11 C18 13 15 14 12 13 C10 11 9 8 9 4 Z" /><path d="M11 13 L12 14" />
        </svg>
      );
    case "inventory":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="5" rx="1" /><path d="M5 9 v9.5 a1 1 0 0 0 1 1 H18 a1 1 0 0 0 1 -1 V9" /><path d="M10 13 H14" />
        </svg>
      );
    case "equipment":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 8 H16 V10 C16 10 14 11.5 11.5 11.5 L10.5 14 H15 L16 17.5 H6 L7.5 14 H9 L10 11.5 H6.5 C4.5 11.5 3 10 3 8 Z" />
        </svg>
      );
    case "shop":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 2 L4.5 6 H19.5 L18 2" /><path d="M4.5 6 L5.5 16 H18.5 L19.5 6" /><circle cx="9" cy="20" r="1.3" /><circle cx="15" cy="20" r="1.3" /><path d="M9 13 H15" />
        </svg>
      );
    case "market":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3.5 7 V12.2 a2 2 0 0 0 0.6 1.4 l6.3 6.3 a2 2 0 0 0 2.8 0 l4.8 -4.8 a2 2 0 0 0 0 -2.8 l-6.3 -6.3 a2 2 0 0 0 -1.4 -0.6 H5.5 a2 2 0 0 0 -2 2 Z" /><circle cx="7.6" cy="7.6" r="1.2" />
        </svg>
      );
  }
}

export function Sidebar({ activeScreen, onNavigate }: SidebarProps) {
  return (
    <nav className="tab-nav" aria-label="Main navigation">
      <ul className="tab-nav__list">
        {ENTRIES.map(({ screen, label }) => {
          const active = screen === activeScreen;
          return (
            <li key={screen}>
              <button
                type="button"
                className={`tab-nav__item${active ? " tab-nav__item--active" : ""}`}
                onClick={() => onNavigate(screen)}
                aria-current={active ? "page" : undefined}
              >
                <span className="tab-nav__icon" aria-hidden="true">{navIcon(screen)}</span>
                <span>{label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
