import * as THREE from "three";
import type { MeshOperation } from "@/core/schema";
import { normalizeHoleOperation } from "@/core/operations/hole";
import { computeWorldMatrix4 } from "@/rendering/world-matrix";
import { useSceneStore } from "@/store/sceneStore";

export function addHoleOperation(params: {
  targetId: string;
  positionWorld: THREE.Vector3;
  normalWorld: THREE.Vector3;
  shape: "circle" | "square" | "triangle";
  radius: number;
  width: number;
  height: number;
  depth: number;
}) {
  const state = useSceneStore.getState();
  const node = state.document.nodesById[params.targetId];
  if (!node || node.type !== "mesh" || node.geometry.kind === "boolean") return false;

  const world = computeWorldMatrix4(state.document, node.id);
  const inv = world.clone().invert();
  const normalMatrix = new THREE.Matrix3().getNormalMatrix(inv);

  const localPos = params.positionWorld.clone().applyMatrix4(inv);
  const localNormal = params.normalWorld.clone().applyMatrix3(normalMatrix).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), localNormal);
  const e = new THREE.Euler().setFromQuaternion(q, "XYZ");

  const op = normalizeHoleOperation({
    type: "hole",
    shape: params.shape,
    position: [localPos.x, localPos.y, localPos.z],
    rotation: [e.x, e.y, e.z],
    params: {
      radius: params.radius,
      width: params.width,
      height: params.height,
      depth: params.depth,
    },
  } as Extract<MeshOperation, { type: "hole" }>);

  state.commit();
  const next = structuredClone(state.document);
  const mesh = next.nodesById[node.id];
  if (!mesh || mesh.type !== "mesh") return false;
  mesh.operations = [...(mesh.operations ?? []), op];

  useSceneStore.setState({
    document: next,
    selectedIds: [node.id],
    future: [],
  });
  return true;
}
