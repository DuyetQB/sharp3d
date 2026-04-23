/**
 * Re-exports shared UI / IO types from the core engine for gradual migration.
 * Prefer importing from `@/core/schema` in new code.
 */

export type {
  ProjectFileV2,
  SavedCameraView,
  SketchPlane,
  ToolMode,
  Vec2,
  Vec3,
} from "@/core/schema";

export type ProjectSnapshot = import("@/core/schema").ProjectFileV2;
