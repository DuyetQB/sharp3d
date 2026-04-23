import { create } from "zustand";
import type { SavedCameraView, SketchPlane, ToolMode } from "@/core/schema";
import type { Vec3 } from "@/core/schema";

export interface FaceSelectionState {
  nodeId: string;
  faceIndex: number;
  point: Vec3;
  normal: Vec3;
  center: Vec3;
}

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

  holeRadius: number;
  holeWidth: number;
  holeHeight: number;
  holeShape: "circle" | "square" | "triangle";
  holeDepth: number;
  setHoleShape: (v: "circle" | "square" | "triangle") => void;
  setHoleRadius: (v: number) => void;
  setHoleWidth: (v: number) => void;
  setHoleHeight: (v: number) => void;
  setHoleDepth: (v: number) => void;
  holeApplyTick: number;
  requestHoleApply: () => void;
  holePlacementState: "placing" | "locked";
  setHolePlacementState: (v: "placing" | "locked") => void;
  selectedHoleIndex: number | null;
  setSelectedHoleIndex: (v: number | null) => void;

  selectedFace: FaceSelectionState | null;
  setSelectedFace: (f: FaceSelectionState | null) => void;
  faceEditDistance: number;
  setFaceEditDistance: (v: number) => void;
  faceEditMode: "extrude" | "inset";
  setFaceEditMode: (v: "extrude" | "inset") => void;
  faceApplyTick: number;
  requestFaceApply: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  tool: "select",
  setTool: (t) =>
    set((s) => ({
      tool: t,
      holePlacementState: t === "hole" ? s.holePlacementState : "placing",
    })),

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

  holeRadius: 0.2,
  holeWidth: 0.4,
  holeHeight: 0.4,
  holeShape: "circle",
  holeDepth: 0.8,
  setHoleShape: (v) => set({ holeShape: v }),
  setHoleRadius: (v) => set({ holeRadius: Math.max(0.02, v) }),
  setHoleWidth: (v) => set({ holeWidth: Math.max(0.02, v) }),
  setHoleHeight: (v) => set({ holeHeight: Math.max(0.02, v) }),
  setHoleDepth: (v) => set({ holeDepth: Math.max(0.02, v) }),
  holeApplyTick: 0,
  requestHoleApply: () => set((s) => ({ holeApplyTick: s.holeApplyTick + 1 })),
  holePlacementState: "placing",
  setHolePlacementState: (v) => set({ holePlacementState: v }),
  selectedHoleIndex: null,
  setSelectedHoleIndex: (v) => set({ selectedHoleIndex: v }),

  selectedFace: null,
  setSelectedFace: (f) => set({ selectedFace: f }),
  faceEditDistance: 0.3,
  setFaceEditDistance: (v) => set({ faceEditDistance: v }),
  faceEditMode: "extrude",
  setFaceEditMode: (v) => set({ faceEditMode: v }),
  faceApplyTick: 0,
  requestFaceApply: () => set((s) => ({ faceApplyTick: s.faceApplyTick + 1 })),
}));
