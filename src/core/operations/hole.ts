import * as THREE from "three";
import type { MeshOperation } from "@/core/schema";

export type HoleOperation = Extract<MeshOperation, { type: "hole" }>;

export function normalizeHoleOperation(op: HoleOperation): HoleOperation {
  return {
    ...op,
    shape: op.shape ?? "circle",
    params: {
      radius: Math.max(0.02, op.params.radius ?? 0.2),
      width: Math.max(0.02, op.params.width ?? 0.4),
      height: Math.max(0.02, op.params.height ?? 0.4),
      depth: Math.max(0.02, op.params.depth ?? 0.8),
    },
  };
}

export function createHoleCutterGeometry(op: HoleOperation): THREE.BufferGeometry {
  const n = normalizeHoleOperation(op);
  if (n.shape === "square") {
    return new THREE.BoxGeometry(1, 1, 1);
  }
  if (n.shape === "triangle") {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.6);
    shape.lineTo(-0.52, -0.3);
    shape.lineTo(0.52, -0.3);
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, {
      depth: 1,
      bevelEnabled: false,
      curveSegments: 1,
      steps: 1,
    });
  }
  return new THREE.CylinderGeometry(1, 1, 1, 12, 1, false);
}

export function holeOperationMatrix(op: HoleOperation): THREE.Matrix4 {
  const n = normalizeHoleOperation(op);
  const p = new THREE.Vector3(n.position[0], n.position[1], n.position[2]);
  const e = new THREE.Euler(n.rotation[0], n.rotation[1], n.rotation[2], "XYZ");
  const q = new THREE.Quaternion().setFromEuler(e);
  const scale =
    n.shape === "circle"
      ? new THREE.Vector3(n.params.radius, n.params.radius, n.params.depth)
      : new THREE.Vector3(n.params.width, n.params.height, n.params.depth);
  return new THREE.Matrix4().compose(p, q, scale);
}
