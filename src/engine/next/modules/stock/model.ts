import { ZERO, type Decimal } from "../../decimal";

export interface StockState {
  inventory: Record<string, Decimal>;
  reserved: Record<string, Decimal>;
}

export type StockAmounts = Readonly<Record<string, Decimal>>;

export function emptyStock(): StockState {
  return { inventory: {}, reserved: {} };
}

export function zeroStock(resources: readonly string[]): StockState {
  const inventory: Record<string, Decimal> = {};
  const reserved: Record<string, Decimal> = {};
  for (const resourceId of resources) {
    inventory[resourceId] = ZERO;
    reserved[resourceId] = ZERO;
  }
  return { inventory, reserved };
}
