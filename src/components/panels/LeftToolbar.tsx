"use client";

import {
  Box,
  Circle,
  Cylinder,
  MousePointer2,
  Move3d,
  PenLine,
  RotateCcw,
  Scale3d,
  Square,
  Layers,
  Pencil,
  Boxes,
  GitMerge,
  PlusCircle,
  MinusCircle,
  Percent,
  Cog,
  Orbit,
  Drill,
  MousePointerSquareDashed,
} from "lucide-react";
import type { ReactNode } from "react";
import { useSceneStore } from "@/store/sceneStore";
import { useUIStore } from "@/store/uiStore";
import { useSketchStore } from "@/store/sketchStore";
import type { ToolMode } from "@/core/schema";
import { Tooltip } from "@/components/ui/Tooltip";
import { applyBooleanAndReplace } from "@/features/boolean-workflow";

/**
 * Left tool rail — primary modeling tools.
 *
 * The rail is split into three groups:
 *   1. Selection + transform (arrow / W / E / R)
 *   2. Add primitives (cube / sphere / cylinder)
 *   3. Sketch + extrude
 */
export function LeftToolbar() {
  const tool = useUIStore((s) => s.tool);
  const setTool = useUIStore((s) => s.setTool);
  const beginSketch = useUIStore((s) => s.beginSketch);
  const endSketch = useUIStore((s) => s.endSketch);
  const sketchActive = useUIStore((s) => s.sketchActive);

  const addPrimitive = useSceneStore((s) => s.addPrimitive);
  const addExtrudedSketch = useSceneStore((s) => s.addExtrudedSketch);
  const addHelix = useSceneStore((s) => s.addHelix);
  const addGear = useSceneStore((s) => s.addGear);
  const groupSelected = useSceneStore((s) => s.groupSelected);
  const selectedIds = useSceneStore((s) => s.selectedIds);

  const sketchPlane = useUIStore((s) => s.sketchPlane);
  const sketchOffset = useUIStore((s) => s.sketchOffset);
  const primitives = useSketchStore((s) => s.primitives);
  const clearSketch = useSketchStore((s) => s.clear);

  const finishExtrude = () => {
    if (primitives.length === 0) return;
    addExtrudedSketch(
      { plane: sketchPlane, offset: sketchOffset, primitives },
      0.5,
    );
    clearSketch();
    endSketch();
  };

  return (
    <aside className="panel w-14 flex flex-col items-center gap-1 py-3 rounded-xl no-select">
      <ToolButton
        active={tool === "select"}
        label="Select (Q)"
        onClick={() => setTool("select")}
      >
        <MousePointer2 size={18} />
      </ToolButton>
      <ToolButton
        active={tool === "translate"}
        label="Move (W)"
        onClick={() => setTool("translate")}
      >
        <Move3d size={18} />
      </ToolButton>
      <ToolButton
        active={tool === "rotate"}
        label="Rotate (E)"
        onClick={() => setTool("rotate")}
      >
        <RotateCcw size={18} />
      </ToolButton>
      <ToolButton
        active={tool === "scale"}
        label="Scale (R)"
        onClick={() => setTool("scale")}
      >
        <Scale3d size={18} />
      </ToolButton>
      <ToolButton
        active={tool === "hole"}
        label="Hole Tool"
        onClick={() => setTool("hole")}
      >
        <Drill size={18} />
      </ToolButton>
      <ToolButton
        active={tool === "face"}
        label="Face Edit Tool"
        onClick={() => setTool("face")}
      >
        <MousePointerSquareDashed size={18} />
      </ToolButton>

      <div className="divider my-2" />

      <ToolButton label="Add Cube" onClick={() => addPrimitive("cube")}>
        <Box size={18} />
      </ToolButton>
      <ToolButton label="Add Sphere" onClick={() => addPrimitive("sphere")}>
        <Circle size={18} />
      </ToolButton>
      <ToolButton label="Add Cylinder" onClick={() => addPrimitive("cylinder")}>
        <Cylinder size={18} />
      </ToolButton>
      <ToolButton label="Add Helix / Spiral" onClick={addHelix}>
        <Orbit size={18} />
      </ToolButton>
      <ToolButton label="Add Parametric Gear" onClick={addGear}>
        <Cog size={18} />
      </ToolButton>

      <div className="divider my-2" />

      <ToolButton
        label="Group selection (⌘G)"
        onClick={() => groupSelected()}
        disabled={selectedIds.length < 2}
      >
        <GitMerge size={18} />
      </ToolButton>
      <ToolButton
        label="Boolean union (2 selected)"
        onClick={() => {
          if (selectedIds.length < 2) return;
          applyBooleanAndReplace("union", selectedIds[0]!, selectedIds[1]!);
        }}
        disabled={selectedIds.length < 2}
      >
        <PlusCircle size={18} />
      </ToolButton>
      <ToolButton
        label="Boolean subtract / groove (A-B)"
        onClick={() => {
          if (selectedIds.length < 2) return;
          applyBooleanAndReplace("subtract", selectedIds[0]!, selectedIds[1]!);
        }}
        disabled={selectedIds.length < 2}
      >
        <MinusCircle size={18} />
      </ToolButton>
      <ToolButton
        label="Boolean intersect"
        onClick={() => {
          if (selectedIds.length < 2) return;
          applyBooleanAndReplace("intersect", selectedIds[0]!, selectedIds[1]!);
        }}
        disabled={selectedIds.length < 2}
      >
        <Percent size={18} />
      </ToolButton>

      <div className="divider my-2" />

      {!sketchActive ? (
        <ToolButton
          label="Start Sketch (on XZ plane)"
          onClick={() => beginSketch("xz", 0)}
        >
          <Pencil size={18} />
        </ToolButton>
      ) : (
        <>
          <ToolButton
            active={tool === "sketch-line"}
            label="Line"
            onClick={() => setTool("sketch-line")}
          >
            <PenLine size={18} />
          </ToolButton>
          <ToolButton
            active={tool === "sketch-rect"}
            label="Rectangle"
            onClick={() => setTool("sketch-rect")}
          >
            <Square size={18} />
          </ToolButton>
          <ToolButton
            active={tool === "sketch-circle"}
            label="Circle"
            onClick={() => setTool("sketch-circle")}
          >
            <Circle size={18} />
          </ToolButton>

          <div className="divider my-2" />

          <ToolButton label="Extrude & Exit Sketch" onClick={finishExtrude}>
            <Boxes size={18} />
          </ToolButton>
          <ToolButton
            label="Cancel Sketch"
            onClick={() => {
              clearSketch();
              endSketch();
            }}
          >
            <Layers size={18} />
          </ToolButton>
        </>
      )}
    </aside>
  );
}

function ToolButton({
  children,
  label,
  active,
  disabled,
  onClick,
}: {
  children: ReactNode;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <Tooltip label={label}>
      <button
        type="button"
        className="tool-btn disabled:opacity-30 disabled:pointer-events-none"
        data-active={active || undefined}
        disabled={disabled}
        onClick={onClick}
        aria-label={label}
      >
        {children}
      </button>
    </Tooltip>
  );
}

/** Shared helper to keep toolbar tool names in sync with the store. */
export const TOOL_LABELS: Record<ToolMode, string> = {
  select: "Select",
  translate: "Move",
  rotate: "Rotate",
  scale: "Scale",
  "sketch-line": "Line",
  "sketch-rect": "Rectangle",
  "sketch-circle": "Circle",
  extrude: "Extrude",
  hole: "Hole",
  face: "Face",
};
