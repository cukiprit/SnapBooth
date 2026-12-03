import { useEffect, useRef, useState } from "react";
import { CAMERA_FILTERS, type CameraFilter } from "@/lib/filters";
import { GRID_LAYOUTS, type GridLayout } from "@/lib/grid-layouts";
import { FRAME_STYLES, type FrameStyle } from "@/lib/frame-styles";
import {
  CELL_ASPECT,
  FRAME_THEMES,
  TIMER_OPTIONS,
  type FrameTheme,
  type PlacedSticker,
  type TimerDuration,
} from "@/lib/booth-themes";
import { composeGridCollage, drawCroppedSource } from "@/lib/collage-renderer";
import { generateBoothGif } from "@/lib/gif-export";
import { useQrShare } from "@/hooks/use-qr-share";
import type { DoodleStroke } from "@/components/camera/doodle-pad";

export function usePhotoBooth() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const previewContainerRef = useRef<HTMLDivElement | null>(null);

  const [streamError, setStreamError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [mirrorView, setMirrorView] = useState(true);

  const [activeFilter, setActiveFilter] = useState<CameraFilter>(CAMERA_FILTERS[0]);
  const [intensity, setIntensity] = useState<number>(80);
  const [selectedLayout, setSelectedLayout] = useState<GridLayout>(GRID_LAYOUTS[3]);

  const [timerSeconds, setTimerSeconds] = useState<TimerDuration>(3);
  const [captureMode, setCaptureMode] = useState<"single" | "burst">("single");
  const [countdown, setCountdown] = useState<number | null>(null);
  const [flash, setFlash] = useState(false);

  const [doodleActive, setDoodleActive] = useState(false);
  const [doodleStrokes, setDoodleStrokes] = useState<DoodleStroke[]>([]);
  const [penColor, setPenColor] = useState("#f43f5e");
  const [penPixelated, setPenPixelated] = useState(true);
  const [penSize, setPenSize] = useState(0.015);

  const [slots, setSlots] = useState<(string | null)[]>(() =>
    Array(GRID_LAYOUTS[3].totalShots).fill(null)
  );

  const [frameStyle, setFrameStyle] = useState<FrameStyle>(FRAME_STYLES[0]);
  const [frameTheme, setFrameTheme] = useState<FrameTheme>(FRAME_THEMES[0]);
  const [customFrameOverlay, setCustomFrameOverlay] = useState<string | null>(null);
  const [customCaption, setCustomCaption] = useState("SNAPBOOTH.EXE");

  const [stickers, setStickers] = useState<PlacedSticker[]>([]);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [finalOutput, setFinalOutput] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);

  const qr = useQrShare();
  const [qrFileLabel, setQrFileLabel] = useState("PNG STRIP");
  const [isGeneratingQrGif, setIsGeneratingQrGif] = useState(false);

  const validPhotos = slots.filter((s): s is string => Boolean(s));
  const filledCount = validPhotos.length;
  const nextEmptyIndex = slots.findIndex((s) => s === null);
  const isGridFull =
    nextEmptyIndex === -1 && slots.length === selectedLayout.totalShots;

  // 1. Webcam Stream
  useEffect(() => {
    let isCancelled = false;
    let currentStream: MediaStream | null = null;

    async function startCamera() {
      setStreamError(null);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (isCancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        currentStream = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch (err) {
        if (isCancelled) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        setStreamError(
          err instanceof DOMException
            ? `${err.name}: ${err.message}`
            : "Camera access denied or unavailable."
        );
      }
    }

    startCamera();
    return () => {
      isCancelled = true;
      currentStream?.getTracks().forEach((t) => t.stop());
    };
  }, [facingMode]);

  // 2. Real-time Canvas Render Loop
  useEffect(() => {
    function renderFrame() {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas && video.readyState >= 2) {
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (ctx) {
          const vw = video.videoWidth || 1280;
          const vh = video.videoHeight || 720;
          const outH = vh;
          const outW = Math.round(vh * CELL_ASPECT);

          if (canvas.width !== outW || canvas.height !== outH) {
            canvas.width = outW;
            canvas.height = outH;
          }

          ctx.save();
          ctx.filter = activeFilter.cssFilter(intensity);
          if (mirrorView && facingMode === "user") {
            ctx.translate(outW, 0);
            ctx.scale(-1, 1);
          }
          drawCroppedSource(ctx, video, vw, vh, 0, 0, outW, outH);
          ctx.restore();

          if (activeFilter.effect === "mirror") {
            const halfW = Math.floor(outW / 2);
            const leftHalf = ctx.getImageData(0, 0, halfW, outH);
            ctx.save();
            ctx.translate(outW, 0);
            ctx.scale(-1, 1);
            const tmp = document.createElement("canvas");
            tmp.width = halfW;
            tmp.height = outH;
            tmp.getContext("2d")?.putImageData(leftHalf, 0, 0);
            ctx.drawImage(tmp, 0, 0);
            ctx.restore();
          } else if (activeFilter.effect === "pixelate") {
            const block = Math.max(4, Math.floor((intensity / 100) * 24));
            const sw = Math.max(1, Math.floor(outW / block));
            const sh = Math.max(1, Math.floor(outH / block));
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(canvas, 0, 0, outW, outH, 0, 0, sw, sh);
            ctx.drawImage(canvas, 0, 0, sw, sh, 0, 0, outW, outH);
            ctx.imageSmoothingEnabled = true;
          } else if (activeFilter.effect === "duotone") {
            const imgData = ctx.getImageData(0, 0, outW, outH);
            const d = imgData.data;
            for (let i = 0; i < d.length; i += 4) {
              const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
              d[i] = lum > 128 ? 255 : lum * 1.5;
              d[i + 1] = lum > 160 ? (lum - 160) * 2.5 : 20;
              d[i + 2] = lum < 128 ? 220 - lum : 40;
            }
            ctx.putImageData(imgData, 0, 0);
          } else if (activeFilter.effect === "crt") {
            ctx.fillStyle = `rgba(9, 9, 11, ${(intensity / 100) * 0.35})`;
            for (let y = 0; y < outH; y += 4) ctx.fillRect(0, y, outW, 2);
          } else if (activeFilter.effect === "vhs") {
            const shift = Math.max(2, Math.round((intensity / 100) * 14));
            const imgData = ctx.getImageData(0, 0, outW, outH);
            const src = new Uint8ClampedArray(imgData.data);
            const dst = imgData.data;
            for (let y = 0; y < outH; y++) {
              for (let x = 0; x < outW; x++) {
                const idx = (y * outW + x) * 4;
                dst[idx] = src[(y * outW + Math.max(0, x - shift)) * 4];
                dst[idx + 2] =
                  src[(y * outW + Math.min(outW - 1, x + shift)) * 4 + 2];
              }
            }
            ctx.putImageData(imgData, 0, 0);
          } else if (activeFilter.effect === "thermal") {
            const imgData = ctx.getImageData(0, 0, outW, outH);
            const d = imgData.data;
            for (let i = 0; i < d.length; i += 4) {
              const lum =
                (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
              if (lum < 0.25) {
                d[i] = 20;
                d[i + 1] = 10;
                d[i + 2] = Math.round(lum * 4 * 220);
              } else if (lum < 0.5) {
                const t = (lum - 0.25) * 4;
                d[i] = Math.round(t * 220);
                d[i + 1] = 20;
                d[i + 2] = Math.round((1 - t) * 220);
              } else if (lum < 0.75) {
                const t = (lum - 0.5) * 4;
                d[i] = 250;
                d[i + 1] = Math.round(t * 220);
                d[i + 2] = 10;
              } else {
                const t = (lum - 0.75) * 4;
                d[i] = 255;
                d[i + 1] = 240;
                d[i + 2] = Math.round(t * 255);
              }
            }
            ctx.putImageData(imgData, 0, 0);
          } else if (activeFilter.effect === "halftone") {
            const step = Math.max(6, Math.round(14 - (intensity / 100) * 6));
            const imgData = ctx.getImageData(0, 0, outW, outH);
            const d = imgData.data;
            ctx.fillStyle = "#fffbeb";
            ctx.fillRect(0, 0, outW, outH);
            ctx.fillStyle = "#09090b";
            for (let y = 0; y < outH; y += step) {
              for (let x = 0; x < outW; x += step) {
                const idx = (y * outW + x) * 4;
                const lum =
                  (0.299 * d[idx] + 0.587 * d[idx + 1] + 0.114 * d[idx + 2]) /
                  255;
                const radius = ((1 - lum) * step) / 2;
                if (radius > 0.6) {
                  ctx.beginPath();
                  ctx.arc(x + step / 2, y + step / 2, radius, 0, Math.PI * 2);
                  ctx.fill();
                }
              }
            }
          }
        }
      }
      animFrameRef.current = requestAnimationFrame(renderFrame);
    }

    animFrameRef.current = requestAnimationFrame(renderFrame);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [activeFilter, intensity, mirrorView, facingMode]);

  // 3. Recompose Collage Output
  useEffect(() => {
    let cancelled = false;
    if (
      slots.length === selectedLayout.totalShots &&
      validPhotos.length === selectedLayout.totalShots
    ) {
      composeGridCollage({
        shots: validPhotos,
        layout: selectedLayout,
        style: frameStyle,
        theme: frameTheme,
        overlaySrc: customFrameOverlay,
        caption: customCaption,
        placedStickers: stickers,
        doodleStrokes,
      }).then((url) => {
        if (!cancelled) setFinalOutput(url);
      });
    } else {
      setFinalOutput(null);
    }
    return () => {
      cancelled = true;
    };
  }, [
    slots,
    validPhotos,
    selectedLayout,
    frameStyle,
    frameTheme,
    customFrameOverlay,
    customCaption,
    stickers,
    doodleStrokes,
  ]);

  const cycleTimer = () => {
    setTimerSeconds((prev) => {
      const idx = TIMER_OPTIONS.indexOf(prev);
      return TIMER_OPTIONS[(idx + 1) % TIMER_OPTIONS.length];
    });
  };

  const handleSelectLayout = (layout: GridLayout) => {
    if (isCapturing) return;
    setSelectedLayout(layout);
    setSlots((prev) => {
      const next = Array(layout.totalShots).fill(null);
      for (let i = 0; i < Math.min(prev.length, layout.totalShots); i++) {
        next[i] = prev[i];
      }
      return next;
    });
  };

  const handleCapture = async () => {
    if (isCapturing || isGridFull) return;
    setIsCapturing(true);

    try {
      const emptyIndices = slots
        .map((val, idx) => (val === null ? idx : -1))
        .filter((idx) => idx !== -1);
      if (emptyIndices.length === 0) return;

      const targets =
        captureMode === "single" ? [emptyIndices[0]] : emptyIndices;

      for (let i = 0; i < targets.length; i++) {
        const waitSec = timerSeconds > 0 ? timerSeconds : i > 0 ? 1 : 0;
        if (waitSec > 0) {
          await new Promise<void>((resolve) => {
            let cur = waitSec;
            setCountdown(cur);
            const id = setInterval(() => {
              cur -= 1;
              if (cur <= 0) {
                clearInterval(id);
                setCountdown(null);
                resolve();
              } else {
                setCountdown(cur);
              }
            }, 1000);
          });
        }

        const canvas = canvasRef.current;
        if (canvas) {
          setFlash(true);
          setTimeout(() => setFlash(false), 180);
          const shot = canvas.toDataURL("image/png");
          setSlots((prev) => {
            const updated = [...prev];
            updated[targets[i]] = shot;
            return updated;
          });
        }
      }
    } finally {
      setIsCapturing(false);
    }
  };

  const handleDeleteSlot = (idx: number) => {
    if (isCapturing) return;
    setSlots((prev) => {
      const updated = [...prev];
      updated[idx] = null;
      return updated;
    });
  };

  const handleResetAll = () => {
    if (isCapturing) return;
    setSlots(Array(selectedLayout.totalShots).fill(null));
    setFinalOutput(null);
    setStickers([]);
    setDoodleStrokes([]);
    setDoodleActive(false);
  };

  const addPngSticker = (src: string) => {
    setStickers((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random()}`,
        src,
        x: 0.45 + Math.random() * 0.1,
        y: 0.45 + Math.random() * 0.1,
        size: 160,
      },
    ]);
  };

  const handleUploadCustomPng = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") addPngSticker(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (doodleActive || !draggingId || !previewContainerRef.current) return;
    const rect = previewContainerRef.current.getBoundingClientRect();
    const nx = Math.min(0.95, Math.max(0.05, (e.clientX - rect.left) / rect.width));
    const ny = Math.min(0.95, Math.max(0.05, (e.clientY - rect.top) / rect.height));
    setStickers((prev) =>
      prev.map((s) => (s.id === draggingId ? { ...s, x: nx, y: ny } : s))
    );
  };

  const downloadImage = () => {
    if (!finalOutput) return;
    const link = document.createElement("a");
    link.download = `snapbooth-${selectedLayout.id}-${Date.now()}.png`;
    link.href = finalOutput;
    link.click();
  };

  const handleSharePngQr = async () => {
    if (!finalOutput) return;
    const blob = await (await fetch(finalOutput)).blob();
    setQrFileLabel(`PNG (${selectedLayout.id})`);
    await qr.startQrShare(
      blob,
      `snapbooth-${selectedLayout.id}-${Date.now()}.png`,
      customCaption || "SNAPBOOTH.EXE"
    );
  };

  const handleShareGifQr = async () => {
    if (validPhotos.length < 2 || isGeneratingQrGif) return;
    setIsGeneratingQrGif(true);
    try {
      setQrFileLabel("ANIMATED GIF");
      const blob = await generateBoothGif({
        photos: validPhotos,
        canvasFilter: "none",
        boomerang: true,
        width: 480,
        height: 360,
      });
      await qr.startQrShare(
        blob,
        `snapbooth-gif-${Date.now()}.gif`,
        customCaption || "SNAPBOOTH.EXE"
      );
    } finally {
      setIsGeneratingQrGif(false);
    }
  };

  return {
    videoRef,
    canvasRef,
    previewContainerRef,
    streamError,
    facingMode,
    setFacingMode,
    mirrorView,
    setMirrorView,
    activeFilter,
    setActiveFilter,
    intensity,
    setIntensity,
    selectedLayout,
    handleSelectLayout,
    timerSeconds,
    cycleTimer,
    captureMode,
    setCaptureMode,
    countdown,
    flash,
    doodleActive,
    setDoodleActive,
    doodleStrokes,
    setDoodleStrokes,
    penColor,
    setPenColor,
    penPixelated,
    setPenPixelated,
    penSize,
    setPenSize,
    slots,
    setSlots,
    validPhotos,
    filledCount,
    nextEmptyIndex,
    isGridFull,
    frameStyle,
    setFrameStyle,
    frameTheme,
    setFrameTheme,
    customFrameOverlay,
    setCustomFrameOverlay,
    customCaption,
    setCustomCaption,
    stickers,
    setStickers,
    setDraggingId,
    finalOutput,
    isCapturing,
    handleCapture,
    handleDeleteSlot,
    handleResetAll,
    addPngSticker,
    handleUploadCustomPng,
    handlePointerMove,
    downloadImage,
    qr,
    qrFileLabel,
    isGeneratingQrGif,
    handleSharePngQr,
    handleShareGifQr,
  };
}
