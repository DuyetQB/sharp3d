import * as THREE from "three";
import type { SceneDocument, SceneNode } from "@/core/schema";

/**
 * Composes world matrices from local TRS up the parent chain.
 * Lives in the rendering layer so parity with Three.js math is guaranteed.
 */
export function computeWorldMatrix4(doc: SceneDocument, nodeId: string): THREE.Matrix4 {
  const m = new THREE.Matrix4();
  const chain: string[] = [];
  let cur: string | null = nodeId;
  while (cur) {
    chain.unshift(cur);
    cur = doc.nodesById[cur]?.parentId ?? null;
  }
  m.identity();
  for (const id of chain) {
    const n = doc.nodesById[id];
    if (!n) continue;
    const lm = localMatrixFromNode(n);
    m.multiply(lm);
  }
  return m;
}

function localMatrixFromNode(n: SceneNode): THREE.Matrix4 {
  const t = n.transform;
  const m = new THREE.Matrix4();
  const e = new THREE.Euler(t.rotation[0], t.rotation[1], t.rotation[2], "XYZ");
  const q = new THREE.Quaternion().setFromEuler(e);
  m.compose(
    new THREE.Vector3(t.position[0], t.position[1], t.position[2]),
    q,
    new THREE.Vector3(t.scale[0], t.scale[1], t.scale[2]),
  );
  return m;
}
