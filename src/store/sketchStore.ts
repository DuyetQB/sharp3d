import { create } from "zustand";
import { nanoid } from "nanoid";
import type { Vec2 } from "@/core/schema";
import type { LegacySketchPrimitive } from "@/lib/legacy-types";

/**
 * Transient store for the user's in-progress sketch. Kept separate from the
 * main scene store so that rapid pointer updates don't churn the history stack.
 */
interface SketchState {
  primitives: LegacySketchPrimitive[];
  /** Current in-flight draft while the user drags. */
  draft: LegacySketchPrimitive | null;
  startDraft: (p: LegacySketchPrimitive) => void;
  updateDraft: (mutate: (p: LegacySketchPrimitive) => LegacySketchPrimitive) => void;
  commitDraft: () => void;
  cancelDraft: () => void;
  clear: () => void;
  removeAt: (id: string) => void;
}

export const useSketchStore = create<SketchState>((set) => ({
  primitives: [],
  draft: null,

  startDraft: (p) => set({ draft: p }),

  updateDraft: (mutate) =>
    set((s) => (s.draft ? { draft: mutate(s.draft) } : {})),

  commitDraft: () =>
    set((s) => {
      if (!s.draft) return {};
      // Filter out zero-area drafts (e.g. user clicked but didn't drag).
      if (!isMeaningful(s.draft)) return { draft: null };
      return { primitives: [...s.primitives, s.draft], draft: null };
    }),

  cancelDraft: () => set({ draft: null }),

  clear: () => set({ primitives: [], draft: null }),

  removeAt: (id) =>
    set((s) => ({ primitives: s.primitives.filter((p) => p.id !== id) })),
}));

export function makePrimitive(
  kind: "line" | "rect" | "circle",
  a: Vec2,
  b: Vec2,
): LegacySketchPrimitive {
  const id = nanoid(6);
  if (kind === "line") return { id, kind: "line", a, b };
  if (kind === "rect") {
    const min: Vec2 = [Math.min(a[0], b[0]), Math.min(a[1], b[1])];
    const max: Vec2 = [Math.max(a[0], b[0]), Math.max(a[1], b[1])];
    return { id, kind: "rect", min, max };
  }
  // circle — use distance as radius
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  return { id, kind: "circle", center: a, radius: Math.hypot(dx, dy) };
}

function isMeaningful(p: LegacySketchPrimitive): boolean {
  const EPS = 1e-3;
  if (p.kind === "line") return Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]) > EPS;
  if (p.kind === "rect") return Math.abs(p.max[0] - p.min[0]) > EPS && Math.abs(p.max[1] - p.min[1]) > EPS;
  return p.radius > EPS;
}
