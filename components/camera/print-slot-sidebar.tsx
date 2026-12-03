import { Download, Trash2, X, QrCode } from "lucide-react";
import { FRAME_STYLES } from "@/lib/frame-styles";
import {
  BUILTIN_PNG_STICKERS,
  FRAME_THEMES,
} from "@/lib/booth-themes";
import { DoodleOverlay, DoodleToolbar } from "./doodle-pad";
import { GifExportControls } from "./gif-export-controls";
import { QrShareModal } from "./qr-share-modal";
import type { usePhotoBooth } from "@/hooks/use-photo-booth";

type BoothState = ReturnType<typeof usePhotoBooth>;

export function PrintSlotSidebar({ booth }: { booth: BoothState }) {
  return (
    <aside className="brutal-box order-3 space-y-2.5 bg-white p-3.5">
      <div className="flex items-center justify-between border-b-[3px] border-zinc-950 pb-2">
        <h2 className="font-pixel text-xs font-bold uppercase">PRINT SLOT</h2>
        {booth.filledCount > 0 && (
          <button
            type="button"
            onClick={booth.handleResetAll}
            className="brutal-btn flex items-center gap-1 bg-zinc-100 px-2 py-1 font-pixel text-[10px] font-bold uppercase"
          >
            <Trash2 className="h-3 w-3" />
            RESET ALL
          </button>
        )}
      </div>

      {/* 1. Final Printed Collage Preview */}
      <div className="flex min-h-[200px] items-center justify-center border-[3px] border-dashed border-zinc-950 bg-[#fffbeb] p-2.5">
        {booth.finalOutput ? (
          <div
            ref={booth.previewContainerRef}
            onPointerMove={booth.handlePointerMove}
            onPointerUp={() => booth.setDraggingId(null)}
            onPointerLeave={() => booth.setDraggingId(null)}
            className="relative inline-block touch-none select-none"
          >
            <img
              src={booth.finalOutput}
              alt="Captured grid collage"
              draggable={false}
              className="max-h-[280px] border-[3px] border-zinc-950 shadow-[4px_4px_0px_#09090b]"
            />

            <DoodleOverlay
              active={booth.doodleActive}
              strokes={booth.doodleStrokes}
              onAddStroke={(s) => booth.setDoodleStrokes((p) => [...p, s])}
              color={booth.penColor}
              brushSize={booth.penSize}
              pixelated={booth.penPixelated}
            />

            {booth.stickers.map((s) => (
              <button
                key={s.id}
                type="button"
                onPointerDown={(e) => {
                  if (booth.doodleActive) return;
                  e.stopPropagation();
                  booth.setDraggingId(s.id);
                }}
                onDoubleClick={() => {
                  if (booth.doodleActive) return;
                  booth.setStickers((p) => p.filter((item) => item.id !== s.id));
                }}
                title="Drag to move • Double-click to remove"
                style={{
                  left: `${s.x * 100}%`,
                  top: `${s.y * 100}%`,
                  width: "48px",
                  height: "48px",
                }}
                className={`absolute z-30 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-transparent ${booth.doodleActive
                    ? "pointer-events-none"
                    : "cursor-grab hover:border-zinc-950/50 active:cursor-grabbing"
                  }`}
              />
            ))}
          </div>
        ) : (
          <div className="w-full space-y-2 text-center">
            <p className="font-pixel text-[11px] text-zinc-500">
              SHOOT SLOT #{booth.nextEmptyIndex + 1} OF{" "}
              {booth.selectedLayout.totalShots}
            </p>
            <div
              className="mx-auto grid max-w-[230px] gap-1.5"
              style={{
                gridTemplateColumns: `repeat(${booth.selectedLayout.cols}, minmax(0, 1fr))`,
              }}
            >
              {booth.slots.map((shot, idx) => (
                <div
                  key={idx}
                  className="relative flex aspect-[4/3] items-center justify-center overflow-hidden border-2 border-zinc-950 bg-white font-pixel text-[10px] font-bold text-zinc-400"
                >
                  {shot ? (
                    <>
                      <img
                        src={shot}
                        alt={`Slot ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => booth.handleDeleteSlot(idx)}
                        className="absolute top-0.5 right-0.5 flex h-5 w-5 items-center justify-center border border-zinc-950 bg-[#f43f5e] text-white"
                      >
                        <X className="h-3 w-3 stroke-[3]" />
                      </button>
                    </>
                  ) : (
                    `#${idx + 1}`
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 2. Stickers & Doodle Toolbar */}
      {booth.finalOutput && (
        <div className="space-y-1.5 border-2 border-zinc-950 bg-[#fffbeb] p-2">
          <div className="flex items-center justify-between">
            <span className="font-pixel text-[10px] font-bold uppercase">
              STICKERS (DRAG / DBL-CLICK DEL):
            </span>
            {booth.stickers.length > 0 && (
              <button
                type="button"
                onClick={() => booth.setStickers([])}
                className="font-pixel text-[10px] font-bold text-[#f43f5e] underline"
              >
                CLEAR
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {BUILTIN_PNG_STICKERS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => booth.addPngSticker(item.src)}
                className="brutal-btn flex h-9 flex-1 items-center justify-center bg-white p-1 hover:bg-[#fef08a]"
                title={item.label}
              >
                <img
                  src={item.src}
                  alt={item.label}
                  className="h-6 w-6 object-contain"
                />
              </button>
            ))}

            <label className="brutal-btn flex h-9 cursor-pointer items-center justify-center bg-[#22d3ee] px-2.5 font-pixel text-[10px] font-bold uppercase text-zinc-950">
              + PNG
              <input
                type="file"
                accept="image/png,image/webp,image/gif"
                onChange={booth.handleUploadCustomPng}
                className="hidden"
              />
            </label>
          </div>

          {booth.stickers.length > 0 && (
            <div className="flex items-center gap-2 pt-0.5">
              <span className="font-pixel text-[10px] font-bold uppercase">
                SIZE:
              </span>
              <input
                type="range"
                min={60}
                max={360}
                value={booth.stickers[booth.stickers.length - 1].size}
                onChange={(e) => {
                  const nextSize = Number(e.target.value);
                  booth.setStickers((prev) =>
                    prev.map((st, idx) =>
                      idx === prev.length - 1 ? { ...st, size: nextSize } : st
                    )
                  );
                }}
                className="w-full accent-zinc-950"
              />
            </div>
          )}

          <DoodleToolbar
            active={booth.doodleActive}
            onToggleActive={() => booth.setDoodleActive((a) => !a)}
            color={booth.penColor}
            onChangeColor={booth.setPenColor}
            pixelated={booth.penPixelated}
            onTogglePixelated={() => booth.setPenPixelated((p) => !p)}
            brushSize={booth.penSize}
            onChangeBrushSize={booth.setPenSize}
            canUndo={booth.doodleStrokes.length > 0}
            onUndo={() => booth.setDoodleStrokes((prev) => prev.slice(0, -1))}
            onClear={() => booth.setDoodleStrokes([])}
          />
        </div>
      )}

      {/* 3. Export & QR Share Buttons */}
      <div className="space-y-2">
        <button
          type="button"
          disabled={!booth.finalOutput}
          onClick={booth.downloadImage}
          className="brutal-btn flex h-10 w-full items-center justify-center gap-2 bg-[#a3e635] font-pixel text-xs font-bold uppercase text-zinc-950 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Download className="h-4 w-4" />
          SAVE PNG ({booth.selectedLayout.id})
        </button>

        <GifExportControls
          capturedPhotos={booth.validPhotos}
          activeCanvasFilter="none"
        />

        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <button
            type="button"
            disabled={!booth.finalOutput}
            onClick={booth.handleSharePngQr}
            className="brutal-btn flex h-9 items-center justify-center gap-1.5 bg-white px-2 font-pixel text-[10px] font-bold uppercase text-zinc-950 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <QrCode className="h-3.5 w-3.5" />
            QR PNG
          </button>

          <button
            type="button"
            disabled={booth.validPhotos.length < 2 || booth.isGeneratingQrGif}
            onClick={booth.handleShareGifQr}
            className="brutal-btn flex h-9 items-center justify-center gap-1.5 bg-[#fef08a] px-2 font-pixel text-[10px] font-bold uppercase text-zinc-950 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <QrCode className="h-3.5 w-3.5" />
            {booth.isGeneratingQrGif ? "ENCODING..." : "QR GIF"}
          </button>
        </div>
      </div>

      <QrShareModal
        shareUrl={booth.qr.shareUrl}
        status={booth.qr.status}
        errorMsg={booth.qr.errorMsg}
        fileLabel={booth.qrFileLabel}
        onClose={booth.qr.closeShare}
      />

      {/* 4. Frame Style & Paper Theme Selectors */}
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <label className="block font-pixel text-[10px] font-bold uppercase">
            FRAME STYLE:
          </label>
          <select
            value={booth.frameStyle.id}
            onChange={(e) => {
              const found = FRAME_STYLES.find((st) => st.id === e.target.value);
              if (found) booth.setFrameStyle(found);
            }}
            className="brutal-btn h-8 w-full cursor-pointer bg-[#facc15] px-2 font-pixel text-[10px] font-bold uppercase text-zinc-950"
          >
            {FRAME_STYLES.map((st) => (
              <option key={st.id} value={st.id} className="bg-white">
                {st.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="block font-pixel text-[10px] font-bold uppercase">
            PAPER THEME:
          </label>
          <div className="flex items-center gap-1.5">
            <span
              className="h-8 w-8 shrink-0 border-2 border-zinc-950"
              style={{
                backgroundColor: booth.frameTheme.bg,
                backgroundImage: booth.frameTheme.swatch,
                backgroundSize: "8px 8px",
              }}
            />
            <select
              value={booth.frameTheme.id}
              onChange={(e) => {
                const found = FRAME_THEMES.find((t) => t.id === e.target.value);
                if (found) booth.setFrameTheme(found);
              }}
              className="brutal-btn h-8 w-full cursor-pointer bg-white px-2 font-pixel text-[10px] font-bold uppercase text-zinc-950 focus:bg-[#22d3ee]"
            >
              {FRAME_THEMES.map((theme) => (
                <option key={theme.id} value={theme.id}>
                  {theme.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 5. Frame Text & Custom Frame PNG */}
      <div className="grid grid-cols-[1fr_auto] items-end gap-1.5">
        <div className="space-y-1">
          <label className="block font-pixel text-[10px] font-bold uppercase">
            FRAME TEXT:
          </label>
          <input
            type="text"
            maxLength={28}
            value={booth.customCaption}
            onChange={(e) => booth.setCustomCaption(e.target.value)}
            placeholder="CAPTION..."
            className="h-8 w-full border-2 border-zinc-950 bg-[#fffbeb] px-2 font-mono text-xs font-bold uppercase focus:bg-[#fef08a] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1">
          <label className="brutal-btn flex h-8 cursor-pointer items-center justify-center bg-[#fffbeb] px-2 font-pixel text-[10px] font-bold uppercase hover:bg-[#fef08a]">
            {booth.customFrameOverlay ? "PNG ✓" : "+ FRAME"}
            <input
              type="file"
              accept="image/png,image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result === "string") {
                    booth.setCustomFrameOverlay(reader.result);
                  }
                };
                reader.readAsDataURL(file);
                e.target.value = "";
              }}
              className="hidden"
            />
          </label>
          {booth.customFrameOverlay && (
            <button
              type="button"
              onClick={() => booth.setCustomFrameOverlay(null)}
              className="brutal-btn flex h-8 items-center justify-center bg-[#f43f5e] px-2 font-pixel text-[10px] font-bold text-white"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* 6. Individual Slot Retake Strip */}
      {booth.finalOutput && (
        <div className="space-y-1">
          <p className="font-pixel text-[10px] font-bold uppercase text-zinc-700">
            RETAKE A SLOT (CLICK ✕):
          </p>
          <div
            className="grid gap-1.5"
            style={{
              gridTemplateColumns: `repeat(${booth.selectedLayout.cols}, minmax(0, 1fr))`,
            }}
          >
            {booth.slots.map((shot, idx) => (
              <div
                key={idx}
                className="relative flex aspect-[4/3] items-center justify-center overflow-hidden border-2 border-zinc-950 bg-[#fffbeb]"
              >
                {shot && (
                  <>
                    <img
                      src={shot}
                      alt={`Slot ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => booth.handleDeleteSlot(idx)}
                      className="absolute top-0.5 right-0.5 flex h-5 w-5 items-center justify-center border border-zinc-950 bg-[#f43f5e] text-white"
                    >
                      <X className="h-3 w-3 stroke-[3]" />
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
