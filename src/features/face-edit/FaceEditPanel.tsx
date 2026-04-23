"use client";

import { useUIStore } from "@/store/uiStore";

export function FaceEditPanel() {
  const selectedFace = useUIStore((s) => s.selectedFace);
  const distance = useUIStore((s) => s.faceEditDistance);
  const setDistance = useUIStore((s) => s.setFaceEditDistance);
  const mode = useUIStore((s) => s.faceEditMode);
  const setMode = useUIStore((s) => s.setFaceEditMode);
  const requestApply = useUIStore((s) => s.requestFaceApply);

  return (
    <div className="p-3 space-y-4 text-sm">
      <h3 className="text-[11px] uppercase tracking-widest text-neutral-500">Face Edit</h3>
      <div className="text-xs text-neutral-400">
        {selectedFace
          ? `Selected face ${selectedFace.faceIndex} on ${selectedFace.nodeId}`
          : "Click a face to select it."}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          className={`rounded-md py-2 text-xs ${mode === "extrude" ? "bg-emerald-500/25 text-emerald-300" : "bg-surface-200 text-neutral-300"}`}
          onClick={() => setMode("extrude")}
        >
          Extrude
        </button>
        <button
          type="button"
          className={`rounded-md py-2 text-xs ${mode === "inset" ? "bg-amber-500/25 text-amber-300" : "bg-surface-200 text-neutral-300"}`}
          onClick={() => setMode("inset")}
        >
          Inset/Cut
        </button>
      </div>
      <div className="space-y-2">
        <label className="text-xs text-neutral-400">Distance</label>
        <input
          type="range"
          min={0.02}
          max={3}
          step={0.01}
          value={distance}
          onChange={(e) => setDistance(parseFloat(e.target.value))}
          className="w-full accent-accent"
        />
      </div>
      <button
        type="button"
        className="w-full rounded-md bg-accent/20 text-accent py-2 text-xs font-semibold disabled:opacity-40"
        disabled={!selectedFace}
        onClick={requestApply}
      >
        Apply Face Edit
      </button>
    </div>
  );
}
