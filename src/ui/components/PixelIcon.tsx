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
};

const pixelAliases: Readonly<Record<string, string>> = {
  coal: "stone",
  charcoal: "stone",
  flint: "stone",
  tin: "ore",
  copper: "ore",
  iron: "ore",
  gold: "ore",
  "copper-ingot": "ingot",
  "tin-ingot": "ingot",
  "bronze-ingot": "ingot",
  "iron-ingot": "ingot",
  "steam-boiler": "furnace",
  "steam-processor": "tower",
  workbench: "bench",
  workshop: "bench",
  mine: "pick",
  power: "steam",
  inventory: "inventory-grid",
};

const pixelShades: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  tin: { r: "#7f9ba3", y: "#d7e5df", o: "#afcacc" },
  iron: { r: "#946349", y: "#d0a481", o: "#b48668" },
  gold: { r: "#a17845", y: "#ffe7a2", o: "#e4bb63" },
  coal: { l: "#74848a", s: "#384449" },
  charcoal: { l: "#717b7d", s: "#354040" },
};

const forgedColors = {
  base: "#10191c",
  face: "#35484c",
  edge: "#687b7e",
  light: "#a2b3a5",
  shadow: "#202e32",
  ink: "#eddcc0",
  brass: "#dcad68",
  wood: "#ae784b",
  grain: "#805437",
  litGrain: "#cd9b62",
  stone: "#26363d",
  disabled: "#26332f",
};

export interface PixelIconProps {
  name: string;
  className?: string;
}

export function PixelIcon({ name, className }: PixelIconProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null) return;
    const ctx = canvas.getContext("2d");
    if (ctx === null) return;
    const alias = pixelAliases[name];
    const mask = pixelMasks[name] ?? (alias !== undefined ? pixelMasks[alias] : undefined) ?? pixelMasks.stone;
    const shades = pixelShades[name];
    mask.forEach((row, y) =>
      Array.from(row).forEach((ch, x) => {
        const color = (shades !== undefined ? shades[ch] : undefined) ?? pixelPalette[ch];
        if (color === undefined) return;
        ctx.fillStyle = color;
        ctx.fillRect(x - 1, y - 1, 1, 1);
      }),
    );
  }, [name]);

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

type ForgePlateKind = "primary" | "hover" | "pressed" | "secondary" | "locked" | "complete" | "selected" | "focus";

function forgePlate(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, kind: ForgePlateKind): void {
  const p = (a: number, b: number, c: number, d: number, color: string): void => {
    g.fillStyle = color;
    g.fillRect(x + a, y + b, c, d);
  };
  const timber = kind === "primary" || kind === "hover" || kind === "pressed";
  const down = kind === "pressed" ? 3 : 0;
  const closed = kind === "locked" || kind === "complete";
  const face = timber
    ? kind === "hover"
      ? "#c18a56"
      : forgedColors.wood
    : closed
      ? kind === "complete"
        ? forgedColors.disabled
        : "#232d32"
      : kind === "selected"
        ? "#564632"
        : forgedColors.face;
  p(3, 3, w - 6, h - 3, forgedColors.base);
  p(0, 6, w, h - 10, forgedColors.base);
  p(4, down, w - 8, h - 4, face);
  p(2, down + 3, w - 4, h - 10, face);
  p(4, down, w - 8, 1, timber ? forgedColors.litGrain : forgedColors.edge);
  p(4, h - 5 + down, w - 8, 1, timber ? forgedColors.grain : forgedColors.shadow);
  if (timber) {
    p(3, down + 2, 9, h - 9, "#273c40");
    p(w - 12, down + 2, 9, h - 9, "#273c40");
    p(4, down + 2, 7, 1, "#637577");
    p(w - 11, down + 2, 7, 1, "#637577");
    p(6, down + 5, 2, 2, forgedColors.brass);
    p(w - 8, h - 9 + down, 2, 2, forgedColors.brass);
    p(14, down + 5, 7, 1, forgedColors.grain);
    p(18, down + 6, 10, 1, forgedColors.grain);
    p(w - 25, h - 11 + down, 9, 1, forgedColors.litGrain);
    p(w - 20, h - 12 + down, 5, 1, forgedColors.litGrain);
  } else {
    p(3, down + 4, 3, 7, forgedColors.edge);
    p(6, down + 3, 4, 4, forgedColors.edge);
    p(4, down + 4, 2, 2, kind === "selected" ? forgedColors.brass : forgedColors.light);
    p(w - 7, h - 10 + down, 4, 5, forgedColors.shadow);
    p(w - 10, h - 7 + down, 4, 2, forgedColors.edge);
    if (kind === "selected") p(4, h - 5, w - 8, 2, forgedColors.brass);
    if (kind === "locked") {
      p(w - 9, 6, 4, 4, "#9c7854");
      p(w - 8, 4, 2, 3, "#9c7854");
    }
  }
  if (kind === "focus") {
    p(1, 1, w - 2, 1, forgedColors.brass);
    p(1, h - 2, w - 2, 1, forgedColors.brass);
    p(0, 2, 1, h - 4, forgedColors.brass);
    p(w - 1, 2, 1, h - 4, forgedColors.brass);
  }
}

function mountForgedControls(): void {
  if (typeof document === "undefined") return;
  for (const variant of ["primary", "hover", "pressed", "secondary", "locked", "complete", "selected"] as const) {
    const canvas = document.createElement("canvas");
    canvas.width = 96;
    canvas.height = 24;
    const ctx = canvas.getContext("2d");
    if (ctx === null) continue;
    forgePlate(ctx, 0, 0, 96, 24, variant);
    document.documentElement.style.setProperty(`--forge-${variant}`, `url("${canvas.toDataURL()}")`);
  }
}

mountForgedControls();