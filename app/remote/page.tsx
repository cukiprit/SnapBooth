"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Users } from "lucide-react";

export default function RemoteLobbyPage() {
  const router = useRouter();
  const [joinCode, setJoinCode] = useState("");

  const createRoom = () => {
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    router.push(`/remote/${code}?host=1`);
  };

  const joinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    router.push(`/remote/${joinCode.trim().toUpperCase()}`);
  };

  return (
    <main className="bg-pixel-grid min-h-screen pb-12">
      <header className="border-b-[3px] border-zinc-950 bg-[#facc15] px-4 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="brutal-box flex h-11 w-11 items-center justify-center bg-[#f43f5e] font-pixel text-lg font-bold text-white">
              2P
            </div>
            <h1 className="font-pixel text-xl font-bold text-zinc-950 sm:text-2xl">
              SNAPBOOTH.EXE // 2P REMOTE
            </h1>
          </div>
          <Link
            href="/"
            className="brutal-btn flex items-center gap-1.5 bg-white px-3 py-1.5 font-pixel text-xs font-bold uppercase"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> 1P SOLO
          </Link>
        </div>
      </header>

      <div className="mx-auto mt-14 max-w-md px-4">
        <div className="brutal-box space-y-6 bg-white p-6">
          <div className="border-b-[3px] border-zinc-950 pb-3">
            <h2 className="font-pixel text-sm font-bold uppercase">
              INSERT COIN // 2-PLAYER BOOTH
            </h2>
            <p className="mt-1 font-mono text-xs text-zinc-600">
              Shoot synchronized strips together from two devices with shared filters, frames &amp; stickers.
            </p>
          </div>

          <button
            type="button"
            onClick={createRoom}
            className="brutal-btn flex h-12 w-full items-center justify-center gap-2 bg-[#a3e635] font-pixel text-xs font-bold uppercase text-zinc-950"
          >
            <Users className="h-4 w-4" />
            CREATE 2P ROOM
          </button>

          <form onSubmit={joinRoom} className="space-y-2 border-t-2 border-dashed border-zinc-950 pt-4">
            <label className="block font-pixel text-[10px] font-bold uppercase">
              OR ENTER FRIEND&apos;S ROOM CODE:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="E.G. 8X2K9A"
                className="h-10 flex-1 border-2 border-zinc-950 bg-[#fffbeb] px-3 font-mono text-sm font-bold uppercase focus:bg-[#fef08a] focus:outline-none"
              />
              <button
                type="submit"
                className="brutal-btn bg-[#22d3ee] px-4 font-pixel text-xs font-bold uppercase text-zinc-950"
              >
                JOIN
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
