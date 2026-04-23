"use client";

import { useUIStore } from "@/store/uiStore";
import { useSketchStore } from "@/store/sketchStore";
import type { SketchPlane } from "@/core/schema";

export function SketchPanel() {
  const plane = useUIStore((s) => s.sketchPlane);
  const offset = useUIStore((s) => s.sketchOffset);
  const snap = useUIStore((s) => s.sketchSnap);
  const setSnap = useUIStore((s) => s.setSketchSnap);
  const beginSketch = useUIStore((s) => s.beginSketch);

  const primitives = useSketchStore((s) => s.primitives);
  const removePrim = useSketchStore((s) => s.removeAt);
  const clear = useSketchStore((s) => s.clear);

  return (
    <div className="p-3 space-y-4 text-sm">
      <div>
        <h3 className="text-[11px] uppercase tracking-widest text-neutral-500 mb-2">
          Sketch
        </h3>
        <div className="grid grid-cols-3 gap-1">
          {(["xy", "xz", "yz"] as const).map((p) => (
            <button
              key={p}
              type="button"
              className={`rounded-md px-2 py-1.5 text-xs uppercase font-semibold tracking-wider ${
                plane === p
                  ? "bg-accent/20 text-accent"
                  : "bg-surface-200 text-neutral-400 hover:text-neutral-100"
              }`}
              onClick={() => beginSketch(p as SketchPlane, offset)}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <label className="w-20 text-xs text-neutral-400">Offset</label>
        <input
          type="number"
          step={0.1}
          value={offset}
          onChange={(e) => beginSketch(plane, parseFloat(e.target.value) || 0)}
          className="flex-1 bg-surface-200 rounded px-2 py-1 text-xs font-mono"
        />
      </div>

      <label className="flex items-center gap-2 text-xs text-neutral-400">
        <input
          type="checkbox"
          checked={snap}
          onChange={(e) => setSnap(e.target.checked)}
          className="accent-accent"
        />
        Snap to grid (0.25)
      </label>

      <div>
        <h3 className="text-[11px] uppercase tracking-widest text-neutral-500 mb-2">
          Primitives ({primitives.length})
        </h3>
        <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
          {primitives.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between text-xs text-neutral-300 bg-surface-200 rounded px-2 py-1"
            >
              <span className="capitalize">{p.kind}</span>
              <button
                type="button"
                onClick={() => removePrim(p.id)}
                className="text-neutral-500 hover:text-red-400"
              >
                remove
              </button>
            </div>
          ))}
          {primitives.length === 0 && (
            <div className="text-xs text-neutral-500">
              Pick a tool and drag on the plane.
            </div>
          )}
        </div>
        {primitives.length > 0 && (
          <button
            type="button"
            onClick={clear}
            className="mt-2 text-xs text-neutral-500 hover:text-neutral-200"
          >
            Clear all
          </button>
        )}
      </div>

      <p className="text-[11px] text-neutral-500 leading-relaxed">
        Tip: click the Extrude button in the left rail to turn closed shapes
        (rectangles / circles) into a 3D solid.
      </p>
    </div>
  );
}
