import { SwingButton } from "infinity-miner-ds";

const sharedStyle = { width: 340, padding: 24, display: "flex", justifyContent: "center" };

export function ReadyToSwing() {
  return (
    <div style={sharedStyle}>
      <SwingButton hitsLanded={0} hitsRequired={3} blockOreName="Coal Seam" blockOreId="coal" lastYield={null} />
    </div>
  );
}

export function HitProgress() {
  return (
    <div style={sharedStyle}>
      <SwingButton hitsLanded={2} hitsRequired={3} blockOreName="Iron Deposit" blockOreId="iron" lastYield={null} />
    </div>
  );
}

export function JustYielded() {
  return (
    <div style={sharedStyle}>
      <SwingButton hitsLanded={0} hitsRequired={3} blockOreName="Gold Vein" blockOreId="gold" lastYield={14} lastChannelName="Gold" floatKey={5} />
    </div>
  );
}

export function Depleted() {
  return (
    <div style={sharedStyle}>
      <SwingButton depleted hitsLanded={0} hitsRequired={1} blockOreName={null} blockOreId={null} lastYield={null} />
    </div>
  );
}
