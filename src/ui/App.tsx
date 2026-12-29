import { useEffect } from "react";
import { store } from "../state/store";
import { SteamMvpScreen } from "./screens/SteamMvpScreen";

export function App() {
  useEffect(() => store.start(), []);

  return <SteamMvpScreen />;
}