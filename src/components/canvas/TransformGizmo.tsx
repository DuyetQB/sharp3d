"use client";

import { TransformControls } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useSceneStore } from "@/store/sceneStore";
import { useUIStore } from "@/store/uiStore";

interface Props {
  controlsRef: React.MutableRefObject<any>;
}

/**
 * Transform gizmo with optional translation snap (world grid).
 * Binds to the first selected scene node (mesh or group) by `userData.sceneNodeId`.
 */
export function TransformGizmo({ controlsRef }: Props) {
  const tool = useUIStore((s) => s.tool);
  const snapTranslate = useUIStore((s) => s.snapTranslate);
  const gridStep = useUIStore((s) => s.gridSnapStep);
  const selectedId = useSceneStore((s) => s.selectedIds[0] ?? null);
  const setTransform = useSceneStore((s) => s.setTransform);
  const commit = useSceneStore((s) => s.commit);
  const document = useSceneStore((s) => s.document);

  const { scene } = useThree();
  const targetRef = useRef<THREE.Object3D | null>(null);

  const locked = selectedId ? document.nodesById[selectedId]?.locked : false;

  useEffect(() => {
    if (!selectedId) {
      targetRef.current = null;
      return;
    }
    let found: THREE.Object3D | null = null;
    scene.traverse((obj) => {
      if (found) return;
      if (obj.userData?.sceneNodeId === selectedId) found = obj;
    });
    targetRef.current = found;
  }, [selectedId, scene]);

  const mode =
    tool === "translate"
      ? "translate"
      : tool === "rotate"
        ? "rotate"
        : tool === "scale"
          ? "scale"
          : null;

  if (!mode || !targetRef.current || locked) return null;

  const node = selectedId ? document.nodesById[selectedId] : null;

  return (
    <TransformControls
      object={targetRef.current}
      mode={mode}
      size={0.88}
      translationSnap={snapTranslate && mode === "translate" ? gridStep : undefined}
      rotationSnap={
        mode === "rotate" && snapTranslate ? Math.PI / 12 : undefined
      }
      scaleSnap={mode === "scale" && snapTranslate ? 0.05 : undefined}
      onMouseDown={() => {
        if (controlsRef.current) controlsRef.current.enabled = false;
        commit();
      }}
      onMouseUp={() => {
        if (controlsRef.current) controlsRef.current.enabled = true;
        const t = targetRef.current;
        if (!t || !selectedId || !node) return;
        setTransform(selectedId, {
          position: [t.position.x, t.position.y, t.position.z],
          rotation: [t.rotation.x, t.rotation.y, t.rotation.z],
          scale: [t.scale.x, t.scale.y, t.scale.z],
        });
      }}
    />
  );
}
