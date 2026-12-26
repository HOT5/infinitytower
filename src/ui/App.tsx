import { useEffect } from "react";
import { store } from "../state/store";
import { SteamMvpScreen } from "./screens/SteamMvpScreen";

export function App() {
  useEffect(() => store.start(), []);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      store.dispatch({ type: "tick", nowMs: Date.now() });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return <SteamMvpScreen />;
}