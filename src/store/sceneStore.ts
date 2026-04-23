import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import type { LegacySketchData } from "@/lib/legacy-types";
import type {
  BooleanOp,
  MaterialState,
  MeshOperation,
  MeshRecord,
  ProjectFileV2,
  SceneDocument,
  TransformState,
} from "@/core/schema";
import { PROJECT_FORMAT_VERSION } from "@/core/schema";
import {
  addBooleanMesh,
  addBufferMesh,
  addExtrudeMesh,
  addGearMesh,
  addHelixMesh,
  addPrimitiveMesh,
  duplicateMesh,
  groupNodes,
  removeNode,
  renameNode,
  replaceDocument,
  toggleLock,
  toggleVisible,
  updateMeshGeometry,
  updateMeshMaterial,
  updateNodeTransform,
} from "@/core/document/mutations";
import { collectMeshIds, countMeshes } from "@/core/document/queries";
import { createInitialDocument } from "@/core/document/empty-document";
import { migrateV1ToDocument } from "@/core/migration/v1-to-v2";
import { coreSketchFromPrimitives } from "@/core/sketch/from-primitives";
import { canAddMeshNode } from "@/store/productStore";
import type { LegacySceneObject } from "@/lib/legacy-types";

const HISTORY_LIMIT = 120;

type HistorySnap = {
  document: SceneDocument;
  selectedIds: string[];
};

function snap(d: SceneDocument, sel: string[]): HistorySnap {
  return structuredClone({ document: d, selectedIds: sel });
}

interface SceneStoreState {
  document: SceneDocument;
  selectedIds: string[];

  past: HistorySnap[];
  future: HistorySnap[];

  /** Push current state to undo stack (call before mutating). */
  commit: (label?: string) => void;

  select: (id: string | null, opts?: { additive?: boolean }) => void;
  clearSelection: () => void;

  addPrimitive: (kind: "cube" | "sphere" | "cylinder") => string | null;
  addHelix: () => string | null;
  addGear: () => string | null;
  addExtrudedSketch: (legacy: LegacySketchData, depth: number) => string | null;
  addBooleanResult: (op: BooleanOp, aId: string, bId: string) => string | null;
  groupSelected: () => string | null;
  importBufferMesh: (
    positions: number[],
    indices: number[],
    name: string,
  ) => string | null;

  setTransform: (id: string, t: Partial<TransformState>) => void;
  updateMaterial: (id: string, m: Partial<MaterialState>) => void;
  updateGeometry: (id: string, geometry: MeshRecord["geometry"]) => void;
  updateHoleOperation: (
    id: string,
    opIndex: number,
    next: Extract<MeshOperation, { type: "hole" }>,
  ) => void;
  rename: (id: string, name: string) => void;
  toggleNodeVisible: (id: string) => void;
  toggleNodeLock: (id: string) => void;
  remove: (id: string) => void;
  duplicate: (id: string) => string | null;

  undo: () => void;
  redo: () => void;

  loadProject: (file: ProjectFileV2) => void;
  loadLegacyV1: (objects: LegacySceneObject[], selectedId: string | null) => void;
  exportProject: () => ProjectFileV2;
  reset: () => void;

  /** Flat mesh ids for rendering (depth-first). */
  meshIdsInOrder: () => string[];
}

const defaultMaterial = (): MaterialState => ({
  color: "#6ea8fe",
  metalness: 0.12,
  roughness: 0.52,
});

const primNames: Record<string, string> = {
  cube: "Cube",
  sphere: "Sphere",
  cylinder: "Cylinder",
};

export const useSceneStore = create<SceneStoreState>()(
  subscribeWithSelector((set, get) => ({
    document: createInitialDocument(),
    selectedIds: [],
    past: [],
    future: [],

    commit: () => {
      const { document, selectedIds, past } = get();
      const nextPast = [...past, snap(document, selectedIds)];
      if (nextPast.length > HISTORY_LIMIT) nextPast.shift();
      set({ past: nextPast, future: [] });
    },

    select: (id, opts) => {
      if (id === null) {
        set({ selectedIds: [] });
        return;
      }
      if (opts?.additive) {
        set((s) => ({
          selectedIds: s.selectedIds.includes(id)
            ? s.selectedIds.filter((x) => x !== id)
            : [...s.selectedIds, id],
        }));
      } else {
        set({ selectedIds: [id] });
      }
    },

    clearSelection: () => set({ selectedIds: [] }),

    addPrimitive: (kind) => {
      const doc = get().document;
      if (!canAddMeshNode(countMeshes(doc))) {
        alert("Free plan limit: max 100 mesh objects.");
        return null;
      }
      get().commit();
      const args =
        kind === "cube"
          ? [1, 1, 1]
          : kind === "sphere"
            ? [0.6, 32, 24]
            : [0.5, 0.5, 1, 32];
      const { doc: next, id } = addPrimitiveMesh(
        doc,
        kind,
        args,
        primNames[kind] ?? "Mesh",
        defaultMaterial(),
      );
      set({ document: next, selectedIds: [id] });
      return id;
    },

    addExtrudedSketch: (legacy, depth) => {
      const doc = get().document;
      if (!canAddMeshNode(countMeshes(doc))) {
        alert("Free plan limit: max 100 mesh objects.");
        return null;
      }
      get().commit();
      const sketch = coreSketchFromPrimitives(
        legacy.plane,
        legacy.offset,
        legacy.primitives,
      );
      const { doc: next, id } = addExtrudeMesh(
        doc,
        legacy,
        depth,
        "Extrusion",
        defaultMaterial(),
        sketch,
      );
      set({ document: next, selectedIds: [id] });
      return id;
    },

    addBooleanResult: (op, aId, bId) => {
      const doc = get().document;
      if (!canAddMeshNode(countMeshes(doc))) {
        alert("Free plan limit: max 100 mesh objects.");
        return null;
      }
      get().commit();
      const name =
        op === "union" ? "Union" : op === "subtract" ? "Subtract" : "Intersect";
      const { doc: next, id } = addBooleanMesh(
        doc,
        op,
        aId,
        bId,
        name,
        defaultMaterial(),
      );
      set({ document: next, selectedIds: [id] });
      return id;
    },

    groupSelected: () => {
      const { selectedIds, document } = get();
      if (selectedIds.length < 2) return null;
      get().commit();
      const res = groupNodes(document, selectedIds);
      if (!res) return null;
      set({ document: res.doc, selectedIds: [res.groupId] });
      return res.groupId;
    },

    importBufferMesh: (positions, indices, name) => {
      const doc = get().document;
      if (!canAddMeshNode(countMeshes(doc))) {
        alert("Free plan limit: max 100 mesh objects.");
        return null;
      }
      get().commit();
      const { doc: next, id } = addBufferMesh(
        doc,
        positions,
        indices,
        name,
        defaultMaterial(),
      );
      set({ document: next, selectedIds: [id] });
      return id;
    },

    addHelix: () => {
      const doc = get().document;
      if (!canAddMeshNode(countMeshes(doc))) {
        alert("Free plan limit: max 100 mesh objects.");
        return null;
      }
      get().commit();
      const { doc: next, id } = addHelixMesh(doc, "Helix", defaultMaterial());
      set({ document: next, selectedIds: [id] });
      return id;
    },

    addGear: () => {
      const doc = get().document;
      if (!canAddMeshNode(countMeshes(doc))) {
        alert("Free plan limit: max 100 mesh objects.");
        return null;
      }
      get().commit();
      const { doc: next, id } = addGearMesh(doc, "Gear", defaultMaterial());
      set({ document: next, selectedIds: [id] });
      return id;
    },

    setTransform: (id, t) => {
      set((s) => ({
        document: updateNodeTransform(s.document, id, t),
      }));
    },

    updateMaterial: (id, m) => {
      set((s) => ({
        document: updateMeshMaterial(s.document, id, m),
      }));
    },

    updateGeometry: (id, geometry) => {
      set((s) => ({
        document: updateMeshGeometry(s.document, id, geometry),
      }));
    },

    updateHoleOperation: (id, opIndex, nextOp) => {
      get().commit();
      set((s) => {
        const doc = structuredClone(s.document);
        const n = doc.nodesById[id];
        if (!n || n.type !== "mesh") return { document: s.document };
        const ops = [...(n.operations ?? [])];
        if (opIndex < 0 || opIndex >= ops.length) return { document: s.document };
        ops[opIndex] = nextOp;
        n.operations = ops;
        return { document: doc };
      });
    },

    rename: (id, name) => {
      get().commit();
      set((s) => ({ document: renameNode(s.document, id, name) }));
    },

    toggleNodeVisible: (id) => {
      get().commit();
      set((s) => ({ document: toggleVisible(s.document, id) }));
    },

    toggleNodeLock: (id) => {
      get().commit();
      set((s) => ({ document: toggleLock(s.document, id) }));
    },

    remove: (id) => {
      get().commit();
      set((s) => ({
        document: removeNode(s.document, id),
        selectedIds: s.selectedIds.filter((x) => x !== id),
      }));
    },

    duplicate: (id) => {
      get().commit();
      const res = duplicateMesh(get().document, id);
      if (!res) return null;
      set({ document: res.doc, selectedIds: [res.newId] });
      return res.newId;
    },

    undo: () => {
      const { past, future, document, selectedIds } = get();
      if (past.length === 0) return;
      const prev = past[past.length - 1]!;
      const cur = snap(document, selectedIds);
      set({
        past: past.slice(0, -1),
        future: [cur, ...future].slice(0, HISTORY_LIMIT),
        document: prev.document,
        selectedIds: prev.selectedIds,
      });
    },

    redo: () => {
      const { past, future, document, selectedIds } = get();
      if (future.length === 0) return;
      const [next, ...rest] = future;
      const cur = snap(document, selectedIds);
      set({
        past: [...past, cur].slice(-HISTORY_LIMIT),
        future: rest,
        document: next!.document,
        selectedIds: next!.selectedIds,
      });
    },

    loadProject: (file) => {
      if (file.formatVersion !== PROJECT_FORMAT_VERSION) {
        console.warn("Unknown format version");
      }
      set({
        document: replaceDocument(file.document),
        selectedIds: file.selectedIds ?? [],
        past: [],
        future: [],
      });
    },

    loadLegacyV1: (objects, selectedId) => {
      set({
        document: migrateV1ToDocument(objects),
        selectedIds: selectedId ? [selectedId] : [],
        past: [],
        future: [],
      });
    },

    exportProject: () => {
      const { document, selectedIds } = get();
      return {
        formatVersion: PROJECT_FORMAT_VERSION,
        document,
        selectedIds,
      };
    },

    reset: () =>
      set({
        document: createInitialDocument(),
        selectedIds: [],
        past: [],
        future: [],
      }),

    meshIdsInOrder: () => collectMeshIds(get().document),
  })),
);

export function getPrimaryMesh(state: SceneStoreState): MeshRecord | null {
  const id = state.selectedIds[0];
  if (!id) return null;
  const n = state.document.nodesById[id];
  return n?.type === "mesh" ? n : null;
}

export type SceneStoreSnapshot = ReturnType<typeof useSceneStore.getState>;
