import {
  Camera,
  FlipHorizontal,
  RefreshCw,
  Timer,
  LayoutGrid,
  Zap,
} from "lucide-react";
import { GRID_LAYOUTS, type GridLayout } from "@/lib/grid-layouts";
import type { TimerDuration } from "@/lib/booth-themes";

interface CameraStageProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  activeFilterName: string;
  selectedLayout: GridLayout;
  onSelectLayout: (layout: GridLayout) => void;
  timerSeconds: TimerDuration;
  onCycleTimer: () => void;
  captureMode: "single" | "burst";
  onToggleCaptureMode: () => void;
  mirrorView: boolean;
  onToggleMirror: () => void;
  onSwitchFacing: () => void;
  filledCount: number;
  nextEmptyIndex: number;
  isGridFull: boolean;
  isCapturing: boolean;
  flash: boolean;
  countdown: number | null;
  streamError: string | null;
  onCapture: () => void;
}

export function CameraStage({
  videoRef,
  canvasRef,
  activeFilterName,
  selectedLayout,
  onSelectLayout,
  timerSeconds,
  onCycleTimer,
  captureMode,
  onToggleCaptureMode,
  mirrorView,
  onToggleMirror,
  onSwitchFacing,
  filledCount,
  nextEmptyIndex,
  isGridFull,
  isCapturing,
  flash,
  countdown,
  streamError,
  onCapture,
}: CameraStageProps) {
  const remainingSlots = selectedLayout.totalShots - filledCount;

  return (
    <div className="order-1 space-y-3 lg:order-2">
      <div className="brutal-box flex flex-wrap items-center justify-between gap-2 bg-white p-2.5">
        <div className="flex flex-wrap items-center gap-1">
          <span className="mr-1 flex items-center gap-1 font-pixel text-[11px] font-bold uppercase">
            <LayoutGrid className="h-3.5 w-3.5" />
            GRID:
          </span>
          {GRID_LAYOUTS.map((layout) => (
            <button
              key={layout.id}
              type="button"
              disabled={isCapturing}
              onClick={() => onSelectLayout(layout)}
              className={`brutal-btn px-2 py-1 font-pixel text-[11px] font-bold uppercase ${selectedLayout.id === layout.id
                  ? "bg-[#22d3ee] text-zinc-950"
                  : "bg-[#fffbeb] text-zinc-800 hover:bg-zinc-100"
                }`}
            >
              {layout.id}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={isCapturing}
            onClick={onCycleTimer}
            className={`brutal-btn flex items-center gap-1 px-2 py-1 font-pixel text-[11px] font-bold uppercase ${timerSeconds > 0
                ? "bg-[#a3e635] text-zinc-950"
                : "bg-white text-zinc-600"
              }`}
          >
            <Timer className="h-3.5 w-3.5" />
            {timerSeconds === 0 ? "OFF" : `${timerSeconds}S`}
          </button>

          <button
            type="button"
            disabled={isCapturing}
            onClick={onToggleCaptureMode}
            className={`brutal-btn flex items-center gap-1 px-2 py-1 font-pixel text-[11px] font-bold uppercase ${captureMode === "burst"
                ? "bg-[#facc15] text-zinc-950"
                : "bg-white text-zinc-800"
              }`}
          >
            <Zap className="h-3.5 w-3.5" />
            {captureMode === "burst" ? "BURST" : "SINGLE"}
          </button>

          <button
            type="button"
            onClick={onToggleMirror}
            className={`brutal-btn flex items-center gap-1 px-2 py-1 font-pixel text-[11px] font-bold uppercase ${mirrorView
                ? "bg-[#a3e635] text-zinc-950"
                : "bg-white text-zinc-600"
              }`}
          >
            <FlipHorizontal className="h-3.5 w-3.5" />
            FLIP
          </button>

          <button
            type="button"
            onClick={onSwitchFacing}
            title="Switch camera"
            className="brutal-btn bg-white p-1.5 text-zinc-950"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* CRT Monitor Viewport */}
      <div className="brutal-box relative overflow-hidden bg-zinc-950">
        <div className="flex items-center justify-between border-b-[3px] border-zinc-950 bg-zinc-900 px-3 py-1.5 text-white">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 border border-black bg-[#f43f5e]" />
            <span className="h-2.5 w-2.5 border border-black bg-[#facc15]" />
            <span className="h-2.5 w-2.5 border border-black bg-[#a3e635]" />
            <span className="ml-2 font-pixel text-[11px] uppercase tracking-wider text-zinc-300">
              CAM_FEED // {activeFilterName}
            </span>
          </div>
          <span className="font-pixel text-[11px] text-[#facc15]">
            {captureMode.toUpperCase()} • SLOT {filledCount}/
            {selectedLayout.totalShots}
          </span>
        </div>

        <div className="relative flex items-center justify-center bg-zinc-950">
          <video ref={videoRef} playsInline muted className="hidden" />
          <canvas
            ref={canvasRef}
            className="aspect-[4/3] max-h-[380px] w-full object-contain"
          />

          <div className="crt-scanlines pointer-events-none absolute inset-0" />
          <div className="pointer-events-none absolute top-3 left-3 h-5 w-5 border-t-[3px] border-l-[3px] border-[#facc15]" />
          <div className="pointer-events-none absolute top-3 right-3 h-5 w-5 border-t-[3px] border-r-[3px] border-[#facc15]" />
          <div className="pointer-events-none absolute bottom-3 left-3 h-5 w-5 border-b-[3px] border-l-[3px] border-[#facc15]" />
          <div className="pointer-events-none absolute bottom-3 right-3 h-5 w-5 border-b-[3px] border-r-[3px] border-[#facc15]" />

          {flash && <div className="pointer-events-none absolute inset-0 bg-white" />}

          {countdown !== null && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/45">
              <div className="brutal-box bg-[#facc15] px-8 py-4 font-pixel text-6xl font-bold text-zinc-950">
                {countdown}
              </div>
            </div>
          )}

          {streamError && (
            <div className="absolute inset-0 flex items-center justify-center bg-zinc-950/95 p-6 text-center font-mono text-sm text-[#f43f5e]">
              [ERROR] {streamError}
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        disabled={isCapturing || isGridFull || Boolean(streamError)}
        onClick={onCapture}
        className="brutal-btn flex h-14 w-full items-center justify-center gap-3 bg-[#f43f5e] font-pixel text-sm font-bold uppercase tracking-wider text-white disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Camera className="h-5 w-5" />
        {isCapturing
          ? `SHOOTING SLOT #${nextEmptyIndex + 1}...`
          : isGridFull
            ? "GRID FULL! DELETE A SHOT OR SAVE"
            : captureMode === "burst"
              ? `BURST SHOOT (${remainingSlots} ${remainingSlots === 1 ? "SLOT" : "SLOTS"} LEFT)`
              : `CAPTURE SLOT #${nextEmptyIndex + 1} (${filledCount}/${selectedLayout.totalShots})`}
      </button>
    </div>
  );
}
