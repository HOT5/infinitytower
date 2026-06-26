import { Sidebar } from "infinity-miner-ds";

const wrap = { width: 600, display: "flex", justifyContent: "center", padding: 24 };

export function MineActive() {
  return <div style={wrap}><Sidebar activeScreen="mine" onNavigate={() => {}} /></div>;
}

export function EquipmentActive() {
  return <div style={wrap}><Sidebar activeScreen="equipment" onNavigate={() => {}} /></div>;
}

export function ShopActive() {
  return <div style={wrap}><Sidebar activeScreen="shop" onNavigate={() => {}} /></div>;
}
