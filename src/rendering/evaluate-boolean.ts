import * as THREE from "three";
import {
  ADDITION,
  Brush,
  Evaluator,
  INTERSECTION,
  SUBTRACTION,
} from "three-bvh-csg";
import type { BooleanOp, MeshRecord, SceneDocument } from "@/core/schema";
import { buildMeshNodeLocalGeometry } from "./build-node-geometry";
import { computeWorldMatrix4 } from "./world-matrix";

const evaluator = new Evaluator();

/**
 * Evaluates a boolean mesh in world space, then bakes vertices into the mesh's
 * local frame so the node's transform continues to work like any other object.
 */
export function evaluateBooleanGeometry(
  doc: SceneDocument,
  mesh: MeshRecord,
  depth = 0,
): THREE.BufferGeometry | null {
  if (depth > 8) {
    return new THREE.BoxGeometry(0.12, 0.12, 0.12);
  }
  const g = mesh.geometry;
  if (g.kind !== "boolean") return null;

  const nodeA = doc.nodesById[g.targetA];
  const nodeB = doc.nodesById[g.targetB];
  if (!nodeA || !nodeB || nodeA.type !== "mesh" || nodeB.type !== "mesh") {
    return new THREE.BoxGeometry(0.15, 0.15, 0.15);
  }

  const geoA = resolveRenderableLocalGeometry(doc, nodeA, depth + 1);
  const geoB = resolveRenderableLocalGeometry(doc, nodeB, depth + 1);
  if (!geoA || !geoB) return new THREE.BoxGeometry(0.15, 0.15, 0.15);

  const worldA = computeWorldMatrix4(doc, nodeA.id);
  const worldB = computeWorldMatrix4(doc, nodeB.id);
  const worldOut = computeWorldMatrix4(doc, mesh.id);

  const ga = geoA.clone();
  ga.applyMatrix4(worldA);
  const gb = geoB.clone();
  gb.applyMatrix4(worldB);

  const brushA = new Brush(ga, new THREE.MeshStandardMaterial({ color: 0x8899ff }));
  const brushB = new Brush(gb, new THREE.MeshStandardMaterial({ color: 0xff9988 }));
  brushA.updateMatrixWorld();
  brushB.updateMatrixWorld();

  const op = opToCsg(g.op);
  const resultBrush = evaluator.evaluate(brushA, brushB, op);
  const outGeo = (resultBrush.geometry as THREE.BufferGeometry).clone();
  const inv = new THREE.Matrix4().copy(worldOut).invert();
  outGeo.applyMatrix4(inv);
  outGeo.computeVertexNormals();
  return outGeo;
}

function opToCsg(op: BooleanOp) {
  if (op === "union") return ADDITION;
  if (op === "subtract") return SUBTRACTION;
  return INTERSECTION;
}

/** Resolves geometry for CSG operands (no nested booleans in MVP). */
function resolveRenderableLocalGeometry(
  doc: SceneDocument,
  mesh: MeshRecord,
  depth: number,
): THREE.BufferGeometry | null {
  if (depth > 10) {
    return new THREE.BoxGeometry(0.1, 0.1, 0.1);
  }
  if (mesh.geometry.kind === "boolean") {
    return evaluateBooleanGeometry(doc, mesh, depth);
  }
  return buildMeshNodeLocalGeometry(doc, mesh);
}
