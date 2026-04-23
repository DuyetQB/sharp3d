import * as THREE from "three";

export interface SurfaceHit {
  object: THREE.Object3D;
  nodeId: string;
  point: THREE.Vector3;
  normal: THREE.Vector3;
  faceIndex: number;
  faceCenter: THREE.Vector3;
}

const sharedRaycaster = new THREE.Raycaster();

/**
 * Finds closest mesh hit that belongs to a scene node.
 */
export function raycastSceneSurface(
  pointerNdc: THREE.Vector2,
  camera: THREE.Camera,
  scene: THREE.Scene,
  opts?: { nodeId?: string },
): SurfaceHit | null {
  sharedRaycaster.setFromCamera(pointerNdc, camera);
  const intersects = sharedRaycaster.intersectObjects(scene.children, true);
  for (const it of intersects) {
    const nodeId = String(it.object.userData?.sceneNodeId ?? "");
    if (opts?.nodeId && nodeId !== opts.nodeId) continue;
    if (!nodeId || !it.face || it.faceIndex == null) continue;
    const n = it.face.normal.clone().transformDirection(it.object.matrixWorld).normalize();
    const c = triangleCenterWorld(it.object, it.face.a, it.face.b, it.face.c);
    return {
      object: it.object,
      nodeId,
      point: it.point.clone(),
      normal: n,
      faceIndex: it.faceIndex,
      faceCenter: c,
    };
  }
  return null;
}

function triangleCenterWorld(obj: THREE.Object3D, a: number, b: number, c: number) {
  const g = (obj as THREE.Mesh).geometry as THREE.BufferGeometry;
  const p = g.getAttribute("position");
  const va = new THREE.Vector3().fromBufferAttribute(p, a).applyMatrix4(obj.matrixWorld);
  const vb = new THREE.Vector3().fromBufferAttribute(p, b).applyMatrix4(obj.matrixWorld);
  const vc = new THREE.Vector3().fromBufferAttribute(p, c).applyMatrix4(obj.matrixWorld);
  return va.add(vb).add(vc).multiplyScalar(1 / 3);
}
