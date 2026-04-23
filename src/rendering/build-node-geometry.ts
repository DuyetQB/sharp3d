import * as THREE from "three";
import { CSG } from "three-csg-ts";
import type { MeshOperation, MeshRecord, SceneDocument } from "@/core/schema";
import {
  createHoleCutterGeometry,
  holeOperationMatrix,
  normalizeHoleOperation,
} from "@/core/operations/hole";
import { buildLocalGeometry } from "./build-mesh-geometry";

/**
 * Builds a mesh node geometry from base descriptor + operation stack.
 * Hole operations are stored in local space, so this remains stable when
 * the object transform changes later.
 */
export function buildMeshNodeLocalGeometry(
  _doc: SceneDocument,
  mesh: MeshRecord,
): THREE.BufferGeometry | null {
  const baseSig = JSON.stringify(mesh.geometry);
  const ops = (mesh.operations ?? []).filter(
    (op): op is Extract<MeshOperation, { type: "hole" }> => op.type === "hole",
  );
  const opSigs = ops.map((op) => JSON.stringify(op));

  const cached = geometryCache.get(mesh.id);
  if (
    cached &&
    cached.baseSig === baseSig &&
    cached.opSigs.length === opSigs.length &&
    cached.opSigs.every((s, i) => s === opSigs[i])
  ) {
    return cached.final.clone();
  }

  const base = buildLocalGeometry(mesh.geometry);
  if (!base) return null;
  if (ops.length === 0) return base;

  let prefixIndex = 0;
  let current: THREE.BufferGeometry | null = null;
  if (
    cached &&
    cached.baseSig === baseSig &&
    cached.steps.length > 0 &&
    cached.opSigs.length > 0
  ) {
    const max = Math.min(cached.opSigs.length, opSigs.length);
    while (prefixIndex < max && cached.opSigs[prefixIndex] === opSigs[prefixIndex]) {
      prefixIndex++;
    }
    if (prefixIndex > 0) {
      current = cached.steps[prefixIndex - 1]!.clone();
    }
  }

  if (!current) current = ensureIndexed(base);
  if (!current) return null;
  const nextSteps: THREE.BufferGeometry[] = cached
    ? cached.steps.slice(0, prefixIndex).map((g) => g.clone())
    : [];

  for (let i = prefixIndex; i < ops.length; i++) {
    const op = normalizeHoleOperation(ops[i]!);
    const cutter = createHoleCutterGeometry(op);
    cutter.applyMatrix4(holeOperationMatrix(op));

    const a = new THREE.Mesh(ensureIndexed(current)!);
    const b = new THREE.Mesh(ensureIndexed(cutter)!);

    let next: THREE.BufferGeometry | null = null;
    try {
      next = ensureIndexed((CSG.subtract(a, b).geometry as THREE.BufferGeometry).clone());
    } catch {
      next = null;
    }
    cutter.dispose();
    if (i >= prefixIndex || !cached) current.dispose();
    if (!next) return null;
    next.computeVertexNormals();
    current = next;
    nextSteps.push(next.clone());
  }

  const finalOut = current.clone();
  geometryCache.set(mesh.id, {
    baseSig,
    opSigs,
    steps: nextSteps.map((g) => g.clone()),
    final: finalOut.clone(),
  });

  return finalOut;
}

function ensureIndexed(g: THREE.BufferGeometry): THREE.BufferGeometry | null {
  const pos = g.getAttribute("position");
  if (!pos || pos.count < 3) return null;
  if (g.index) return g;
  const size = pos.count - (pos.count % 3);
  const arr = new Uint32Array(size);
  for (let i = 0; i < size; i++) arr[i] = i;
  g.setIndex(new THREE.BufferAttribute(arr, 1));
  g.computeVertexNormals();
  return g;
}

interface CacheEntry {
  baseSig: string;
  opSigs: string[];
  steps: THREE.BufferGeometry[];
  final: THREE.BufferGeometry;
}

const geometryCache = new Map<string, CacheEntry>();
