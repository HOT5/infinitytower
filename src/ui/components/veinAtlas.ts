import cells from "./mine-vein-cells.json";

export type AtlasCell = {
  index: number;
  type: "mix" | "material";
  id: string;
  name: string;
  column: number;
  row: number;
  x: number;
  y: number;
  width: number;
  height: number;
};

const atlasCells = cells as AtlasCell[];

const mixByKey = new Map<string, AtlasCell>();
const materialByKey = new Map<string, AtlasCell>();
for (const cell of atlasCells) {
  (cell.type === "mix" ? mixByKey : materialByKey).set(cell.id.toLowerCase(), cell);
}

export function spriteCell(type: "mix" | "material", id: string): AtlasCell | null {
  const key = id.toLowerCase();
  return (type === "mix" ? mixByKey : materialByKey).get(key) ?? null;
}

let image: HTMLImageElement | null = null;
let loadFailed = false;
const listeners = new Set<() => void>();

export function atlasImage(): HTMLImageElement | null {
  ensureImage();
  return image;
}

export function onAtlasLoad(callback: () => void): () => void {
  ensureImage();
  if (image !== null || loadFailed) {
    if (image !== null) callback();
    return () => {};
  }
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function ensureImage(): void {
  if (image !== null || loadFailed) return;
  const img = new Image();
  img.onload = () => {
    image = img;
    const pending = [...listeners];
    listeners.clear();
    for (const cb of pending) cb();
  };
  img.onerror = () => {
    loadFailed = true;
    listeners.clear();
  };
  img.src = `${import.meta.env.BASE_URL}assets/veins/ore-atlas.png`;
}