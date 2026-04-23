import type {
  GroupRecord,
  MeshRecord,
  SceneDocument,
  SceneNode,
} from "../schema";

export function getNode(doc: SceneDocument, id: string): SceneNode | undefined {
  return doc.nodesById[id];
}

export function getParent(doc: SceneDocument, id: string): GroupRecord | null {
  const n = doc.nodesById[id];
  if (!n?.parentId) return null;
  const p = doc.nodesById[n.parentId];
  return p?.type === "group" ? p : null;
}

export function listChildIds(doc: SceneDocument, groupId: string): string[] {
  const g = doc.nodesById[groupId];
  if (!g || g.type !== "group") return [];
  return g.childIds;
}

/** Depth-first mesh ids under roots (stable order). */
export function collectMeshIds(doc: SceneDocument): string[] {
  const out: string[] = [];
  const visit = (id: string) => {
    const n = doc.nodesById[id];
    if (!n) return;
    if (n.type === "mesh") out.push(id);
    else n.childIds.forEach(visit);
  };
  doc.rootIds.forEach(visit);
  return out;
}

export function countMeshes(doc: SceneDocument): number {
  return collectMeshIds(doc).length;
}

/** True when this node and every ancestor group is visible. */
export function isEffectivelyVisible(doc: SceneDocument, id: string): boolean {
  let walkId: string | null = id;
  while (walkId) {
    const node: SceneNode | undefined = doc.nodesById[walkId];
    if (!node || !node.visible) return false;
    walkId = node.parentId;
  }
  return true;
}

export function isMesh(node: SceneNode): node is MeshRecord {
  return node.type === "mesh";
}

export function isGroup(node: SceneNode): node is GroupRecord {
  return node.type === "group";
}

/** Ordered ancestor chain from root → … → node (excluding node). */
export function ancestorChain(doc: SceneDocument, nodeId: string): string[] {
  const chain: string[] = [];
  let cur: string | null = doc.nodesById[nodeId]?.parentId ?? null;
  while (cur) {
    chain.unshift(cur);
    cur = doc.nodesById[cur]?.parentId ?? null;
  }
  return chain;
}
