import { nanoid } from "nanoid";
import type { LegacySketchData } from "@/lib/legacy-types";
import type {
  BooleanOp,
  CoreSketch,
  GeometryDescriptor,
  GroupRecord,
  MaterialState,
  MeshRecord,
  SceneDocument,
  SceneNode,
  TransformState,
} from "../schema";
import { PROJECT_FORMAT_VERSION } from "../schema";
import { createInitialDocument } from "./empty-document";

function cloneDoc(doc: SceneDocument): SceneDocument {
  return structuredClone(doc);
}

function defaultParentId(doc: SceneDocument): string | null {
  const first = doc.rootIds[0];
  if (!first) return null;
  const n = doc.nodesById[first];
  if (n?.type === "group") return first;
  return null;
}

export function insertNode(doc: SceneDocument, node: SceneNode, parentId: string | null): SceneDocument {
  const d = cloneDoc(doc);
  d.nodesById[node.id] = { ...node, parentId };
  if (parentId) {
    const p = d.nodesById[parentId];
    if (p?.type === "group" && !p.childIds.includes(node.id)) {
      p.childIds = [...p.childIds, node.id];
    }
  } else {
    if (!d.rootIds.includes(node.id)) d.rootIds = [...d.rootIds, node.id];
  }
  return d;
}

export function removeNode(doc: SceneDocument, id: string): SceneDocument {
  const d = cloneDoc(doc);
  const collect = (nid: string, acc: Set<string>) => {
    acc.add(nid);
    const n = d.nodesById[nid];
    if (n?.type === "group") n.childIds.forEach((c) => collect(c, acc));
  };
  const toDelete = new Set<string>();
  collect(id, toDelete);

  for (const nid of toDelete) {
    const n = d.nodesById[nid];
    if (n?.parentId) {
      const p = d.nodesById[n.parentId];
      if (p?.type === "group") {
        p.childIds = p.childIds.filter((c) => c !== nid);
      }
    } else {
      d.rootIds = d.rootIds.filter((r) => r !== nid);
    }
    delete d.nodesById[nid];
  }
  return d;
}

export function addPrimitiveMesh(
  doc: SceneDocument,
  shape: "cube" | "sphere" | "cylinder",
  args: number[],
  name: string,
  material: MaterialState,
): { doc: SceneDocument; id: string } {
  const id = nanoid(8);
  const parentId = defaultParentId(doc);
  const mesh: MeshRecord = {
    id,
    type: "mesh",
    name,
    parentId,
    visible: true,
    locked: false,
    transform: {
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
    },
    material: { ...material },
    geometry: { kind: "primitive", shape, args },
  };
  return { doc: insertNode(doc, mesh, parentId), id };
}

export function addHelixMesh(
  doc: SceneDocument,
  name: string,
  material: MaterialState,
): { doc: SceneDocument; id: string } {
  const id = nanoid(8);
  const parentId = defaultParentId(doc);
  const mesh: MeshRecord = {
    id,
    type: "mesh",
    name,
    parentId,
    visible: true,
    locked: false,
    transform: {
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
    },
    material: { ...material },
    geometry: {
      kind: "helix",
      radius: 0.6,
      height: 2,
      turns: 4,
      tube: 0.08,
      radialSegments: 12,
      tubularSegments: 180,
    },
  };
  return { doc: insertNode(doc, mesh, parentId), id };
}

export function addGearMesh(
  doc: SceneDocument,
  name: string,
  material: MaterialState,
): { doc: SceneDocument; id: string } {
  const id = nanoid(8);
  const parentId = defaultParentId(doc);
  const mesh: MeshRecord = {
    id,
    type: "mesh",
    name,
    parentId,
    visible: true,
    locked: false,
    transform: {
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
    },
    material: { ...material },
    geometry: {
      kind: "gear",
      teeth: 16,
      innerRadius: 0.45,
      outerRadius: 0.8,
      toothDepth: 0.12,
      depth: 0.3,
    },
  };
  return { doc: insertNode(doc, mesh, parentId), id };
}

export function addExtrudeMesh(
  doc: SceneDocument,
  legacySketch: LegacySketchData,
  depth: number,
  name: string,
  material: MaterialState,
  sketch?: CoreSketch,
): { doc: SceneDocument; id: string } {
  const id = nanoid(8);
  const parentId = defaultParentId(doc);
  const mesh: MeshRecord = {
    id,
    type: "mesh",
    name,
    parentId,
    visible: true,
    locked: false,
    transform: {
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
    },
    material: { ...material },
    geometry: { kind: "extrude", legacySketch, depth, sketch },
  };
  return { doc: insertNode(doc, mesh, parentId), id };
}

export function addBooleanMesh(
  doc: SceneDocument,
  op: BooleanOp,
  targetA: string,
  targetB: string,
  name: string,
  material: MaterialState,
): { doc: SceneDocument; id: string } {
  const id = nanoid(8);
  const parentId = defaultParentId(doc);
  const mesh: MeshRecord = {
    id,
    type: "mesh",
    name,
    parentId,
    visible: true,
    locked: false,
    transform: {
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
    },
    material: { ...material },
    geometry: { kind: "boolean", op, targetA, targetB },
  };
  return { doc: insertNode(doc, mesh, parentId), id };
}

export function addBufferMesh(
  doc: SceneDocument,
  positions: number[],
  indices: number[],
  name: string,
  material: MaterialState,
): { doc: SceneDocument; id: string } {
  const id = nanoid(8);
  const parentId = defaultParentId(doc);
  const mesh: MeshRecord = {
    id,
    type: "mesh",
    name,
    parentId,
    visible: true,
    locked: false,
    transform: {
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
    },
    material: { ...material },
    geometry: { kind: "buffer", positions, indices },
  };
  return { doc: insertNode(doc, mesh, parentId), id };
}

export function updateMeshTransform(
  doc: SceneDocument,
  id: string,
  t: Partial<TransformState>,
): SceneDocument {
  return updateNodeTransform(doc, id, t);
}

export function updateNodeTransform(
  doc: SceneDocument,
  id: string,
  t: Partial<TransformState>,
): SceneDocument {
  const d = cloneDoc(doc);
  const n = d.nodesById[id];
  if (!n) return d;
  n.transform = {
    position: t.position ?? n.transform.position,
    rotation: t.rotation ?? n.transform.rotation,
    scale: t.scale ?? n.transform.scale,
  };
  return d;
}

export function updateMeshMaterial(
  doc: SceneDocument,
  id: string,
  m: Partial<MaterialState>,
): SceneDocument {
  const d = cloneDoc(doc);
  const n = d.nodesById[id];
  if (!n || n.type !== "mesh") return d;
  n.material = { ...n.material, ...m };
  return d;
}

export function updateMeshGeometry(
  doc: SceneDocument,
  id: string,
  geometry: GeometryDescriptor,
): SceneDocument {
  const d = cloneDoc(doc);
  const n = d.nodesById[id];
  if (!n || n.type !== "mesh") return d;
  n.geometry = geometry;
  return d;
}

export function renameNode(doc: SceneDocument, id: string, name: string): SceneDocument {
  const d = cloneDoc(doc);
  const n = d.nodesById[id];
  if (n) n.name = name;
  return d;
}

export function toggleVisible(doc: SceneDocument, id: string): SceneDocument {
  const d = cloneDoc(doc);
  const n = d.nodesById[id];
  if (n) n.visible = !n.visible;
  return d;
}

export function toggleLock(doc: SceneDocument, id: string): SceneDocument {
  const d = cloneDoc(doc);
  const n = d.nodesById[id];
  if (n) n.locked = !n.locked;
  return d;
}

export function groupNodes(doc: SceneDocument, childIds: string[]): { doc: SceneDocument; groupId: string } | null {
  if (childIds.length < 2) return null;
  const d = cloneDoc(doc);
  const parentId = d.nodesById[childIds[0]!]?.parentId ?? null;
  const gid = nanoid(8);
  const group: GroupRecord = {
    id: gid,
    type: "group",
    name: "Group",
    parentId,
    visible: true,
    locked: false,
    transform: {
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
    },
    childIds: [...childIds],
  };
  d.nodesById[gid] = group;

  if (parentId) {
    const p = d.nodesById[parentId];
    if (p?.type === "group") {
      const idx = Math.min(...childIds.map((id) => p.childIds.indexOf(id)).filter((i) => i >= 0));
      const filtered = p.childIds.filter((c) => !childIds.includes(c));
      const insertAt = idx >= 0 ? idx : filtered.length;
      p.childIds = [...filtered.slice(0, insertAt), gid, ...filtered.slice(insertAt)];
    }
  } else {
    const firstIdx = Math.min(...childIds.map((id) => d.rootIds.indexOf(id)).filter((i) => i >= 0));
    d.rootIds = d.rootIds.filter((r) => !childIds.includes(r));
    d.rootIds.splice(firstIdx >= 0 ? firstIdx : d.rootIds.length, 0, gid);
  }

  for (const cid of childIds) {
    const c = d.nodesById[cid];
    if (c) c.parentId = gid;
  }
  return { doc: d, groupId: gid };
}

export function duplicateMesh(doc: SceneDocument, id: string): { doc: SceneDocument; newId: string } | null {
  const n = doc.nodesById[id];
  if (!n || n.type !== "mesh") return null;
  const newId = nanoid(8);
  const d = cloneDoc(doc);
  const copy = structuredClone(n) as MeshRecord;
  copy.id = newId;
  copy.name = `${n.name} copy`;
  copy.transform = {
    ...copy.transform,
    position: [
      copy.transform.position[0] + 0.5,
      copy.transform.position[1],
      copy.transform.position[2] + 0.5,
    ],
  };
  return { doc: insertNode(d, copy, n.parentId), newId };
}

/** Replace entire document (load / reset). */
export function replaceDocument(doc: SceneDocument): SceneDocument {
  if (doc.formatVersion !== PROJECT_FORMAT_VERSION) return doc;
  return cloneDoc(doc);
}

export function ensureDocumentShape(doc: SceneDocument): SceneDocument {
  if (doc.rootIds.length > 0 && doc.nodesById[doc.rootIds[0]!]) return doc;
  return createInitialDocument();
}
