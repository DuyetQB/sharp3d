"use client";

import { useSceneStore } from "@/store/sceneStore";
import { useUIStore } from "@/store/uiStore";
import { TOOL_LABELS } from "./LeftToolbar";

export function StatusBar() {
  const tool = useUIStore((s) => s.tool);
  const sketchActive = useUIStore((s) => s.sketchActive);
  const plane = useUIStore((s) => s.sketchPlane);
  const count = useSceneStore((s) => s.meshIdsInOrder().length);
  const selectedIds = useSceneStore((s) => s.selectedIds);

  return (
    <footer className="panel h-8 rounded-xl px-3 flex items-center gap-4 text-[11px] text-neutral-500 no-select">
      <span>
        Tool: <span className="text-neutral-300">{TOOL_LABELS[tool]}</span>
      </span>
      {sketchActive && (
        <span>
          Sketch: <span className="text-accent uppercase">{plane}</span>
        </span>
      )}
      <span>
        Meshes: <span className="text-neutral-300">{count}</span>
      </span>
      <span className="truncate max-w-[40vw]">
        Selected:{" "}
        <span className="text-neutral-300 font-mono">
          {selectedIds.length ? selectedIds.join(", ") : "—"}
        </span>
      </span>
      <span className="ml-auto">
        Q/W/E/R · H hole · X face · F reset · ⌘F frame · ⌘G group · ⌘Z undo · ⌘⇧Z redo · ⌘D duplicate
      </span>
    </footer>
  );
}
