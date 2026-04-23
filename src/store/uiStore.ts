import { create } from "zustand";
import type { SavedCameraView, SketchPlane, ToolMode } from "@/core/schema";

interface UIState {
  tool: ToolMode;
  setTool: (t: ToolMode) => void;

  sketchActive: boolean;
  sketchPlane: SketchPlane;
  sketchOffset: number;
  sketchSnap: boolean;
  sketchSnapSize: number;
  beginSketch: (plane: SketchPlane, offset?: number) => void;
  endSketch: () => void;
  setSketchSnap: (v: boolean) => void;

  showGrid: boolean;
  setShowGrid: (v: boolean) => void;

  /** Gizmo + transform: snap to world grid step. */
  snapTranslate: boolean;
  setSnapTranslate: (v: boolean) => void;
  gridSnapStep: number;

  lightPreset: "studio" | "outdoor";
  setLightPreset: (p: "studio" | "outdoor") => void;

  cameraResetTick: number;
  resetCamera: () => void;

  focusSelectedTick: number;
  focusOnSelection: () => void;

  savedCameraViews: SavedCameraView[];
  saveCameraView: (label: string, position: [number, number, number], target: [number, number, number]) => void;
  removeCameraView: (id: string) => void;
}

export const useUIStore = create<UIState>((set) => ({
  tool: "select",
  setTool: (t) => set({ tool: t }),

  sketchActive: false,
  sketchPlane: "xz",
  sketchOffset: 0,
  sketchSnap: true,
  sketchSnapSize: 0.25,
  beginSketch: (plane, offset = 0) =>
    set({
      sketchActive: true,
      sketchPlane: plane,
      sketchOffset: offset,
      tool: "sketch-line",
    }),
  endSketch: () => set({ sketchActive: false, tool: "select" }),
  setSketchSnap: (v) => set({ sketchSnap: v }),

  showGrid: true,
  setShowGrid: (v) => set({ showGrid: v }),

  snapTranslate: false,
  setSnapTranslate: (v) => set({ snapTranslate: v }),
  gridSnapStep: 0.25,

  lightPreset: "studio",
  setLightPreset: (p) => set({ lightPreset: p }),

  cameraResetTick: 0,
  resetCamera: () => set((s) => ({ cameraResetTick: s.cameraResetTick + 1 })),

  focusSelectedTick: 0,
  focusOnSelection: () => set((s) => ({ focusSelectedTick: s.focusSelectedTick + 1 })),

  savedCameraViews: [],
  saveCameraView: (label, position, target) =>
    set((s) => ({
      savedCameraViews: [
        ...s.savedCameraViews,
        {
          id: `v-${Date.now()}`,
          label,
          position,
          target,
        },
      ],
    })),
  removeCameraView: (id) =>
    set((s) => ({
      savedCameraViews: s.savedCameraViews.filter((v) => v.id !== id),
    })),
}));
