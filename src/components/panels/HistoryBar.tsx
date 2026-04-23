"use client";

import { useSceneStore } from "@/store/sceneStore";

/**
 * Lightweight history strip — shows undo/redo depth (command stack is document snapshots).
 */
export function HistoryBar() {
  const past = useSceneStore((s) => s.past.length);
  const future = useSceneStore((s) => s.future.length);

  return (
    <div className="panel h-9 rounded-xl px-3 flex items-center gap-3 text-[11px] text-neutral-500 no-select">
      <span className="text-neutral-400">History</span>
      <div className="flex-1 h-1.5 rounded-full bg-surface-200 overflow-hidden">
        <div
          className="h-full bg-accent/40 transition-all duration-300 ease-out"
          style={{ width: `${Math.min(100, past * 4)}%` }}
        />
      </div>
      <span>
        undo <span className="text-neutral-300 tabular-nums">{past}</span>
      </span>
      <span>
        redo <span className="text-neutral-300 tabular-nums">{future}</span>
      </span>
    </div>
  );
}
