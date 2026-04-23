import * as THREE from "three";
import type { GeometryDescriptor, MeshRecord } from "@/core/schema";
import { buildExtrudeGeometry } from "@/lib/three/geometry";
import { buildHelixPoints } from "@/core/generators/helix";
import { buildGearProfile } from "@/core/generators/gear";

/**
 * Builds a Three.js BufferGeometry for a mesh node's descriptor (non-boolean).
 * Boolean meshes are resolved in `evaluateBooleanGeometry`.
 */
export function buildLocalGeometry(
  geometry: GeometryDescriptor,
): THREE.BufferGeometry | null {
  if (geometry.kind === "primitive") {
    const a = geometry.args;
    if (geometry.shape === "cube") {
      return new THREE.BoxGeometry(a[0] ?? 1, a[1] ?? 1, a[2] ?? 1);
    }
    if (geometry.shape === "sphere") {
      return new THREE.SphereGeometry(a[0] ?? 0.6, a[1] ?? 32, a[2] ?? 24);
    }
    return new THREE.CylinderGeometry(
      a[0] ?? 0.5,
      a[1] ?? 0.5,
      a[2] ?? 1,
      a[3] ?? 32,
    );
  }
  if (geometry.kind === "extrude") {
    return buildExtrudeGeometry(geometry.legacySketch, geometry.depth);
  }
  if (geometry.kind === "helix") {
    const pts = buildHelixPoints(geometry).map(
      (p) => new THREE.Vector3(p.x, p.z, p.y),
    );
    if (pts.length < 2) return null;
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(
      curve,
      Math.max(24, geometry.tubularSegments),
      Math.max(0.01, geometry.tube),
      Math.max(6, geometry.radialSegments),
      false,
    );
  }
  if (geometry.kind === "gear") {
    const points = buildGearProfile(geometry);
    if (points.length < 3) return null;
    const shape = new THREE.Shape();
    shape.moveTo(points[0]!.x, points[0]!.y);
    for (let i = 1; i < points.length; i++) {
      shape.lineTo(points[i]!.x, points[i]!.y);
    }
    shape.closePath();

    if (geometry.innerRadius > 0.02) {
      const hole = new THREE.Path();
      const segs = 48;
      for (let i = 0; i <= segs; i++) {
        const t = (i / segs) * Math.PI * 2;
        const x = Math.cos(t) * geometry.innerRadius * 0.5;
        const y = Math.sin(t) * geometry.innerRadius * 0.5;
        if (i === 0) hole.moveTo(x, y);
        else hole.lineTo(x, y);
      }
      shape.holes.push(hole);
    }

    return new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.01, geometry.depth),
      bevelEnabled: false,
      curveSegments: Math.max(16, geometry.teeth * 2),
      steps: 1,
    });
  }
  if (geometry.kind === "buffer") {
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(geometry.positions, 3),
    );
    if (geometry.indices?.length) {
      g.setIndex(geometry.indices);
    }
    g.computeVertexNormals();
    return g;
  }
  return null;
}

/** Whether this mesh needs async/heavy CSG evaluation. */
export function isBooleanGeometry(g: MeshRecord["geometry"]): boolean {
  return g.kind === "boolean";
}
