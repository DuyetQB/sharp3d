import * as THREE from "three";
import { addBufferMesh, removeNode } from "@/core/document/mutations";
import type { BooleanOp, MeshRecord, SceneDocument } from "@/core/schema";
import { evaluateBooleanGeometry } from "@/rendering/evaluate-boolean";
import { useSceneStore } from "@/store/sceneStore";

/**
 * CAD-style destructive boolean:
 * computes result mesh and replaces the two source nodes with that result.
 */
export function applyBooleanAndReplace(op: BooleanOp, aId: string, bId: string): string | null {
  const state = useSceneStore.getState();
  const { document } = state;
  const aNode = document.nodesById[aId];
  if (!aNode || aNode.type !== "mesh") return null;

  const tempMesh: MeshRecord = {
    id: "__boolean_out__",
    type: "mesh",
    name: `${op}-${Date.now()}`,
    parentId: null,
    visible: true,
    locked: false,
    transform: {
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
    },
    material: { ...aNode.material },
    geometry: { kind: "boolean", op, targetA: aId, targetB: bId },
  };

  const geometry = evaluateBooleanGeometry(document as SceneDocument, tempMesh);
  if (!geometry) return null;

  const positions =
    geometry.getAttribute("position") instanceof THREE.BufferAttribute
      ? Array.from((geometry.getAttribute("position") as THREE.BufferAttribute).array as ArrayLike<number>)
      : [];
  const indices = geometry.index ? Array.from(geometry.index.array as ArrayLike<number>) : [];
  geometry.dispose();

  if (positions.length === 0) return null;

  state.commit();
  let next = state.document;
  const created = addBufferMesh(next, positions, indices, `${op}-result`, aNode.material);
  next = created.doc;
  next = removeNode(next, aId);
  next = removeNode(next, bId);

  useSceneStore.setState({
    document: next,
    selectedIds: [created.id],
    future: [],
  });
  return created.id;
}
