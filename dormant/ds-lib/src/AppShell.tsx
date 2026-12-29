import { useState } from "react";
import { Sidebar } from "./Sidebar";
import { MineScreen, type MineScreenProps } from "./MineScreen";
import { EquipmentScreen, type EquipmentScreenProps } from "./EquipmentScreen";
import { ShopScreen, type ShopScreenProps } from "./ShopScreen";
import { MarketPanel, type MarketPanelProps } from "./MarketPanel";
import { Inventory, type InventoryProps } from "./Inventory";
import type { NavScreen, OreChannel } from "./types";
import { fmt } from "./format";

export interface AppShellProps {
  /** Currently active screen. Uncontrolled when omitted. */
  activeScreen?: NavScreen;
  onNavigate?: (screen: NavScreen) => void;
  titleCredits?: number;
  titleOres?: OreChannel[];
  mine?: MineScreenProps;
  equipment?: EquipmentScreenProps;
  shop?: ShopScreenProps;
  market?: MarketPanelProps;
  inventory?: InventoryProps;
}

export function AppShell({
  activeScreen: controlledScreen,
  onNavigate,
  titleCredits = 0,
  titleOres = [],
  mine,
  equipment,
  shop,
  market,
  inventory,
}: AppShellProps) {
  const [localScreen, setLocalScreen] = useState<NavScreen>("mine");
  const activeScreen = controlledScreen ?? localScreen;

  const handleNavigate = (s: NavScreen) => {
    setLocalScreen(s);
    onNavigate?.(s);
  };

  return (
    <div className="viewport-backdrop">
      <div className="stage">
        <main className="app-shell">
          <svg className="sketch-defs" width="0" height="0" aria-hidden="true" focusable="false">
            <filter id="roughen">
              <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="2" result="noise" />
              <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.2" />
            </filter>
          </svg>

          <header className="top-bar">
            <h1 className="top-bar__title">∞ Infinity Miner</h1>
            <span className="mine-tally" aria-label="Totals">
              <span className="mine-tally__chip mine-tally__chip--credits">
                {fmt(titleCredits)} cr
              </span>
              {titleOres.filter((o) => o.amount > 0).map((ore) => (
                <span key={ore.id} className="mine-tally__chip mine-tally__chip--ore">
                  {fmt(ore.amount)} {ore.displayName.toLowerCase()}
                </span>
              ))}
            </span>
          </header>

          <Sidebar activeScreen={activeScreen} onNavigate={handleNavigate} />

          <div className="screen-area">
            {activeScreen === "mine" && mine && <MineScreen {...mine} />}
            {activeScreen === "inventory" && inventory && <Inventory {...inventory} />}
            {activeScreen === "equipment" && equipment && <EquipmentScreen {...equipment} />}
            {activeScreen === "shop" && shop && <ShopScreen {...shop} />}
            {activeScreen === "market" && market && <MarketPanel {...market} />}
          </div>
        </main>
      </div>
    </div>
  );
}
