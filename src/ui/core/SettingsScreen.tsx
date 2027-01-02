import { ForestScene } from "../components/ForestScene";
import { resetCoreKernel } from "./useCoreKernel";

export function SettingsScreen() {
  return (
    <section className="core-settings" aria-labelledby="core-settings-title">
      <h2 className="screen-title" id="core-settings-title">Settings</h2>
      <div className="scene-surface">
        <ForestScene />
      </div>
      <div className="panel">
        <p className="muted">Settings toggles arrive with the settings story.</p>
        <button className="button" type="button" onClick={resetCoreKernel}>
          Start fresh
        </button>
      </div>
    </section>
  );
}