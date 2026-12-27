import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import path from "node:path";

const CEL_WIDTH = 394;
const CEL_HEIGHT = 417;
const SHEET_WIDTH = 400;
const SHEET_HEIGHT = 425;
const CELL = 25;

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const unzipped = process.argv[2];
if (unzipped === undefined) {
  console.error("usage: node scripts/extract-vein-atlas.mjs <unzipped-pxo-dir>");
  process.exit(1);
}

const celPath = path.join(unzipped, "image_data", "frames", "1", "layer_1");
const cel = readFileSync(celPath);
if (cel.length !== CEL_WIDTH * CEL_HEIGHT * 4) {
  throw new Error(`layer_1 size ${cel.length} != ${CEL_WIDTH * CEL_HEIGHT * 4}`);
}

const csvText = readFileSync(path.join(root, "designs", "mine-veins-cell-index.csv"), "utf8").replace(/^\uFEFF/, "");
const rows = [];
for (const line of csvText.split(/\r?\n/)) {
  if (line.trim() === "" || line.startsWith("index,")) continue;
  const fields = [...line.matchAll(/"([^"]*)"/g)].map((m) => m[1]);
  if (fields.length !== 10) throw new Error(`bad CSV row: ${line}`);
  const [index, type, id, name, column, row, x, y, width, height] = fields.map((f, i) =>
    i === 1 || i === 2 || i === 3 ? f : Number(f),
  );
  if (type !== "mix" && type !== "material") throw new Error(`bad type ${type}`);
  if (x !== column * CELL || y !== row * CELL) throw new Error(`slot identity broken: ${id}`);
  if (width !== CELL || height !== CELL) throw new Error(`bad cell size: ${id}`);
  rows.push({ index, type, id, name, column, row, x, y, width, height });
}
if (rows.length !== 269) throw new Error(`expected 269 cells, got ${rows.length}`);
rows.forEach((r, i) => {
  if (r.index !== i + 1) throw new Error(`index not dense at ${i}: ${r.index}`);
});
const mixCount = rows.filter((r) => r.type === "mix").length;
if (mixCount !== 79) throw new Error(`expected 79 mixes, got ${mixCount}`);
if (rows[78].type !== "mix" || rows[79].type !== "material") throw new Error("mix/material order broken");

const CEL_OFFSET_X = 3;
const CEL_OFFSET_Y = 4;
const sheet = Buffer.alloc(SHEET_WIDTH * SHEET_HEIGHT * 4);
for (let y = 0; y < CEL_HEIGHT; y += 1) {
  const sy = y + CEL_OFFSET_Y;
  if (sy >= SHEET_HEIGHT) break;
  cel.copy(sheet, (sy * SHEET_WIDTH + CEL_OFFSET_X) * 4, y * CEL_WIDTH * 4, (y + 1) * CEL_WIDTH * 4);
}

const crcTable = [];
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c >>> 0;
}
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 0);
  return Buffer.concat([head, data, crc]);
};

const stride = 1 + SHEET_WIDTH * 4;
const scanlines = Buffer.alloc(SHEET_HEIGHT * stride);
for (let y = 0; y < SHEET_HEIGHT; y += 1) {
  scanlines[y * stride] = 0;
  sheet.copy(scanlines, y * stride + 1, y * SHEET_WIDTH * 4, (y + 1) * SHEET_WIDTH * 4);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(SHEET_WIDTH, 0);
ihdr.writeUInt32BE(SHEET_HEIGHT, 4);
ihdr[8] = 8;
ihdr[9] = 6;

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(scanlines)),
  chunk("IEND", Buffer.alloc(0)),
]);

const pngPath = path.join(root, "public", "assets", "veins", "ore-atlas.png");
const jsonPath = path.join(root, "src", "ui", "components", "mine-vein-cells.json");
mkdirSync(path.dirname(pngPath), { recursive: true });
writeFileSync(pngPath, png);
writeFileSync(jsonPath, `${JSON.stringify(rows, null, 2)}\n`);
console.log(`wrote ${pngPath} (${png.length} bytes, ${SHEET_WIDTH}x${SHEET_HEIGHT})`);
console.log(`wrote ${jsonPath} (${rows.length} entries, ${mixCount} mixes + ${rows.length - mixCount} materials)`);