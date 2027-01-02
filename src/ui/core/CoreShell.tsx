import { SettingsScreen } from "./SettingsScreen";
import { useCoreKernel } from "./useCoreKernel";

export function CoreShell() {
  const state = useCoreKernel();

  return (
    <div className="core-screen">
      <header className="bar">
        <span className="brand">Infinity Miner</span>
        <span className="era">Core rebuild · Stone Age</span>
        <span className="muted clock">t+{String(state.ticks)}</span>
      </header>
      <main>
        <SettingsScreen />
      </main>
    </div>
  );
}