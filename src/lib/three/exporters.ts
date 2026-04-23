import * as THREE from "three";

/**
 * Lightweight ASCII STL exporter — good enough for slicing/printing.
 * Avoids the three-stdlib binary exporter dependency at runtime.
 */
export function exportSTL(root: THREE.Object3D): string {
  const lines: string[] = ["solid sharp3d"];
  const v = new THREE.Vector3();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const n = new THREE.Vector3();

  root.updateMatrixWorld(true);

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!(mesh as any).isMesh) return;
    if (!mesh.visible) return;
    const geom = mesh.geometry as THREE.BufferGeometry;
    if (!geom) return;

    const pos = geom.getAttribute("position") as THREE.BufferAttribute;
    const idx = geom.getIndex();
    const triCount = idx ? idx.count / 3 : pos.count / 3;
    const mat = mesh.matrixWorld;

    for (let i = 0; i < triCount; i++) {
      const iA = idx ? idx.getX(i * 3) : i * 3;
      const iB = idx ? idx.getX(i * 3 + 1) : i * 3 + 1;
      const iC = idx ? idx.getX(i * 3 + 2) : i * 3 + 2;
      a.fromBufferAttribute(pos, iA).applyMatrix4(mat);
      b.fromBufferAttribute(pos, iB).applyMatrix4(mat);
      c.fromBufferAttribute(pos, iC).applyMatrix4(mat);
      ab.subVectors(b, a);
      ac.subVectors(c, a);
      n.crossVectors(ab, ac).normalize();
      lines.push(
        `facet normal ${fmt(n.x)} ${fmt(n.y)} ${fmt(n.z)}`,
        "  outer loop",
        `    vertex ${fmt(a.x)} ${fmt(a.y)} ${fmt(a.z)}`,
        `    vertex ${fmt(b.x)} ${fmt(b.y)} ${fmt(b.z)}`,
        `    vertex ${fmt(c.x)} ${fmt(c.y)} ${fmt(c.z)}`,
        "  endloop",
        "endfacet",
      );
    }
    // Keep v referenced so linters don't trim it (used in custom extensions).
    void v;
  });

  lines.push("endsolid sharp3d");
  return lines.join("\n");
}

export function exportOBJ(root: THREE.Object3D): string {
  const lines: string[] = ["# sharp3d export"];
  const a = new THREE.Vector3();
  const n = new THREE.Vector3();
  let vertexOffset = 1;

  root.updateMatrixWorld(true);

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!(mesh as any).isMesh) return;
    if (!mesh.visible) return;
    const geom = mesh.geometry as THREE.BufferGeometry;
    if (!geom) return;

    const pos = geom.getAttribute("position") as THREE.BufferAttribute;
    const nrm = geom.getAttribute("normal") as THREE.BufferAttribute | undefined;
    const idx = geom.getIndex();
    const mat = mesh.matrixWorld;
    const nMat = new THREE.Matrix3().getNormalMatrix(mat);

    lines.push(`o ${mesh.name || mesh.uuid}`);
    for (let i = 0; i < pos.count; i++) {
      a.fromBufferAttribute(pos, i).applyMatrix4(mat);
      lines.push(`v ${fmt(a.x)} ${fmt(a.y)} ${fmt(a.z)}`);
    }
    if (nrm) {
      for (let i = 0; i < nrm.count; i++) {
        n.fromBufferAttribute(nrm, i).applyMatrix3(nMat).normalize();
        lines.push(`vn ${fmt(n.x)} ${fmt(n.y)} ${fmt(n.z)}`);
      }
    }
    const triCount = idx ? idx.count / 3 : pos.count / 3;
    for (let i = 0; i < triCount; i++) {
      const iA = (idx ? idx.getX(i * 3) : i * 3) + vertexOffset;
      const iB = (idx ? idx.getX(i * 3 + 1) : i * 3 + 1) + vertexOffset;
      const iC = (idx ? idx.getX(i * 3 + 2) : i * 3 + 2) + vertexOffset;
      if (nrm) {
        lines.push(`f ${iA}//${iA} ${iB}//${iB} ${iC}//${iC}`);
      } else {
        lines.push(`f ${iA} ${iB} ${iC}`);
      }
    }
    vertexOffset += pos.count;
  });

  return lines.join("\n");
}

function fmt(n: number): string {
  return Math.abs(n) < 1e-7 ? "0" : n.toFixed(6);
}
