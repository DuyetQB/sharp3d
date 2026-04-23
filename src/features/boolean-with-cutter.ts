import * as THREE from "three";
import { CSG } from "three-csg-ts";
import type { BooleanOp, MeshOperation, MeshRecord, SceneDocument } from "@/core/schema";
import { updateMeshGeometry } from "@/core/document/mutations";
import { isBooleanGeometry } from "@/rendering/build-mesh-geometry";
import { buildMeshNodeLocalGeometry } from "@/rendering/build-node-geometry";
import { evaluateBooleanGeometry } from "@/rendering/evaluate-boolean";
import { computeWorldMatrix4 } from "@/rendering/world-matrix";
import { useSceneStore } from "@/store/sceneStore";

export function applyCutterToMesh(params: {
  targetId: string;
  cutterGeometry: THREE.BufferGeometry;
  cutterMatrixWorld: THREE.Matrix4;
  op: BooleanOp;
  operation?: MeshOperation;
}) {
  const state = useSceneStore.getState();
  const targetNode = state.document.nodesById[params.targetId];
  if (!targetNode || targetNode.type !== "mesh") return false;

  const targetGeo = resolveGeometry(state.document, targetNode);
  if (!targetGeo) return false;
  const targetWorld = computeWorldMatrix4(state.document, targetNode.id);

  const ga = ensureIndexedGeometry(targetGeo.clone().applyMatrix4(targetWorld));
  const gb = ensureIndexedGeometry(
    params.cutterGeometry.clone().applyMatrix4(params.cutterMatrixWorld),
  );
  if (!ga || !gb) return false;

  const meshA = new THREE.Mesh(ga, new THREE.MeshStandardMaterial());
  const meshB = new THREE.Mesh(gb, new THREE.MeshStandardMaterial());
  meshA.updateMatrixWorld(true);
  meshB.updateMatrixWorld(true);

  let result: THREE.Mesh;
  try {
    result =
      params.op === "union"
        ? CSG.union(meshA, meshB)
        : params.op === "intersect"
          ? CSG.intersect(meshA, meshB)
          : CSG.subtract(meshA, meshB);
  } catch (err) {
    console.warn("CSG evaluate failed for cutter op", err);
    return false;
  }
  const out = ensureIndexedGeometry((result.geometry as THREE.BufferGeometry).clone());
  if (!out) return false;
  out.computeVertexNormals();
  out.computeBoundingSphere();

  const inv = targetWorld.clone().invert();
  out.applyMatrix4(inv);
  out.computeVertexNormals();

  const pos = out.getAttribute("position");
  const idx = out.index;
  if (!pos) return false;
  const geometry = {
    kind: "buffer" as const,
    positions: Array.from((pos.array as ArrayLike<number>) ?? []),
    indices: idx ? Array.from((idx.array as ArrayLike<number>) ?? []) : [],
  };

  const updated = updateMeshGeometry(state.document, targetNode.id, geometry);
  const next = structuredClone(updated);
  const n = next.nodesById[targetNode.id] as MeshRecord;
  if (params.operation) {
    n.operations = [...(n.operations ?? []), params.operation];
  }

  state.commit();
  useSceneStore.setState({
    document: next,
    selectedIds: [targetNode.id],
    future: [],
  });
  return true;
}

function resolveGeometry(doc: SceneDocument, node: MeshRecord) {
  if (isBooleanGeometry(node.geometry)) {
    return evaluateBooleanGeometry(doc, node);
  }
  return buildMeshNodeLocalGeometry(doc, node);
}

function ensureIndexedGeometry(
  g: THREE.BufferGeometry,
): THREE.BufferGeometry | null {
  const pos = g.getAttribute("position");
  if (!pos || pos.count < 3) return null;
  if (g.index) return g;

  const count = pos.count;
  const indices = new Uint32Array(count - (count % 3));
  for (let i = 0; i < indices.length; i++) indices[i] = i;
  g.setIndex(new THREE.BufferAttribute(indices, 1));
  g.computeVertexNormals();
  return g;
}
