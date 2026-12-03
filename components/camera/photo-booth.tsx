"use client";

import { usePhotoBooth } from "@/hooks/use-photo-booth";
import { FilterSidebar } from "./filter-sidebar";
import { CameraStage } from "./camera-stage";
import { PrintSlotSidebar } from "./print-slot-sidebar";

type BoothController = ReturnType<typeof usePhotoBooth>;

export function PhotoBooth({
  boothOverride,
}: {
  boothOverride?: BoothController;
}) {
  const defaultBooth = usePhotoBooth();
  const booth = boothOverride ?? defaultBooth;

  return (
    <div className="mx-auto grid max-w-7xl gap-4 px-4 py-4 lg:grid-cols-[230px_1fr_360px] lg:items-start">
      <FilterSidebar
        activeFilter={booth.activeFilter}
        onSelectFilter={booth.setActiveFilter}
        intensity={booth.intensity}
        onIntensityChange={booth.setIntensity}
      />

      <CameraStage
        videoRef={booth.videoRef}
        canvasRef={booth.canvasRef}
        activeFilterName={booth.activeFilter.name}
        selectedLayout={booth.selectedLayout}
        onSelectLayout={booth.handleSelectLayout}
        timerSeconds={booth.timerSeconds}
        onCycleTimer={booth.cycleTimer}
        captureMode={booth.captureMode}
        onToggleCaptureMode={() =>
          booth.setCaptureMode((m) => (m === "single" ? "burst" : "single"))
        }
        mirrorView={booth.mirrorView}
        onToggleMirror={() => booth.setMirrorView((m) => !m)}
        onSwitchFacing={() =>
          booth.setFacingMode((f) => (f === "user" ? "environment" : "user"))
        }
        filledCount={booth.filledCount}
        nextEmptyIndex={booth.nextEmptyIndex}
        isGridFull={booth.isGridFull}
        isCapturing={booth.isCapturing}
        flash={booth.flash}
        countdown={booth.countdown}
        streamError={booth.streamError}
        onCapture={booth.handleCapture}
      />

      <PrintSlotSidebar booth={booth} />
    </div>
  );
}
