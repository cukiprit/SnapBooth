export interface PairedShot {
  shotIndex: number;
  hostDataUrl: string;
  guestDataUrl: string;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export async function renderCollabStrip(
  shots: PairedShot[],
  roomCode: string,
  frameColor = "#18181b"
): Promise<string> {
  const cellW = 480;
  const cellH = 360;
  const gap = 16;
  const padding = 32;
  const footerH = 72;

  const canvasW = padding * 2 + cellW * 2 + gap;
  const canvasH = padding * 2 + shots.length * cellH + (shots.length - 1) * gap + footerH;

  const canvas = document.createElement("canvas");
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext("2d")!;

  // Background strip frame
  ctx.fillStyle = frameColor;
  ctx.fillRect(0, 0, canvasW, canvasH);

  for (let i = 0; i < shots.length; i++) {
    const { hostDataUrl, guestDataUrl } = shots[i];
    const [hostImg, guestImg] = await Promise.all([
      loadImage(hostDataUrl),
      loadImage(guestDataUrl),
    ]);

    const y = padding + i * (cellH + gap);
    ctx.drawImage(hostImg, padding, y, cellW, cellH);
    ctx.drawImage(guestImg, padding + cellW + gap, y, cellW, cellH);
  }

  // Strip footer branding & date
  const dateStr = new Date().toLocaleDateString("en-CA");
  ctx.fillStyle = "#f4f4f5";
  ctx.font = "bold 20px monospace";
  ctx.fillText(`DUALBOOTH.EXE // ROOM ${roomCode}`, padding, canvasH - 30);

  ctx.fillStyle = "#a1a1aa";
  ctx.font = "16px monospace";
  ctx.textAlign = "right";
  ctx.fillText(dateStr, canvasW - padding, canvasH - 30);

  return canvas.toDataURL("image/jpeg", 0.92);
}
