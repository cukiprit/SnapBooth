import type { GridLayout } from "./grid-layouts";
import type { FrameStyle } from "./frame-styles";
import type { FrameTheme, PlacedSticker } from "./booth-themes";
import {
  renderStrokesToCanvas,
  type DoodleStroke,
} from "@/components/camera/doodle-pad";

export function drawCroppedSource(
  ctx: CanvasRenderingContext2D,
  source: HTMLVideoElement | HTMLImageElement,
  srcW: number,
  srcH: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const srcAspect = srcW / srcH;
  const dstAspect = dw / dh;
  let sx = 0;
  let sy = 0;
  let sw = srcW;
  let sh = srcH;

  if (srcAspect > dstAspect) {
    sw = srcH * dstAspect;
    sx = (srcW - sw) / 2;
  } else {
    sh = srcW / dstAspect;
    sy = (srcH - sh) / 2;
  }

  ctx.drawImage(source, sx, sy, sw, sh, dx, dy, dw, dh);
}

export interface ComposeCollageOptions {
  shots: string[];
  layout: GridLayout;
  style: FrameStyle;
  theme: FrameTheme;
  overlaySrc: string | null;
  caption: string;
  placedStickers: PlacedSticker[];
  doodleStrokes: DoodleStroke[];
}

export async function composeGridCollage({
  shots,
  layout,
  style,
  theme,
  overlaySrc,
  caption,
  placedStickers,
  doodleStrokes,
}: ComposeCollageOptions): Promise<string | null> {
  const { rows, cols, totalShots } = layout;
  if (shots.length < totalShots) return null;

  const collageCanvas = document.createElement("canvas");
  const padding = 36;
  const gap = 20;
  const footerHeight = 84;
  const cellW = 640;
  const cellH = 480;

  collageCanvas.width = padding * 2 + cols * cellW + (cols - 1) * gap;
  collageCanvas.height =
    padding * 2 + rows * cellH + (rows - 1) * gap + footerHeight;

  const ctx = collageCanvas.getContext("2d");
  if (!ctx) return null;

  const isFilm = style.id === "film-strip";
  const bg = isFilm ? "#18181b" : theme.bg;
  const fg = isFilm ? "#fafafa" : theme.text;

  // 1. Base Paper & Pattern Textures
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, collageCanvas.width, collageCanvas.height);

  if (!isFilm && theme.pattern) {
    const pColor = theme.patternColor ?? "rgba(9, 9, 11, 0.15)";
    if (theme.pattern === "grid") {
      ctx.strokeStyle = pColor;
      ctx.lineWidth = 2;
      for (let x = 0; x < collageCanvas.width; x += 28) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, collageCanvas.height);
        ctx.stroke();
      }
      for (let y = 0; y < collageCanvas.height; y += 28) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(collageCanvas.width, y);
        ctx.stroke();
      }
    } else if (theme.pattern === "dots") {
      ctx.fillStyle = pColor;
      for (let y = 15; y < collageCanvas.height; y += 30) {
        for (let x = 15; x < collageCanvas.width; x += 30) {
          ctx.beginPath();
          ctx.arc(x, y, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (theme.pattern === "gingham") {
      ctx.fillStyle = pColor;
      for (let y = 0; y < collageCanvas.height; y += 56) {
        ctx.fillRect(0, y, collageCanvas.width, 28);
      }
      for (let x = 0; x < collageCanvas.width; x += 56) {
        ctx.fillRect(x, 0, 28, collageCanvas.height);
      }
    } else if (theme.pattern === "stripes") {
      ctx.save();
      ctx.strokeStyle = pColor;
      ctx.lineWidth = 14;
      for (
        let i = -collageCanvas.height;
        i < collageCanvas.width + collageCanvas.height;
        i += 36
      ) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i - collageCanvas.height, collageCanvas.height);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = theme.bg;
      ctx.fillRect(24, 24, collageCanvas.width - 48, collageCanvas.height - 48);
    }
  }

  // 2. Frame Borders
  if (style.id === "checkerboard") {
    const sq = 16;
    ctx.fillStyle = "#09090b";
    for (let y = 0; y < collageCanvas.height; y += sq) {
      for (let x = 0; x < collageCanvas.width; x += sq) {
        if (((x / sq + y / sq) & 1) === 0) ctx.fillRect(x, y, sq, sq);
      }
    }
    ctx.fillStyle = theme.bg;
    ctx.fillRect(18, 18, collageCanvas.width - 36, collageCanvas.height - 36);
  }

  if (style.id === "film-strip") {
    ctx.fillStyle = "#f4f4f5";
    for (let y = 24; y < collageCanvas.height - 24; y += 36) {
      ctx.fillRect(10, y, 12, 20);
      ctx.fillRect(collageCanvas.width - 22, y, 12, 20);
    }
  }

  if (style.id === "arcade-bezel") {
    ctx.strokeStyle = "#09090b";
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, collageCanvas.width - 12, collageCanvas.height - 12);
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, collageCanvas.width - 36, collageCanvas.height - 36);

    ctx.fillStyle = "#f43f5e";
    for (const [bx, by] of [
      [12, 12],
      [collageCanvas.width - 12, 12],
      [12, collageCanvas.height - 12],
      [collageCanvas.width - 12, collageCanvas.height - 12],
    ]) {
      ctx.beginPath();
      ctx.arc(bx, by, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = "#09090b";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, collageCanvas.width - 10, collageCanvas.height - 10);
  }

  // 3. Draw Photos
  for (let idx = 0; idx < totalShots; idx++) {
    const img = new Image();
    img.src = shots[idx];
    await new Promise((resolve) => {
      img.onload = resolve;
    });

    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const dx = padding + c * (cellW + gap);
    const dy = padding + r * (cellH + gap);

    drawCroppedSource(ctx, img, img.width, img.height, dx, dy, cellW, cellH);
    ctx.strokeStyle = isFilm ? "#fafafa" : "#09090b";
    ctx.lineWidth = 4;
    ctx.strokeRect(dx, dy, cellW, cellH);
  }

  // 4. Optional PNG Frame Overlay
  if (overlaySrc) {
    const overlayImg = new Image();
    overlayImg.crossOrigin = "anonymous";
    overlayImg.src = overlaySrc;
    const ok = await new Promise<boolean>((resolve) => {
      overlayImg.onload = () => resolve(true);
      overlayImg.onerror = () => resolve(false);
    });
    if (ok) ctx.drawImage(overlayImg, 0, 0, collageCanvas.width, collageCanvas.height);
  }

  // 5. Caption Stamp
  ctx.fillStyle = fg;
  ctx.font = "bold 24px monospace";
  ctx.textAlign = "center";
  const label = caption.trim() || "SNAPBOOTH";
  ctx.fillText(
    `${label} [${layout.rows}x${layout.cols}] // ${new Date().toLocaleDateString()}`,
    collageCanvas.width / 2,
    collageCanvas.height - 32
  );

  // 6. Bake Doodle Strokes & Stickers
  renderStrokesToCanvas(ctx, collageCanvas.width, collageCanvas.height, doodleStrokes);

  for (const s of placedStickers) {
    const stickerImg = new Image();
    stickerImg.crossOrigin = "anonymous";
    stickerImg.src = s.src;
    const loaded = await new Promise<boolean>((resolve) => {
      stickerImg.onload = () => resolve(true);
      stickerImg.onerror = () => resolve(false);
    });
    if (!loaded || stickerImg.width === 0) continue;

    const aspect = stickerImg.height / stickerImg.width;
    const drawW = s.size;
    const drawH = s.size * aspect;
    const cx = s.x * collageCanvas.width;
    const cy = s.y * collageCanvas.height;
    ctx.drawImage(stickerImg, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
  }

  return collageCanvas.toDataURL("image/png");
}
