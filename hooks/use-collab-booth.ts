"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { PairedShot, renderCollabStrip } from "@/lib/strip-compositor";

export type BoothFilter = "none" | "grayscale(100%) contrast(1.15)" | "sepia(0.45) contrast(1.05)" | "saturate(1.35) contrast(1.1)";

export function useCollabBooth(roomCode: string, isHost: boolean) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const myIdRef = useRef<string>(crypto.randomUUID());

  const [partnerConnected, setPartnerConnected] = useState(false);
  const [filter, setFilter] = useState<BoothFilter>("none");
  const [countdown, setCountdown] = useState<number | null>(null);
  const [currentShot, setCurrentShot] = useState<number>(0);
  const [isShooting, setIsShooting] = useState(false);
  const [stripUrl, setStripUrl] = useState<string | null>(null);

  // Stores incoming frames keyed by shotIndex (0..3)
  const shotsBufferRef = useRef<Record<number, { host?: string; guest?: string }>>({});

  // 1. Start local webcam
  useEffect(() => {
    let stream: MediaStream | null = null;
    navigator.mediaDevices
      .getUserMedia({ video: { width: 640, height: 480, facingMode: "user" }, audio: false })
      .then((s) => {
        stream = s;
        if (videoRef.current) videoRef.current.srcObject = s;
      })
      .catch((err) => console.error("Camera error:", err));

    return () => stream?.getTracks().forEach((t) => t.stop());
  }, []);

  // Capture current mirrored webcam frame with active CSS filter
  const captureFrame = useCallback((): string => {
    const video = videoRef.current;
    if (!video) return "";
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 480;
    const ctx = canvas.getContext("2d")!;
    ctx.filter = filter;
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1); // Mirror selfie view
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.78);
  }, [filter]);

  // Check if all 4 pairs have arrived and composite the final strip
  const tryFinalizeStrip = useCallback(async () => {
    const completed: PairedShot[] = [];
    for (let i = 0; i < 4; i++) {
      const pair = shotsBufferRef.current[i];
      if (!pair?.host || !pair?.guest) return;
      completed.push({ shotIndex: i, hostDataUrl: pair.host, guestDataUrl: pair.guest });
    }
    const finalUrl = await renderCollabStrip(completed, roomCode);
    setStripUrl(finalUrl);
    setIsShooting(false);
  }, [roomCode]);

  // Run the 4-shot countdown loop locally at the synchronized start timestamp
  const runPhotoSequence = useCallback(
    (startAt: number) => {
      shotsBufferRef.current = {};
      setStripUrl(null);
      setIsShooting(true);

      const delay = Math.max(0, startAt - Date.now());
      setTimeout(() => {
        let shot = 0;
        const runSingleShot = () => {
          setCurrentShot(shot + 1);
          let count = 3;
          setCountdown(count);

          const tick = setInterval(() => {
            count -= 1;
            if (count > 0) {
              setCountdown(count);
            } else {
              clearInterval(tick);
              setCountdown(null);

              const dataUrl = captureFrame();
              const role = isHost ? "host" : "guest";
              shotsBufferRef.current[shot] = {
                ...shotsBufferRef.current[shot],
                [role]: dataUrl,
              };

              channelRef.current?.send({
                type: "broadcast",
                event: "shot-captured",
                payload: { shotIndex: shot, role, dataUrl },
              });

              tryFinalizeStrip();
              shot += 1;
              if (shot < 4) {
                setTimeout(runSingleShot, 900);
              } else {
                setCurrentShot(0);
              }
            }
          }, 1000);
        };

        runSingleShot();
      }, delay);
    },
    [captureFrame, isHost, tryFinalizeStrip]
  );

  // 2. Join Supabase Realtime room for Presence & Broadcast
  useEffect(() => {
    const channel = supabase.channel(`booth:${roomCode}`, {
      config: { presence: { key: myIdRef.current } },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState();
        setPartnerConnected(Object.keys(state).length >= 2);
      })
      .on("broadcast", { event: "sync-filter" }, ({ payload }) => {
        setFilter(payload.filter);
      })
      .on("broadcast", { event: "start-sequence" }, ({ payload }) => {
        runPhotoSequence(payload.startAt);
      })
      .on("broadcast", { event: "shot-captured" }, ({ payload }) => {
        const { shotIndex, role, dataUrl } = payload as {
          shotIndex: number;
          role: "host" | "guest";
          dataUrl: string;
        };
        shotsBufferRef.current[shotIndex] = {
          ...shotsBufferRef.current[shotIndex],
          [role]: dataUrl,
        };
        tryFinalizeStrip();
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({ joinedAt: Date.now() });
        }
      });

    channelRef.current = channel;
    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomCode, runPhotoSequence, tryFinalizeStrip]);

  const changeFilter = (nextFilter: BoothFilter) => {
    setFilter(nextFilter);
    channelRef.current?.send({
      type: "broadcast",
      event: "sync-filter",
      payload: { filter: nextFilter },
    });
  };

  const triggerStart = () => {
    if (!partnerConnected || isShooting) return;
    const startAt = Date.now() + 1200;
    channelRef.current?.send({
      type: "broadcast",
      event: "start-sequence",
      payload: { startAt },
    });
    runPhotoSequence(startAt);
  };

  return {
    videoRef,
    partnerConnected,
    filter,
    changeFilter,
    countdown,
    currentShot,
    isShooting,
    stripUrl,
    clearStrip: () => setStripUrl(null),
    triggerStart,
  };
}
