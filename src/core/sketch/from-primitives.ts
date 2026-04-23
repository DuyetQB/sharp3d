import { nanoid } from "nanoid";
import type { LegacySketchPrimitive } from "@/lib/legacy-types";
import type { CoreSketch, SketchPlane, SketchPoint, SketchSegment } from "../schema";

/**
 * Builds an editable sketch graph from the legacy drag-to-draw primitives.
 * Used for extrusion metadata + future constraint solvers.
 */
export function coreSketchFromPrimitives(
  plane: SketchPlane,
  offset: number,
  primitives: LegacySketchPrimitive[],
): CoreSketch {
  const points: SketchPoint[] = [];
  const segments: SketchSegment[] = [];

  const addPoint = (u: number, v: number) => {
    const id = nanoid(6);
    points.push({ id, u, v });
    return id;
  };

  for (const p of primitives) {
    if (p.kind === "line") {
      const a = addPoint(p.a[0], p.a[1]);
      const b = addPoint(p.b[0], p.b[1]);
      segments.push({ id: nanoid(6), a, b });
    } else if (p.kind === "rect") {
      const [x0, y0] = p.min;
      const [x1, y1] = p.max;
      const p0 = addPoint(x0, y0);
      const p1 = addPoint(x1, y0);
      const p2 = addPoint(x1, y1);
      const p3 = addPoint(x0, y1);
      segments.push(
        { id: nanoid(6), a: p0, b: p1 },
        { id: nanoid(6), a: p1, b: p2 },
        { id: nanoid(6), a: p2, b: p3 },
        { id: nanoid(6), a: p3, b: p0 },
      );
    } else {
      const segs = 32;
      const ids: string[] = [];
      for (let i = 0; i < segs; i++) {
        const t = (i / segs) * Math.PI * 2;
        ids.push(
          addPoint(
            p.center[0] + Math.cos(t) * p.radius,
            p.center[1] + Math.sin(t) * p.radius,
          ),
        );
      }
      for (let i = 0; i < segs; i++) {
        const a = ids[i]!;
        const b = ids[(i + 1) % segs]!;
        segments.push({ id: nanoid(6), a, b });
      }
    }
  }

  return { plane, offset, points, segments, constraints: [] };
}
