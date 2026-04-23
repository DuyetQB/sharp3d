"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { applyCutterToMesh } from "@/features/boolean-with-cutter";
import { useUIStore } from "@/store/uiStore";
import { raycastSceneSurface } from "@/utils/raycast/surface-raycast";

export function FaceEditOverlay() {
  const tool = useUIStore((s) => s.tool);
  const selectedFace = useUIStore((s) => s.selectedFace);
  const setSelectedFace = useUIStore((s) => s.setSelectedFace);
  const distance = useUIStore((s) => s.faceEditDistance);
  const setDistance = useUIStore((s) => s.setFaceEditDistance);
  const mode = useUIStore((s) => s.faceEditMode);
  const applyTick = useUIStore((s) => s.faceApplyTick);
  const { scene, camera, gl, size } = useThree();
  const dragRef = useRef<{ y: number; d: number } | null>(null);

  useEffect(() => {
    if (tool !== "face") return;
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const ndc = new THREE.Vector2(
        (e.clientX / size.width) * 2 - 1,
        -(e.clientY / size.height) * 2 + 1,
      );
      const h = raycastSceneSurface(ndc, camera, scene);
      if (h) {
        setSelectedFace({
          nodeId: h.nodeId,
          faceIndex: h.faceIndex,
          point: [h.point.x, h.point.y, h.point.z],
          normal: [h.normal.x, h.normal.y, h.normal.z],
          center: [h.faceCenter.x, h.faceCenter.y, h.faceCenter.z],
        });
        dragRef.current = { y: e.clientY, d: distance };
      }
    };
    const onMove = (e: PointerEvent) => {
      if (!dragRef.current) return;
      const dy = dragRef.current.y - e.clientY;
      setDistance(Math.max(0.02, dragRef.current.d + dy * 0.01));
    };
    const onUp = () => {
      dragRef.current = null;
    };
    gl.domElement.addEventListener("pointerdown", onDown);
    gl.domElement.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      gl.domElement.removeEventListener("pointerdown", onDown);
      gl.domElement.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [tool, size.width, size.height, camera, scene, setSelectedFace, gl, distance, setDistance]);

  useEffect(() => {
    if (tool !== "face" || !selectedFace) return;
    const center = new THREE.Vector3(...selectedFace.center);
    const normal = new THREE.Vector3(...selectedFace.normal).normalize();
    const modeSign = mode === "extrude" ? 1 : -1;
    const depth = Math.max(0.02, distance);
    const size = depth * 1.75;
    const cutter = new THREE.BoxGeometry(size, depth, size);
    const q = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      normal,
    );
    const p = center.clone().addScaledVector(normal, (depth * 0.5) * modeSign);
    const m = new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1));
    applyCutterToMesh({
      targetId: selectedFace.nodeId,
      cutterGeometry: cutter,
      cutterMatrixWorld: m,
      op: mode === "extrude" ? "union" : "subtract",
      operation: {
        type: "face-extrude",
        faceIndex: selectedFace.faceIndex,
        distance,
        mode,
      },
    });
    cutter.dispose();
  }, [applyTick, selectedFace, tool, mode, distance]);

  const preview = useMemo(() => {
    if (!selectedFace) return null;
    const c = new THREE.Vector3(...selectedFace.center);
    const n = new THREE.Vector3(...selectedFace.normal).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      n,
    );
    const sign = mode === "extrude" ? 1 : -1;
    const p = c.clone().addScaledVector(n, (distance * 0.5) * sign);
    return { p, q, c };
  }, [selectedFace, mode, distance]);

  if (tool !== "face" || !preview) return null;

  return (
    <group>
      <mesh position={preview.c} quaternion={preview.q}>
        <circleGeometry args={[0.18, 24]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.75} />
      </mesh>
      <mesh position={preview.p} quaternion={preview.q}>
        <boxGeometry args={[distance * 1.75, distance, distance * 1.75]} />
        <meshStandardMaterial
          color={mode === "extrude" ? "#22c55e" : "#f59e0b"}
          transparent
          opacity={0.35}
        />
      </mesh>
    </group>
  );
}
