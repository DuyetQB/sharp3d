"use client";

import { useMemo } from "react";
import { ObjectTree } from "./ObjectTree";
import { PropertiesPanel } from "./PropertiesPanel";
import { SketchPanel } from "./SketchPanel";
import { useUIStore } from "@/store/uiStore";
import { HoleToolPanel } from "@/features/hole/HoleToolPanel";
import { FaceEditPanel } from "@/features/face-edit/FaceEditPanel";

export function RightPanel() {
  const sketchActive = useUIStore((s) => s.sketchActive);
  const tool = useUIStore((s) => s.tool);

  const body = useMemo(
    () =>
      sketchActive ? (
        <SketchPanel />
      ) : tool === "hole" ? (
        <HoleToolPanel />
      ) : tool === "face" ? (
        <FaceEditPanel />
      ) : (
        <PropertiesPanel />
      ),
    [sketchActive, tool],
  );

  return (
    <aside className="panel w-72 flex flex-col rounded-xl no-select overflow-hidden">
      <ObjectTree />
      <div className="divider" />
      <div className="flex-1 overflow-y-auto">{body}</div>
    </aside>
  );
}
