"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Users } from "lucide-react";

export default function LobbyPage() {
  const router = useRouter();
  const [joinCode, setJoinCode] = useState("");

  const createRoom = () => {
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    router.push(`/room/${code}?host=1`);
  };

  const joinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    router.push(`/room/${joinCode.trim().toUpperCase()}`);
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-950 p-4 text-zinc-100">
      <div className="w-full max-w-md space-y-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-400 text-zinc-950">
            <Camera className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-mono text-xl font-bold">DUALBOOTH.EXE</h1>
            <p className="text-xs text-zinc-400">2-Person Remote Photobooth</p>
          </div>
        </div>

        <button
          onClick={createRoom}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 py-3.5 font-mono text-sm font-bold text-zinc-950 transition hover:bg-amber-300"
        >
          <Users className="h-4 w-4" />
          CREATE BOOTH ROOM
        </button>

        <div className="relative flex items-center justify-center">
          <span className="bg-zinc-900 px-3 font-mono text-xs text-zinc-500">OR JOIN CODE</span>
        </div>

        <form onSubmit={joinRoom} className="flex gap-2">
          <input
            type="text"
            maxLength={6}
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value)}
            placeholder="E.G. 8X2K9A"
            className="flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 font-mono text-sm uppercase focus:border-amber-400 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-xl bg-zinc-800 px-5 font-mono text-sm font-bold hover:bg-zinc-700"
          >
            JOIN
          </button>
        </form>
      </div>
    </main>
  );
}
