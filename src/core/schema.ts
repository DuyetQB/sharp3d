/**
 * Canonical scene & project types for Sharp3D.
 * Pure data — safe to JSON.stringify, send over the wire, or reuse from native.
 */

import type { LegacySceneObject, LegacySketchData } from "@/lib/legacy-types";

export const PROJECT_FORMAT_VERSION = 2 as const;

export type Vec2 = [number, number];
export type Vec3 = [number, number, number];

export type SketchPlane = "xy" | "xz" | "yz";

export type TransformMode = "translate" | "rotate" | "scale";

export type ToolMode =
  | "select"
  | "translate"
  | "rotate"
  | "scale"
  | "hole"
  | "face"
  | "sketch-line"
  | "sketch-rect"
  | "sketch-circle"
  | "extrude";

export type MeshOperation =
  | {
      type: "hole";
      shape: "circle" | "square" | "triangle";
      position: Vec3;
      rotation: Vec3;
      params: {
        radius: number;
        width: number;
        height: number;
        depth: number;
      };
    }
  | {
      type: "face-extrude";
      faceIndex: number;
      distance: number;
      mode: "extrude" | "inset";
    };

/** Local TRS relative to parent. Euler XYZ radians (matches Three.js default). */
export interface TransformState {
  position: Vec3;
  rotation: Vec3;
  scale: Vec3;
}

export interface MaterialState {
  color: string;
  metalness: number;
  roughness: number;
}

/** 2D sketch in local (u,v) space before extrusion / plane mapping. */
export interface SketchPoint {
  id: string;
  u: number;
  v: number;
}

export interface SketchSegment {
  id: string;
  a: string;
  b: string;
}

export type SketchConstraintType = "horizontal" | "vertical" | "equalLength";

export interface SketchConstraint {
  id: string;
  type: SketchConstraintType;
  /** For horizontal / vertical — lock segment axis relative to sketch UV. */
  segmentId?: string;
  /** For equal length — two segments share length. */
  segmentAId?: string;
  segmentBId?: string;
}

export interface CoreSketch {
  plane: SketchPlane;
  offset: number;
  points: SketchPoint[];
  segments: SketchSegment[];
  constraints: SketchConstraint[];
}

export type BooleanOp = "union" | "subtract" | "intersect";

export type GeometryDescriptor =
  | { kind: "primitive"; shape: "cube" | "sphere" | "cylinder"; args: number[] }
  | {
      kind: "helix";
      radius: number;
      height: number;
      turns: number;
      tube: number;
      radialSegments: number;
      tubularSegments: number;
    }
  | {
      kind: "gear";
      teeth: number;
      innerRadius: number;
      outerRadius: number;
      toothDepth: number;
      depth: number;
    }
  | {
      kind: "extrude";
      /** Structured sketch (points, segments, constraints). */
      sketch?: CoreSketch;
      /** Tessellation path for the renderer (Three.js) until a pure-kernel mesher ships. */
      legacySketch: LegacySketchData;
      depth: number;
    }
  | { kind: "boolean"; op: BooleanOp; targetA: string; targetB: string }
  | {
      kind: "buffer";
      /** Flat xyz positions */
      positions: number[];
      indices: number[];
    };

export interface MeshRecord {
  id: string;
  type: "mesh";
  name: string;
  parentId: string | null;
  visible: boolean;
  locked: boolean;
  transform: TransformState;
  material: MaterialState;
  geometry: GeometryDescriptor;
  operations?: MeshOperation[];
}

export interface GroupRecord {
  id: string;
  type: "group";
  name: string;
  parentId: string | null;
  visible: boolean;
  locked: boolean;
  transform: TransformState;
  childIds: string[];
}

export type SceneNode = MeshRecord | GroupRecord;

export interface SceneDocument {
  formatVersion: typeof PROJECT_FORMAT_VERSION;
  rootIds: string[];
  nodesById: Record<string, SceneNode>;
}

/** Full save file (versioned). */
export interface ProjectFileV2 {
  formatVersion: typeof PROJECT_FORMAT_VERSION;
  document: SceneDocument;
  selectedIds: string[];
  /** Optional UI state — not required for geometry replay. */
  ui?: {
    lightPreset?: "studio" | "outdoor";
    savedCameraViews?: SavedCameraView[];
  };
}

export interface SavedCameraView {
  id: string;
  label: string;
  position: Vec3;
  target: Vec3;
}

/** v1 on-disk shape (legacy). */
export interface ProjectFileV1 {
  version: 1;
  objects: LegacySceneObject[];
  selectedId: string | null;
}
