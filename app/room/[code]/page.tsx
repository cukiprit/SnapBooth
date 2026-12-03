"use client";

import { use } from "react";
import { useSearchParams } from "next/navigation";
import { Camera, Copy, Download, Sparkles, UserCheck, UserX } from "lucide-react";
import { useCollabBooth, BoothFilter } from "@/hooks/use-collab-booth";

const FILTERS: { label: string; value: BoothFilter }[] = [
  { label: "RAW", value: "none" },
  { label: "B&W NOIR", value: "grayscale(100%) contrast(1.15)" },
  { label: "VINTAGE", value: "sepia(0.45) contrast(1.05)" },
  { label: "VIVID", value: "saturate(1.35) contrast(1.1)" },
];

export default function BoothRoomPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const searchParams = useSearchParams();
  const isHost = searchParams.get("host") === "1";

  const {
    videoRef,
    partnerConnected,
    filter,
    changeFilter,
    countdown,
    currentShot,
    isShooting,
    stripUrl,
    clearStrip,
    triggerStart,
  } = useCollabBooth(code, isHost);

  const copyInviteLink = () => {
    const url = `${window.location.origin}/room/${code}`;
    navigator.clipboard.writeText(url);
  };

  return (
    <main className="min-h-screen bg-zinc-950 p-6 text-zinc-100">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Top Room Status Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-900/80 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-bold text-amber-400">ROOM: {code}</span>
            <button
              onClick={copyInviteLink}
              className="flex items-center gap-1.5 rounded-lg bg-zinc-800 px-3 py-1 font-mono text-xs hover:bg-zinc-700"
            >
              <Copy className="h-3.5 w-3.5" /> COPY LINK
            </button>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs">
            {partnerConnected ? (
              <span className="flex items-center gap-1.5 text-emerald-400">
                <UserCheck className="h-4 w-4" /> PARTNER READY
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-zinc-400">
                <UserX className="h-4 w-4" /> WAITING FOR PARTNER...
              </span>
            )}
          </div>
        </header>

        {/* Camera Preview Stage */}
        <div className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            style={{ filter }}
            className="aspect-[4/3] w-full -scale-x-100 object-cover"
          />

          {/* Synchronized Countdown Overlay */}
          {countdown !== null && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/45">
              <span className="font-mono text-sm font-bold text-amber-300">
                POSE {currentShot} OF 4
              </span>
              <span className="font-mono text-8xl font-black text-white">{countdown}</span>
            </div>
          )}
        </div>

        {/* Filter & Shutter Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-900 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Sparkles className="mr-1 h-4 w-4 text-amber-400" />
            {FILTERS.map((f) => (
              <button
                key={f.label}
                onClick={() => changeFilter(f.value)}
                disabled={isShooting}
                className={`rounded-lg px-3 py-1.5 font-mono text-xs font-bold transition ${filter === f.value
                    ? "bg-amber-400 text-zinc-950"
                    : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                  }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <button
            onClick={triggerStart}
            disabled={!partnerConnected || isShooting}
            className="flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-3 font-mono text-xs font-bold text-zinc-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Camera className="h-4 w-4" />
            {isShooting ? "SHOOTING..." : "SNAP 4-POSE STRIP"}
          </button>
        </div>

        {/* Completed Strip Modal / Preview */}
        {stripUrl && (
          <div className="space-y-4 rounded-2xl border border-amber-400/40 bg-zinc-900 p-6 text-center">
            <h2 className="font-mono text-sm font-bold text-amber-400">
              YOUR COLLABORATIVE STRIP IS READY
            </h2>
            <img
              src={stripUrl}
              alt="Collaborative Photo Strip"
              className="mx-auto max-h-[540px] rounded-lg border border-zinc-700"
            />
            <div className="flex justify-center gap-3">
              <a
                href={stripUrl}
                download={`dualbooth-${code}-${Date.now()}.jpg`}
                className="flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 font-mono text-xs font-bold text-zinc-950"
              >
                <Download className="h-4 w-4" /> DOWNLOAD STRIP
              </a>
              <button
                onClick={clearStrip}
                className="rounded-xl bg-zinc-800 px-5 py-2.5 font-mono text-xs font-bold hover:bg-zinc-700"
              >
                TAKE ANOTHER
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
