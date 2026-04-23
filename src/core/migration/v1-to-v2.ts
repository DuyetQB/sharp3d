import { nanoid } from "nanoid";
import type { LegacySceneObject } from "@/lib/legacy-types";
import type { MeshRecord, SceneDocument } from "../schema";
import { PROJECT_FORMAT_VERSION } from "../schema";

/**
 * Converts the flat v1 object list into a v2 scene graph under a single root group.
 */
export function migrateV1ToDocument(
  objects: LegacySceneObject[],
): SceneDocument {
  const rootId = nanoid(8);
  const nodesById: SceneDocument["nodesById"] = {
    [rootId]: {
      id: rootId,
      type: "group",
      name: "Scene",
      parentId: null,
      visible: true,
      locked: false,
      transform: {
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      childIds: [],
    },
  };

  const childIds: string[] = [];
  for (const o of objects) {
    const mesh = legacyObjectToMesh(o);
    mesh.parentId = rootId;
    nodesById[mesh.id] = mesh;
    childIds.push(mesh.id);
  }
  (nodesById[rootId] as { childIds: string[] }).childIds = childIds;

  return {
    formatVersion: PROJECT_FORMAT_VERSION,
    rootIds: [rootId],
    nodesById,
  };
}

function legacyObjectToMesh(o: LegacySceneObject): MeshRecord {
  if (o.kind === "primitive") {
    return {
      id: o.id,
      type: "mesh",
      name: o.name,
      parentId: null,
      visible: o.visible,
      locked: o.locked,
      transform: {
        position: o.position,
        rotation: o.rotation,
        scale: o.scale,
      },
      material: {
        color: o.color,
        metalness: o.metalness,
        roughness: o.roughness,
      },
      geometry: {
        kind: "primitive",
        shape: o.primitive ?? "cube",
        args: o.params?.args ?? [1, 1, 1],
      },
    };
  }
  return {
    id: o.id,
    type: "mesh",
    name: o.name,
    parentId: null,
    visible: o.visible,
    locked: o.locked,
    transform: {
      position: o.position,
      rotation: o.rotation,
      scale: o.scale,
    },
    material: {
      color: o.color,
      metalness: o.metalness,
      roughness: o.roughness,
    },
    geometry: {
      kind: "extrude",
      legacySketch: o.sketch!,
      depth: o.extrudeDepth ?? 1,
      sketch: undefined,
    },
  };
}
