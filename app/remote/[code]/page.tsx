"use client";

import { Suspense, use, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Check, Copy, UserCheck, UserX } from "lucide-react";
import { useCollabPhotoBooth } from "@/hooks/use-collab-booth";
import { FilterSidebar } from "@/components/camera/filter-sidebar";
import { CameraStage } from "@/components/camera/camera-stage";
import { PrintSlotSidebar } from "@/components/camera/print-slot-sidebar";

function CollabRoomContent({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = use(params);
  const searchParams = useSearchParams();
  const isHost = searchParams.get("host") === "1";
  const [copied, setCopied] = useState(false);

  const booth = useCollabPhotoBooth(code, isHost);

  const copyInviteLink = () => {
    const url = `${window.location.origin}/remote/${code}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <main className="bg-pixel-grid min-h-screen pb-12">
      {/* Top Brutalist Arcade Header with Room Code & Partner Status */}
      <header className="border-b-[3px] border-zinc-950 bg-[#facc15] px-4 py-4">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/remote"
              className="brutal-btn flex h-10 w-10 items-center justify-center bg-white"
              title="Back to 2P Lobby"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="font-pixel text-lg font-bold text-zinc-950 sm:text-xl">
                2P BOOTH // ROOM {code}
              </h1>
              <p className="font-mono text-[11px] font-bold text-zinc-800">
                YOU ARE {isHost ? "PLAYER 1 (ODD SLOTS)" : "PLAYER 2 (EVEN SLOTS)"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={copyInviteLink}
              className="brutal-btn flex items-center gap-1.5 bg-[#22d3ee] px-3 py-1.5 font-pixel text-[11px] font-bold uppercase text-zinc-950"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "COPIED LINK!" : "INVITE LINK"}
            </button>

            <span
              className={`brutal-btn flex items-center gap-1.5 px-3 py-1.5 font-pixel text-[11px] font-bold uppercase ${booth.partnerConnected
                  ? "bg-[#a3e635] text-zinc-950"
                  : "bg-white text-zinc-700"
                }`}
            >
              {booth.partnerConnected ? (
                <>
                  <UserCheck className="h-3.5 w-3.5" /> P2 READY
                </>
              ) : (
                <>
                  <UserX className="h-3.5 w-3.5" /> WAITING P2...
                </>
              )}
            </span>
          </div>
        </div>
      </header>

      {/* Reuses 100% of your existing FilterSidebar, CameraStage & PrintSlotSidebar */}
      <div className="pt-6">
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
      </div>
    </main>
  );
}

export default function CollabRoomPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="bg-pixel-grid flex min-h-screen items-center justify-center">
          <div className="brutal-box bg-[#facc15] px-6 py-4 font-pixel text-sm font-bold uppercase text-zinc-950">
            LOADING 2P BOOTH...
          </div>
        </main>
      }
    >
      <CollabRoomContent params={params} />
    </Suspense>
  );
}
