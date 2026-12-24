import { useRef, useState } from "react";
import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { Decimal, ZERO } from "../../lib/decimal";
import { store } from "../../state/store";
import { CoalResearchPanel } from "../components/CoalResearchPanel";
import { DrillCard, GeneratorCard, LabCard, PowerSplitCard, StarvedBanner } from "../components/PowerPanel";
import { SwingButton, type FloatItem } from "../components/SwingButton";
import { VillagePanel } from "../components/VillagePanel";
import { VillageView } from "../components/VillageView";
import { formatInt } from "../../lib/format";

const HINT_FLAG_KEY = "infinity-tower/mine-hint-dismissed";

function readHintFlag(): string | null {
  try {
    return localStorage.getItem(HINT_FLAG_KEY);
  } catch {
    return null;
  }
}

export function MineScreen() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const seed = state.rng.seed;
  const [dismissedSeed, setDismissedSeed] = useState<string | null>(() => readHintFlag());
  const showHint = dismissedSeed !== seed;
  const dismissHint = () => {
    setDismissedSeed(seed);
    try {
      localStorage.setItem(HINT_FLAG_KEY, seed);
    } catch {
      void seed;
    }
  };
  const tapOre = content.oreTypes.find((o) => o.id === content.tuning.tapYield.oreId);
  const tapName = tapOre?.displayName ?? content.tuning.tapYield.oreId;
  const prevInvRef = useRef<Record<string, Decimal>>(state.mine.inventory);
  const floatRef = useRef<{ items: FloatItem[]; key: number }>({ items: [], key: 0 });
  const gained: FloatItem[] = [];
  for (const ore of content.oreTypes) {
    const before = prevInvRef.current[ore.id] ?? ZERO;
    const now = state.mine.inventory[ore.id] ?? ZERO;
    if (now.gt(before)) gained.push({ oreId: ore.id, name: ore.displayName, value: now.sub(before) });
  }
  if (gained.length > 0) {
    floatRef.current = { items: gained, key: floatRef.current.key + 1 };
  }
  prevInvRef.current = state.mine.inventory;
  return (
    <div className="control-room">
      <div className="control-room__col control-room__col--left">
        {showHint && (
          <p className="ops-hint mine-hint">
            Tap Mine to get {tapName} — each tap: +{formatInt(content.tuning.tapYield.qty)}. Generators burn it to make power.
            <button type="button" onClick={dismissHint}>Got it</button>
          </p>
        )}
        <GeneratorCard />
        <DrillCard />
        <PowerSplitCard />
        <StarvedBanner />
        <SwingButton floats={floatRef.current.items} floatKey={floatRef.current.key} onSwing={() => store.dispatch({ type: "swing" })} />
      </div>
      <div className="control-room__centre">
        <VillageView />
      </div>
      <div className="control-room__col control-room__col--right">
        <LabCard />
        <CoalResearchPanel />
        <VillagePanel />
      </div>
    </div>
  );
}
