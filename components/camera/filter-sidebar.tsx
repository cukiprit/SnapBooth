import { Sparkles } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { CAMERA_FILTERS, type CameraFilter } from "@/lib/filters";

interface FilterSidebarProps {
  activeFilter: CameraFilter;
  onSelectFilter: (filter: CameraFilter) => void;
  intensity: number;
  onIntensityChange: (val: number) => void;
}

export function FilterSidebar({
  activeFilter,
  onSelectFilter,
  intensity,
  onIntensityChange,
}: FilterSidebarProps) {
  const showIntensity =
    activeFilter.id !== "normal" &&
    activeFilter.effect !== "mirror" &&
    activeFilter.effect !== "duotone" &&
    activeFilter.effect !== "thermal";

  return (
    <div className="brutal-box order-2 space-y-3 bg-white p-3 lg:order-1">
      <div className="flex items-center justify-between border-b-[3px] border-zinc-950 pb-2">
        <span className="font-pixel text-xs font-bold uppercase">
          FILTERS ({CAMERA_FILTERS.length})
        </span>
        <span className="bg-zinc-950 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#facc15]">
          {activeFilter.category}
        </span>
      </div>

      {showIntensity && (
        <div className="space-y-1.5 border-2 border-zinc-950 bg-[#fffbeb] p-2">
          <div className="flex items-center justify-between">
            <span className="font-pixel text-[10px] font-bold uppercase">
              FX POWER:
            </span>
            <span className="bg-[#facc15] px-1.5 py-0.5 font-pixel text-[10px] font-bold">
              {intensity}%
            </span>
          </div>
          <Slider
            value={[intensity]}
            min={10}
            max={100}
            step={1}
            onValueChange={(vals) =>
              onIntensityChange(Array.isArray(vals) ? vals[0] : vals)
            }
          />
        </div>
      )}

      <div className="grid max-h-[460px] grid-cols-2 gap-1.5 overflow-y-auto pr-1 lg:grid-cols-1">
        {CAMERA_FILTERS.map((filter) => {
          const isSelected = activeFilter.id === filter.id;
          return (
            <button
              key={filter.id}
              type="button"
              onClick={() => onSelectFilter(filter)}
              className={`brutal-btn flex items-center justify-between gap-1.5 px-2.5 py-2 text-left ${isSelected
                  ? "bg-[#facc15] text-zinc-950"
                  : "bg-white text-zinc-950 hover:bg-[#fef9c3]"
                }`}
            >
              <span className="flex items-center gap-1 truncate font-pixel text-[11px] font-bold uppercase">
                {isSelected && <Sparkles className="h-3 w-3 shrink-0" />}
                <span className="truncate">{filter.name}</span>
              </span>
              <span className="shrink-0 border border-zinc-950 bg-zinc-950 px-1 py-0.5 font-mono text-[9px] font-bold uppercase text-white">
                {filter.category}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
