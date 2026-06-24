/**
 * Sidebar — persistent left-rail navigation (014-ui-nav-redesign US1).
 *
 * Stateless presentational component. Reuses existing .nav-rail__* CSS
 * wholesale (R-001 in research.md); the only new selector is .nav-sidebar
 * (wrapper <nav> — border-right separator, added to styles.css by T003).
 *
 * Design decision (T001 frontend-design gate): text-only labels, no icons.
 * Bold uppercase labels (.nav-rail__label) are more characterful in the
 * handwritten/whiteboard aesthetic than icon+label pairs, and avoid the
 * overhead of authoring or sourcing four SVG glyphs (ponytail rung 4: no
 * new assets). The violet offset-shadow active state (.nav-rail__item--active)
 * is the sidebar's signature affordance — already in styles.css (R-001).
 */
import type { NavScreen } from "../App";

interface SidebarProps {
  activeScreen: NavScreen;
  onNavigate: (screen: NavScreen) => void;
}

const ENTRIES: Array<{ screen: NavScreen; label: string }> = [
  { screen: "mine",      label: "Mine"      },
  { screen: "inventory", label: "Inventory" },
  { screen: "equipment", label: "Equipment" },
  { screen: "market",    label: "Market"    },
];

export function Sidebar({ activeScreen, onNavigate }: SidebarProps) {
  return (
    <nav className="nav-sidebar">
      <ul className="nav-rail__list">
        {ENTRIES.map(({ screen, label }) => {
          const active = screen === activeScreen;
          return (
            <li key={screen}>
              <button
                type="button"
                className={`nav-rail__item sketch-btn${active ? " nav-rail__item--active" : ""}`}
                onClick={() => onNavigate(screen)}
                aria-current={active ? "page" : undefined}
              >
                <span className="nav-rail__label">{label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
