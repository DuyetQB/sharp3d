"use client";

import dynamic from "next/dynamic";
import { useCallback } from "react";
import { LeftToolbar } from "@/components/panels/LeftToolbar";
import { RightPanel } from "@/components/panels/RightPanel";
import { TopBar } from "@/components/panels/TopBar";
import { StatusBar } from "@/components/panels/StatusBar";
import { HistoryBar } from "@/components/panels/HistoryBar";
import { useKeyboardShortcuts } from "@/features/keyboard";
import { useSceneStore } from "@/store/sceneStore";
import { parseAsciiStl } from "@/features/stl-import";
import type { ProjectFileV2 } from "@/core/schema";
import { PROJECT_FORMAT_VERSION } from "@/core/schema";
import type { LegacySceneObject } from "@/lib/legacy-types";

const Viewport = dynamic(() => import("@/components/canvas/Viewport"), {
  ssr: false,
});

export default function Editor() {
  useKeyboardShortcuts();

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    const name = file.name.toLowerCase();
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "");
      if (name.endsWith(".json")) {
        try {
          const json = JSON.parse(text) as Record<string, unknown>;
          if (json.formatVersion === PROJECT_FORMAT_VERSION && json.document) {
            useSceneStore.getState().loadProject(json as unknown as ProjectFileV2);
          } else if (json.version === 1 && Array.isArray(json.objects)) {
            useSceneStore.getState().loadLegacyV1(
              json.objects as LegacySceneObject[],
              (json.selectedId as string | null) ?? null,
            );
          } else {
            alert("Unsupported JSON file");
          }
        } catch {
          alert("Invalid JSON");
        }
        return;
      }
      if (name.endsWith(".stl")) {
        const mesh = parseAsciiStl(text);
        if (!mesh) {
          alert("Could not parse STL (binary STL not supported in MVP).");
          return;
        }
        useSceneStore.getState().importBufferMesh(mesh.positions, mesh.indices, file.name);
        return;
      }
      alert("Drop a .json project or ASCII .stl file.");
    };
    reader.readAsText(file);
  }, []);

  return (
    <div
      className="h-full w-full p-3 flex flex-col gap-3"
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onDrop={onDrop}
    >
      <TopBar />
      <div className="flex-1 flex gap-3 min-h-0">
        <LeftToolbar />
        <section className="relative flex-1 panel rounded-xl overflow-hidden transition-[box-shadow] duration-200">
          <Viewport />
          <ViewportOverlay />
        </section>
        <RightPanel />
      </div>
      <HistoryBar />
      <StatusBar />
    </div>
  );
}

function ViewportOverlay() {
  return (
    <div className="pointer-events-none absolute inset-0">
      <div className="absolute top-3 left-3 text-[11px] text-neutral-500 font-mono tracking-tight">
        Sharp3D · CAD-lite
      </div>
      <div className="absolute bottom-3 left-3 text-[10px] text-neutral-600 max-w-xs leading-snug">
        Drop project JSON or ASCII STL to import
      </div>
    </div>
  );
}
