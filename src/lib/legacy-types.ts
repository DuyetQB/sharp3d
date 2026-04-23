/** v1 project / scene types — kept for migration only. */

import type { Vec2, Vec3, SketchPlane } from "@/core/schema";

export type LegacySketchPrimitive =
  | { id: string; kind: "line"; a: Vec2; b: Vec2 }
  | { id: string; kind: "rect"; min: Vec2; max: Vec2 }
  | { id: string; kind: "circle"; center: Vec2; radius: number };

export interface LegacySketchData {
  plane: SketchPlane;
  offset: number;
  primitives: LegacySketchPrimitive[];
}

export type LegacyPrimitiveKind = "cube" | "sphere" | "cylinder";

export interface LegacySceneObject {
  id: string;
  name: string;
  kind: "primitive" | "extrude";
  primitive?: LegacyPrimitiveKind;
  params?: { args: number[] };
  sketch?: LegacySketchData;
  extrudeDepth?: number;
  position: Vec3;
  rotation: Vec3;
  scale: Vec3;
  color: string;
  metalness: number;
  roughness: number;
  visible: boolean;
  locked: boolean;
}
