"use client";

import { useEffect, useRef, useState, useCallback, type SetStateAction } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { usePhotoBooth } from "@/hooks/use-photo-booth";
import { CAMERA_FILTERS, type CameraFilter } from "@/lib/filters";
import { GRID_LAYOUTS, type GridLayout } from "@/lib/grid-layouts";
import { FRAME_STYLES, type FrameStyle } from "@/lib/frame-styles";
import {
  FRAME_THEMES,
  type FrameTheme,
  type PlacedSticker,
} from "@/lib/booth-themes";
import type { DoodleStroke } from "@/components/camera/doodle-pad";

export function useCollabPhotoBooth(roomCode: string, isHost: boolean) {
  const booth = usePhotoBooth();
  const channelRef = useRef<RealtimeChannel | null>(null);
  const myIdRef = useRef<string>(crypto.randomUUID());

  const [partnerConnected, setPartnerConnected] = useState(false);
  const [collabCapturing, setCollabCapturing] = useState(false);
  const [collabCountdown, setCollabCountdown] = useState<number | null>(null);
  const [collabFlash, setCollabFlash] = useState(false);

  // Keep latest slots & settings accessible inside realtime callbacks
  const latestSlotsRef = useRef(booth.slots);
  latestSlotsRef.current = booth.slots;

  const latestTimerRef = useRef(booth.timerSeconds);
  latestTimerRef.current = booth.timerSeconds;

  const latestModeRef = useRef(booth.captureMode);
  latestModeRef.current = booth.captureMode;

  const myRole: "host" | "guest" = isHost ? "host" : "guest";
  const partnerRole: "host" | "guest" = isHost ? "guest" : "host";

  // Helper to assign next available pair of slots: even = host, odd = guest
  const getTargetPairs = useCallback(() => {
    const slots = latestSlotsRef.current;
    const pairCount = Math.floor(slots.length / 2);
    const emptyPairs: { hostIdx: number; guestIdx: number }[] = [];

    for (let p = 0; p < pairCount; p++) {
      const hostIdx = p * 2;
      const guestIdx = p * 2 + 1;
      if (slots[hostIdx] === null || slots[guestIdx] === null) {
        emptyPairs.push({ hostIdx, guestIdx });
      }
    }

    // Fallback for 1-slot layout if selected
    if (pairCount === 0 && slots[0] === null) {
      return [{ hostIdx: 0, guestIdx: 0 }];
    }

    return latestModeRef.current === "single"
      ? emptyPairs.slice(0, 1)
      : emptyPairs;
  }, []);

  // Run synchronized countdown & capture local filtered canvas
  const runSyncedCapture = useCallback(
    async (
      startAt: number,
      pairs: { hostIdx: number; guestIdx: number }[],
      timerSec: number
    ) => {
      if (pairs.length === 0) return;
      setCollabCapturing(true);

      try {
        const initialWait = Math.max(0, startAt - Date.now());
        if (initialWait > 0) {
          await new Promise((r) => setTimeout(r, initialWait));
        }

        for (let i = 0; i < pairs.length; i++) {
          const waitSec = timerSec > 0 ? timerSec : i > 0 ? 1 : 0;
          if (waitSec > 0) {
            await new Promise<void>((resolve) => {
              let cur = waitSec;
              setCollabCountdown(cur);
              const id = setInterval(() => {
                cur -= 1;
                if (cur <= 0) {
                  clearInterval(id);
                  setCollabCountdown(null);
                  resolve();
                } else {
                  setCollabCountdown(cur);
                }
              }, 1000);
            });
          }

          const canvas = booth.canvasRef.current;
          if (canvas) {
            setCollabFlash(true);
            setTimeout(() => setCollabFlash(false), 180);

            // Compressed JPEG keeps broadcast payload fast (~90-140KB)
            const shot = canvas.toDataURL("image/jpeg", 0.85);
            const targetIdx = isHost ? pairs[i].hostIdx : pairs[i].guestIdx;

            booth.setSlots((prev) => {
              const updated = [...prev];
              updated[targetIdx] = shot;
              return updated;
            });

            channelRef.current?.send({
              type: "broadcast",
              event: "slot-captured",
              payload: { slotIndex: targetIdx, dataUrl: shot },
            });
          }
        }
      } finally {
        setCollabCapturing(false);
      }
    },
    [booth.canvasRef, booth.setSlots, isHost]
  );

  // Subscribe to Supabase Realtime room
  useEffect(() => {
    const channel = supabase.channel(`snapbooth:${roomCode}`, {
      config: { presence: { key: myIdRef.current } },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        const count = Object.keys(channel.presenceState()).length;
        setPartnerConnected(count >= 2);
      })
      .on("broadcast", { event: "start-capture" }, ({ payload }) => {
        runSyncedCapture(payload.startAt, payload.pairs, payload.timerSec);
      })
      .on("broadcast", { event: "slot-captured" }, ({ payload }) => {
        booth.setSlots((prev) => {
          const updated = [...prev];
          updated[payload.slotIndex] = payload.dataUrl;
          return updated;
        });
      })
      .on("broadcast", { event: "delete-slot" }, ({ payload }) => {
        booth.setSlots((prev) => {
          const updated = [...prev];
          updated[payload.idx] = null;
          return updated;
        });
      })
      .on("broadcast", { event: "reset-all" }, () => {
        booth.handleResetAll();
      })
      .on("broadcast", { event: "sync-filter" }, ({ payload }) => {
        const found = CAMERA_FILTERS.find((f) => f.name === payload.name);
        if (found) booth.setActiveFilter(found);
      })
      .on("broadcast", { event: "sync-intensity" }, ({ payload }) => {
        booth.setIntensity(payload.intensity);
      })
      .on("broadcast", { event: "sync-layout" }, ({ payload }) => {
        const found = GRID_LAYOUTS.find((l) => l.id === payload.layoutId);
        if (found) booth.handleSelectLayout(found);
      })
      .on("broadcast", { event: "sync-frame-style" }, ({ payload }) => {
        const found = FRAME_STYLES.find((s) => s.id === payload.styleId);
        if (found) booth.setFrameStyle(found);
      })
      .on("broadcast", { event: "sync-frame-theme" }, ({ payload }) => {
        const found = FRAME_THEMES.find((t) => t.id === payload.themeId);
        if (found) booth.setFrameTheme(found);
      })
      .on("broadcast", { event: "sync-caption" }, ({ payload }) => {
        booth.setCustomCaption(payload.caption);
      })
      .on("broadcast", { event: "sync-stickers" }, ({ payload }) => {
        booth.setStickers(payload.stickers as PlacedSticker[]);
      })
      .on("broadcast", { event: "sync-doodles" }, ({ payload }) => {
        booth.setDoodleStrokes(payload.strokes as DoodleStroke[]);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({ role: myRole, joinedAt: Date.now() });
        }
      });

    channelRef.current = channel;
    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomCode, myRole, runSyncedCapture]);

  // Wrapped actions that update local state AND broadcast to partner
  const broadcast = (event: string, payload: Record<string, unknown>) => {
    channelRef.current?.send({ type: "broadcast", event, payload });
  };

  const handleCollabCapture = async () => {
    if (collabCapturing || booth.isGridFull) return;
    const pairs = getTargetPairs();
    if (pairs.length === 0) return;

    const startAt = Date.now() + 900;
    const timerSec = latestTimerRef.current;

    broadcast("start-capture", { startAt, pairs, timerSec });
    await runSyncedCapture(startAt, pairs, timerSec);
  };

  const setActiveFilter = (value: SetStateAction<CameraFilter>) => {
    booth.setActiveFilter((prev) => {
      const next = typeof value === "function" ? value(prev) : value;
      broadcast("sync-filter", { name: next.name });
      return next;
    });
  };

  const setIntensity = (value: SetStateAction<number>) => {
    booth.setIntensity((prev) => {
      const next = typeof value === "function" ? value(prev) : value;
      broadcast("sync-intensity", { intensity: next });
      return next;
    });
  };

  const handleSelectLayout = (layout: GridLayout) => {
    booth.handleSelectLayout(layout);
    broadcast("sync-layout", { layoutId: layout.id });
  };

  const handleDeleteSlot = (idx: number) => {
    booth.handleDeleteSlot(idx);
    broadcast("delete-slot", { idx });
  };

  const handleResetAll = () => {
    booth.handleResetAll();
    broadcast("reset-all", {});
  };

  const setFrameStyle = (value: SetStateAction<FrameStyle>) => {
    booth.setFrameStyle((prev) => {
      const next = typeof value === "function" ? value(prev) : value;
      broadcast("sync-frame-style", { styleId: next.id });
      return next;
    });
  };

  const setFrameTheme = (value: SetStateAction<FrameTheme>) => {
    booth.setFrameTheme((prev) => {
      const next = typeof value === "function" ? value(prev) : value;
      broadcast("sync-frame-theme", { themeId: next.id });
      return next;
    });
  };

  const setCustomCaption = (value: SetStateAction<string>) => {
    booth.setCustomCaption((prev) => {
      const next = typeof value === "function" ? value(prev) : value;
      broadcast("sync-caption", { caption: next });
      return next;
    });
  };

  const setStickers: typeof booth.setStickers = (updater) => {
    booth.setStickers((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      broadcast("sync-stickers", { stickers: next });
      return next;
    });
  };

  const setDoodleStrokes: typeof booth.setDoodleStrokes = (updater) => {
    booth.setDoodleStrokes((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      broadcast("sync-doodles", { strokes: next });
      return next;
    });
  };

  return {
    ...booth,
    partnerConnected,
    myRole,
    partnerRole,
    isCapturing: collabCapturing,
    countdown: collabCountdown,
    flash: collabFlash,
    handleCapture: handleCollabCapture,
    setActiveFilter,
    setIntensity,
    handleSelectLayout,
    handleDeleteSlot,
    handleResetAll,
    setFrameStyle,
    setFrameTheme,
    setCustomCaption,
    setStickers,
    setDoodleStrokes,
  };
}
