import { useEffect } from "react";
import { store } from "../state/store";
import { CoreShell } from "./core/CoreShell";
import { SteamMvpScreen } from "./screens/SteamMvpScreen";

export function App() {
  const core = new URLSearchParams(window.location.search).has("core");

  useEffect(() => {
    if (!core) store.start();
  }, [core]);

  return core ? <CoreShell /> : <SteamMvpScreen />;
}