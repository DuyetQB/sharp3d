import type { CoreSketch, SketchConstraint, SketchSegment } from "../schema";

type MutablePoint = { id: string; u: number; v: number };

/**
 * Applies basic sketch constraints after a point drag.
 */
export function applySegmentConstraints(sketch: CoreSketch): CoreSketch {
  const pointById = new Map<string, MutablePoint>();
  for (const p of sketch.points) {
    pointById.set(p.id, { id: p.id, u: p.u, v: p.v });
  }
  const segments = sketch.segments.map((s) => ({ ...s }));

  const applyToSegment = (seg: SketchSegment) => {
    const pa = pointById.get(seg.a);
    const pb = pointById.get(seg.b);
    if (!pa || !pb) return;
    for (const c of sketch.constraints) {
      if (c.segmentId !== seg.id) continue;
      if (c.type === "horizontal") {
        const mid = (pa.v + pb.v) / 2;
        pa.v = mid;
        pb.v = mid;
      } else if (c.type === "vertical") {
        const mid = (pa.u + pb.u) / 2;
        pa.u = mid;
        pb.u = mid;
      }
    }
  };

  for (const seg of segments) applyToSegment(seg);

  for (const c of sketch.constraints) {
    if (c.type !== "equalLength" || !c.segmentAId || !c.segmentBId) continue;
    const sa = segments.find((s) => s.id === c.segmentAId);
    const sb = segments.find((s) => s.id === c.segmentBId);
    if (!sa || !sb) continue;
    const pa0 = pointById.get(sa.a);
    const pa1 = pointById.get(sa.b);
    const pb0 = pointById.get(sb.a);
    const pb1 = pointById.get(sb.b);
    if (!pa0 || !pa1 || !pb0 || !pb1) continue;
    const la = Math.hypot(pa1.u - pa0.u, pa1.v - pa0.v);
    const lb = Math.hypot(pb1.u - pb0.u, pb1.v - pb0.v);
    if (lb < 1e-8 || la < 1e-8) continue;
    const ux = (pb1.u - pb0.u) / lb;
    const uy = (pb1.v - pb0.v) / lb;
    pb1.u = pb0.u + ux * la;
    pb1.v = pb0.v + uy * la;
  }

  const points = sketch.points.map((p) => {
    const m = pointById.get(p.id);
    return m ? { id: m.id, u: m.u, v: m.v } : p;
  });

  return { ...sketch, points, segments };
}

export function addConstraint(
  sketch: CoreSketch,
  c: Omit<SketchConstraint, "id"> & { id?: string },
): CoreSketch {
  const id = c.id ?? `c-${sketch.constraints.length}`;
  return {
    ...sketch,
    constraints: [...sketch.constraints, { ...c, id } as SketchConstraint],
  };
}
