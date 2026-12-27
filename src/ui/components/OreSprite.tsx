import { useEffect, useRef } from "react";
import { atlasImage, onAtlasLoad, type AtlasCell } from "./veinAtlas";

export function OreSprite({ cell, className }: { cell: AtlasCell; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const paint = (): void => {
      const canvas = canvasRef.current;
      if (canvas === null) return;
      const ctx = canvas.getContext("2d");
      if (ctx === null) return;
      const img = atlasImage();
      if (img === null) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, cell.x, cell.y, cell.width, cell.height, 0, 0, canvas.width, canvas.height);
    };
    paint();
    return onAtlasLoad(paint);
  }, [cell]);

  return (
    <canvas
      ref={canvasRef}
      className={className === undefined ? "pixel-icon" : `pixel-icon ${className}`}
      width={25}
      height={25}
      aria-hidden="true"
    />
  );
}