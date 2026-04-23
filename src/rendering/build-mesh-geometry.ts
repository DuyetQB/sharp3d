import * as THREE from "three";
import type { GeometryDescriptor, MeshRecord } from "@/core/schema";
import { buildExtrudeGeometry } from "@/lib/three/geometry";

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
