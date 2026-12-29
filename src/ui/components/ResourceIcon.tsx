import { PixelIcon } from "./PixelIcon";
import { OreSprite } from "./OreSprite";
import { spriteCell } from "./veinAtlas";
import { stockPixels } from "./stockPixels";

export function ResourceIcon({ id }: { id: string }) {
  const cell = spriteCell("material", id);
  return cell ? <OreSprite cell={cell} /> : <PixelIcon name={id} pixels={stockPixels[id]} />;
}