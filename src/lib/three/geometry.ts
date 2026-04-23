import * as THREE from "three";
import type { LegacySketchData, LegacySketchPrimitive } from "@/lib/legacy-types";
import type { SketchPlane } from "@/core/schema";

/**
 * Build a Three.js Shape (or Shapes) from the sketch primitives.
 * Each primitive becomes its own shape — we don't attempt boolean union here
 * to keep the MVP simple and avoid CSG dependencies.
 */
export function sketchToShapes(primitives: LegacySketchPrimitive[]): THREE.Shape[] {
  const shapes: THREE.Shape[] = [];

  for (const p of primitives) {
    if (p.kind === "rect") {
      const s = new THREE.Shape();
      const [x0, y0] = p.min;
      const [x1, y1] = p.max;
      s.moveTo(x0, y0);
      s.lineTo(x1, y0);
      s.lineTo(x1, y1);
      s.lineTo(x0, y1);
      s.lineTo(x0, y0);
      shapes.push(s);
    } else if (p.kind === "circle") {
      const s = new THREE.Shape();
      s.absarc(p.center[0], p.center[1], p.radius, 0, Math.PI * 2, false);
      shapes.push(s);
    } else if (p.kind === "line") {
      // Lines alone cannot be extruded into a solid — skip during extrusion.
      continue;
    }
  }

  return shapes;
}

export function buildExtrudeGeometry(
  sketch: LegacySketchData,
  depth: number,
): THREE.BufferGeometry {
  const shapes = sketchToShapes(sketch.primitives);
  if (shapes.length === 0) {
    // Fallback so we never return an empty geometry — a tiny cube is a sane default.
    return new THREE.BoxGeometry(0.25, 0.25, 0.25);
  }

  const geom = new THREE.ExtrudeGeometry(shapes, {
    depth: Math.max(0.01, depth),
    bevelEnabled: false,
    curveSegments: 32,
  });

  // ExtrudeGeometry is built on the XY plane extruding along +Z.
  // Rotate it to match the requested world plane so the result sits correctly.
  const m = new THREE.Matrix4();
  if (sketch.plane === "xz") {
    // Map local X->world X, local Y->world Z, extrude (+Z) -> world +Y.
    m.makeRotationX(-Math.PI / 2);
    geom.applyMatrix4(m);
    geom.translate(0, sketch.offset, 0);
  } else if (sketch.plane === "yz") {
    m.makeRotationY(Math.PI / 2);
    geom.applyMatrix4(m);
    geom.translate(sketch.offset, 0, 0);
  } else {
    // xy plane — extrude along +Z as-is
    geom.translate(0, 0, sketch.offset);
  }

  geom.computeVertexNormals();
  return geom;
}

/** Map a world-space point onto the 2D local coords of a sketch plane. */
export function worldToSketch(
  point: THREE.Vector3,
  plane: SketchPlane,
): [number, number] {
  if (plane === "xy") return [point.x, point.y];
  if (plane === "xz") return [point.x, point.z];
  return [point.y, point.z];
}

/** Map a sketch-space 2D point back to a world-space Vector3. */
export function sketchToWorld(
  x: number,
  y: number,
  plane: SketchPlane,
  offset: number,
): THREE.Vector3 {
  if (plane === "xy") return new THREE.Vector3(x, y, offset);
  if (plane === "xz") return new THREE.Vector3(x, offset, y);
  return new THREE.Vector3(offset, x, y);
}
