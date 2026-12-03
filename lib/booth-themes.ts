export interface FrameTheme {
  id: string;
  label: string;
  bg: string;
  text: string;
  swatch?: string;
  pattern?: "grid" | "dots" | "gingham" | "stripes";
  patternColor?: string;
}

export interface PlacedSticker {
  id: string;
  src: string;
  x: number;
  y: number;
  size: number;
}

export const TIMER_OPTIONS = [0, 3, 5, 10] as const;
export type TimerDuration = (typeof TIMER_OPTIONS)[number];
export const CELL_ASPECT = 4 / 3;

export const BUILTIN_PNG_STICKERS = [
  { id: "star", label: "Star", src: "/stickers/star.png" },
  { id: "heart", label: "Heart", src: "/stickers/heart.png" },
  { id: "red-heart", label: "Red Heart", src: "/stickers/red-heart.png" },
  { id: "web", label: "Web", src: "/stickers/web.png" },
];

export const FRAME_THEMES: FrameTheme[] = [
  { id: "classic-white", label: "WHITE", bg: "#ffffff", text: "#09090b" },
  { id: "midnight-black", label: "VOID", bg: "#09090b", text: "#facc15" },
  { id: "arcade-yellow", label: "CYBER", bg: "#fef08a", text: "#09090b" },
  { id: "sakura-pink", label: "PINK", bg: "#fbcfe8", text: "#831843" },
  { id: "mint-soda", label: "MINT", bg: "#bbf7d0", text: "#064e3b" },
  { id: "sky-pixel", label: "SKY", bg: "#bae6fd", text: "#0c4a6e" },
  { id: "lavender-pop", label: "LILAC", bg: "#e9d5ff", text: "#4c1d95" },
  { id: "peach-cream", label: "PEACH", bg: "#fed7aa", text: "#7c2d12" },
  { id: "warm-cream", label: "CREAM", bg: "#fef3c7", text: "#451a03" },
  { id: "hot-crimson", label: "RED", bg: "#f43f5e", text: "#ffffff" },
  {
    id: "grid-note",
    label: "GRID",
    bg: "#ffffff",
    text: "#1e3a8a",
    pattern: "grid",
    patternColor: "#bfdbfe",
    swatch:
      "linear-gradient(#bfdbfe 1px, transparent 1px), linear-gradient(90deg, #bfdbfe 1px, #ffffff 1px)",
  },
  {
    id: "polka-dot",
    label: "DOTS",
    bg: "#fffbeb",
    text: "#09090b",
    pattern: "dots",
    patternColor: "#f43f5e",
    swatch: "radial-gradient(#f43f5e 2px, #fffbeb 2px)",
  },
  {
    id: "pink-gingham",
    label: "PICNIC",
    bg: "#fff1f2",
    text: "#881337",
    pattern: "gingham",
    patternColor: "rgba(244, 63, 94, 0.22)",
    swatch:
      "repeating-linear-gradient(0deg, rgba(244,63,94,0.25) 0 4px, transparent 4px 8px), repeating-linear-gradient(90deg, rgba(244,63,94,0.25) 0 4px, #fff1f2 4px 8px)",
  },
  {
    id: "hazard-stripe",
    label: "HAZARD",
    bg: "#facc15",
    text: "#09090b",
    pattern: "stripes",
    patternColor: "#09090b",
    swatch:
      "repeating-linear-gradient(-45deg, #facc15 0 4px, #09090b 4px 7px)",
  },
];
