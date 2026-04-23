import * as THREE from "three";
import { exportOBJ, exportSTL } from "@/lib/three/exporters";
import type { MeshRecord } from "@/core/schema";
import { collectMeshIds, isEffectivelyVisible } from "@/core/document/queries";
import { useSceneStore } from "@/store/sceneStore";
import { isBooleanGeometry } from "@/rendering/build-mesh-geometry";
import { evaluateBooleanGeometry } from "@/rendering/evaluate-boolean";
import { computeWorldMatrix4 } from "@/rendering/world-matrix";
import { triggerDownload } from "./save-load";
import { buildMeshNodeLocalGeometry } from "@/rendering/build-node-geometry";

/**
 * Exports selected mesh(es) — or the whole visible scene — using the same
 * geometry builders as the viewport (including boolean CSG evaluation).
 */
export function exportSelected() {
  const { document, selectedIds } = useSceneStore.getState();
  const ids = collectMeshIds(document);
  if (ids.length === 0) {
    alert("Nothing to export yet — add a shape first.");
    return;
  }

  const format = (prompt("Export format: stl or obj", "stl") ?? "").toLowerCase();
  if (format !== "stl" && format !== "obj") return;

  const exportIds =
    selectedIds.length > 0
      ? selectedIds.filter((id) => ids.includes(id))
      : ids.filter((id) => isEffectivelyVisible(document, id));

  const root = new THREE.Group();
  for (const id of exportIds) {
    const m = buildExportMesh(document, id);
    if (m) root.add(m);
  }

  if (root.children.length === 0) {
    alert("No visible meshes to export for the current selection.");
    return;
  }

  const text = format === "stl" ? exportSTL(root) : exportOBJ(root);
  const blob = new Blob([text], { type: "text/plain" });
  triggerDownload(blob, `sharp3d-${Date.now()}.${format}`);
}

function buildExportMesh(doc: ReturnType<typeof useSceneStore.getState>["document"], id: string) {
  const node = doc.nodesById[id] as MeshRecord | undefined;
  if (!node || node.type !== "mesh" || !isEffectivelyVisible(doc, id)) return null;

  let geometry: THREE.BufferGeometry | null = null;
  if (isBooleanGeometry(node.geometry)) {
    try {
      geometry = evaluateBooleanGeometry(doc, node);
    } catch {
      geometry = null;
    }
  } else {
    geometry = buildMeshNodeLocalGeometry(doc, node);
  }
  if (!geometry) return null;

  const world = computeWorldMatrix4(doc, id);
  const g = geometry.clone();
  g.applyMatrix4(world);
  const mesh = new THREE.Mesh(g);
  mesh.name = node.name;
  mesh.updateMatrixWorld(true);
  return mesh;
}
