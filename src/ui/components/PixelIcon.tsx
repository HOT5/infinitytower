import { useEffect, useRef } from "react";

const pixelPalette: Readonly<Record<string, string>> = {
  a: "#172023",
  b: "#303e45",
  s: "#637883",
  l: "#a5b7b6",
  h: "#dce4d3",
  w: "#704b35",
  t: "#a77146",
  o: "#d7a773",
  y: "#eac58c",
  g: "#324e40",
  f: "#648158",
  v: "#8aa272",
  c: "#5b939e",
  d: "#9bc8ca",
  r: "#bb7c5e",
};

const pixelMasks: Readonly<Record<string, readonly string[]>> = {
  wood: ["............", ".......a....", "......ato...", ".....atwoa..", "....atwota..", "...atwotwa..", "..atwotwa...", "..aoowwa....", ".aoyotwa....", ".aooywa.....", "..aaaw......", "............"],
  stone: ["............", "....aaa.....", "..aaslsa....", ".ashlssba...", ".asllsbbba..", ".asssblsba..", ".asbbbbsba..", "..abbbbaa...", "...aaaaa....", "............", "............", "............"],
  ore: ["............", "....aaa.....", "..aaslsa....", ".ashlrsba...", ".asloyobba..", ".assryosba..", ".asbrobsba..", "..abbbbaa...", "...aaaaa....", "............", "............", "............"],
  pick: ["............", "....aaaaa...", "...alslhaa..", "..alaatala..", "..aa.atoaa..", "....atoaa...", "...atoaa....", "..atoaa.....", ".atoaa......", ".ata........", "..a.........", "............"],
  bench: ["............", "...aaaaaa...", "..aoyoooa...", "..attootaaa.", "..awwwwwta..", "..awttwwaa..", "...awtwa....", "...awtwa....", "....a.a.....", "............", "............", "............"],
  forest: ["............", ".....a......", "....afa.....", "...afgfa....", "....fvg.....", "..avfgfga...", "...fvgg.....", ".avfggffga..", "..aaaataa...", ".....wa.....", ".....aa.....", "............"],
  steam: ["............", ".....a..a...", "....adaada..", "....d.a.d...", ".....d.d....", "....a..a....", "...adaada...", "...d..d.....", ".....a......", "............", "............", "............"],
  ingot: ["............", "............", "....aaaa....", "...aoyyta...", "..aoyyotta..", ".aoyyottta..", ".attwwwwaa..", "..aaaaaaa...", "............", "............", "............", "............"],
  tower: ["............", "....aaaa....", "....alaa....", "....asla....", "...aaslaa...", "...alssba...", "...aslaba...", "...aslsba...", "..aabbbbaa..", "..aaaaaaaa..", "............", "............"],
  "inventory-grid": ["............", "..aaaaaaaa..", "..alssbsba..", "..asbbbbaa..", "..aaaaaaa...", "..alssbsba..", "..asbbbbaa..", "..aaaaaaa...", "............", "............", "............", "............"],
  quest: ["............", "...aaaaaaa..", "...ayyyyaa..", "...aywoyaa..", "...ayyyyaa..", "...aywoyaa..", "...ayyyyaa..", "...aoooaaa..", "...aaaaaaa..", "............", "............", "............"],
  water: ["............", ".....a......", ".....da.....", "....adca....", "...addcca...", "...adccca...", "...adccba...", "....accaa...", ".....aaa....", "............", "............", "............"],
  clay: ["............", "............", "....aaaa....", "...aorrta...", "..aorrtrta..", ".arrtrrttta.", ".arttrttwwa.", "..awwwwwaa..", "...aaaaa....", "............", "............", "............"],
  furnace: ["............", ".....aaa....", ".....asa....", "..aaaaaa....", "..alslbaa...", "..asbaaba...", "..asoyaba...", "..asroyaaa..", "..aaaaaaa...", "............", "............", "............"],
  hand: ["............", "..aa.aa.aa..", "..aa.aa.aa..", "............", "...aaaaaa...", "..aaaaaaaa..", "..aaaaaaaa..", "...aaaaaa...", "....aaaa....", "............", "............", "............"],
};

const pixelAliases: Readonly<Record<string, string>> = {
  coal: "stone",
  charcoal: "stone",
  flint: "stone",
  tin: "ore",
  copper: "ore",
  iron: "ore",
  gold: "ore",
  copperIngot: "ingot",
  tinIngot: "ingot",
  "bronze-ingot": "ingot",
  ironIngot: "ingot",
  goldIngot: "ingot",
  knife: "pick",
  "blank-pattern": "inventory-grid",
  "wooden-brick-form": "wood",
  "unfired-coke-oven-brick": "clay",
  "coke-oven-brick": "stone",
  chest: "inventory-grid",
  hopper: "inventory-grid",
  "iron-plate": "ingot",
  "iron-gear": "ingot",
  "bronze-plate": "ingot",
  "bronze-fluid-pipe": "water",
  "coke-oven-controller": "furnace",
  "coke-oven-casing": "stone",
  "coke-oven-hatch": "furnace",
  "steam-boiler": "furnace",
  "steam-processor": "tower",
  workbench: "bench",
  workshop: "bench",
  mine: "pick",
  gathering: "forest",
  power: "steam",
  inventory: "inventory-grid",
};

const pixelShades: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  tin: { r: "#7f9ba3", y: "#d7e5df", o: "#afcacc" },
  iron: { r: "#946349", y: "#d0a481", o: "#b48668" },
  gold: { r: "#a17845", y: "#ffe7a2", o: "#e4bb63" },
  goldIngot: { y: "#ffe7a2", o: "#e4bb63", t: "#c9973b", r: "#a17845", w: "#6e5518" },
  coal: { l: "#74848a", s: "#384449" },
  charcoal: { l: "#717b7d", s: "#354040" },
};

export interface PixelIconProps {
  name: string;
  className?: string;
  pixels?: string;
}

export function PixelIcon({ name, className, pixels }: PixelIconProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null) return;
    const ctx = canvas.getContext("2d");
    if (ctx === null) return;
    const alias = pixelAliases[name];
    const mask = pixelMasks[name] ?? (alias !== undefined ? pixelMasks[alias] : undefined) ?? pixelMasks.stone;
    const shades = pixelShades[name];
    const rows = pixels ? pixels.split("/") : mask;
    const offset = pixels ? 0 : 1;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    rows.forEach((row, y) =>
      Array.from(row).forEach((ch, x) => {
        const color = (shades !== undefined ? shades[ch] : undefined) ?? pixelPalette[ch];
        if (color === undefined) return;
        ctx.fillStyle = color;
        ctx.fillRect(x - offset, y - offset, 1, 1);
      }),
    );
  }, [name, pixels]);

  return (
    <canvas
      ref={canvasRef}
      className={className === undefined ? "pixel-icon" : `pixel-icon ${className}`}
      width={10}
      height={10}
      aria-hidden="true"
    />
  );
}
