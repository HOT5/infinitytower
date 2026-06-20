/**
 * Navigation model for the tablet shell (feature 004). The active screen is ephemeral UI
 * state held in `App` (never persisted to the save — Constitution V). This module is pure
 * data so it can be imported by the shell and any screen without cycles.
 */

/** The distinct full-area destinations in the landscape shell. */
export type Screen = "home" | "tower" | "stats" | "skills";

/** A navigation entry: a screen plus its accessible label. Icons render in `NavRail`. */
export interface NavItem {
  screen: Screen;
  label: string;
}

/** Ordered navigation items shown in the icon rail (Home · Tower · Skills · Stats). */
export const NAV_ITEMS: readonly NavItem[] = [
  { screen: "home", label: "Home" },
  { screen: "tower", label: "Tower" },
  { screen: "skills", label: "Skills" },
  { screen: "stats", label: "Stats" },
];
