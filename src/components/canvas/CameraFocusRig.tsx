"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useSceneStore } from "@/store/sceneStore";
import { useUIStore } from "@/store/uiStore";

/**
 * Smoothly eases the orbit camera toward the selected object's bounding sphere.
 * Triggered by `focusSelectedTick` bumps from the UI (e.g. “Frame selection”).
 */
export function CameraFocusRig({
  controlsRef,
}: {
  controlsRef: React.MutableRefObject<any>;
}) {
  const focusTick = useUIStore((s) => s.focusSelectedTick);
  const selectedId = useSceneStore((s) => s.selectedIds[0] ?? null);
  const { camera, scene } = useThree();
  const target = useRef(new THREE.Vector3());
  const goalPos = useRef(new THREE.Vector3());
  const active = useRef(false);
  const t = useRef(0);

  useEffect(() => {
    if (!selectedId) return;
    let obj: THREE.Object3D | null = null;
    scene.traverse((o) => {
      if (obj) return;
      if (o.userData?.sceneNodeId === selectedId) obj = o;
    });
    if (!obj) return;
    const box = new THREE.Box3().setFromObject(obj);
    if (!box.isEmpty()) {
      box.getCenter(target.current);
      const size = box.getSize(new THREE.Vector3()).length();
      const ctrlT = controlsRef.current?.target as THREE.Vector3 | undefined;
      const fallback = target.current.clone();
      const dir = camera.position
        .clone()
        .sub(ctrlT ?? fallback)
        .normalize();
      if (!Number.isFinite(dir.x) || dir.lengthSq() < 1e-6) {
        dir.set(0.55, 0.45, 0.65).normalize();
      }
      goalPos.current.copy(target.current).add(dir.multiplyScalar(Math.max(2.5, size * 1.8)));
      active.current = true;
      t.current = 0;
    }
  }, [focusTick, selectedId, scene, camera, controlsRef]);

  useFrame((_, dt) => {
    if (!active.current) return;
    t.current += dt * 1.65;
    const k = Math.min(1, t.current);
    const ease = 1 - Math.pow(1 - k, 3);
    camera.position.lerp(goalPos.current, ease * 0.12 + 0.04);
    camera.lookAt(target.current);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(target.current, ease * 0.15 + 0.05);
      controlsRef.current.update();
    }
    if (k >= 1) active.current = false;
  });

  return null;
}
