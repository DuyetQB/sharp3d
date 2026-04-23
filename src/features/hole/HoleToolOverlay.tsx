"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { createHoleCutterGeometry } from "@/core/operations/hole";
import { useUIStore } from "@/store/uiStore";
import { useSceneStore } from "@/store/sceneStore";
import { raycastSceneSurface, type SurfaceHit } from "@/utils/raycast/surface-raycast";
import { addHoleOperation } from "./apply-hole-operation";

export function HoleToolOverlay() {
  const tool = useUIStore((s) => s.tool);
  const holePlacementState = useUIStore((s) => s.holePlacementState);
  const setHolePlacementState = useUIStore((s) => s.setHolePlacementState);
  const holeShape = useUIStore((s) => s.holeShape);
  const radius = useUIStore((s) => s.holeRadius);
  const width = useUIStore((s) => s.holeWidth);
  const height = useUIStore((s) => s.holeHeight);
  const depth = useUIStore((s) => s.holeDepth);
  const setRadius = useUIStore((s) => s.setHoleRadius);
  const setWidth = useUIStore((s) => s.setHoleWidth);
  const setHeight = useUIStore((s) => s.setHoleHeight);
  const setDepth = useUIStore((s) => s.setHoleDepth);
  const applyTick = useUIStore((s) => s.holeApplyTick);
  const snapTranslate = useUIStore((s) => s.snapTranslate);
  const grid = useUIStore((s) => s.gridSnapStep);
  const selectedId = useSceneStore((s) => s.selectedIds[0] ?? null);
  const { camera, scene, gl, size } = useThree();
  const [hit, setHit] = useState<SurfaceHit | null>(null);
  const [lockedHit, setLockedHit] = useState<SurfaceHit | null>(null);
  const [previewRadius, setPreviewRadius] = useState(radius);
  const [previewWidth, setPreviewWidth] = useState(width);
  const [previewHeight, setPreviewHeight] = useState(height);
  const [previewDepth, setPreviewDepth] = useState(depth);
  const hitRef = useRef<SurfaceHit | null>(null);
  const dragRef = useRef<{ x: number; y: number; r: number; d: number } | null>(null);
  const rafRef = useRef<number | null>(null);
  const pendingMoveRef = useRef<PointerEvent | null>(null);
  const pointerNdcRef = useRef(new THREE.Vector2());
  const dragging = !!dragRef.current;

  const previewCutterGeometry = useMemo(
    () =>
      createHoleCutterGeometry({
        type: "hole",
        shape: holeShape,
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        params: {
          radius: 1,
          width: 1,
          height: 1,
          depth: 1,
        },
      }),
    [holeShape],
  );
  const previewRingGeometry = useMemo(
    () => new THREE.RingGeometry(0.92, 1.08, 28),
    [],
  );
  const previewDiscGeometry = useMemo(
    () => new THREE.CircleGeometry(1, 28),
    [],
  );

  useEffect(() => {
    return () => {
      previewCutterGeometry.dispose();
      previewRingGeometry.dispose();
      previewDiscGeometry.dispose();
    };
  }, [previewCutterGeometry, previewDiscGeometry, previewRingGeometry]);

  useEffect(() => {
    if (!dragRef.current) {
      setPreviewRadius(radius);
      setPreviewWidth(width);
      setPreviewHeight(height);
      setPreviewDepth(depth);
    }
  }, [radius, width, height, depth]);

  useEffect(() => {
    if (tool !== "hole") {
      setLockedHit(null);
      setHolePlacementState("placing");
    }
  }, [tool, setHolePlacementState]);

  useEffect(() => {
    if (holePlacementState === "placing") {
      setLockedHit(null);
    }
  }, [holePlacementState]);

  useEffect(() => {
    hitRef.current = hit;
  }, [hit]);

  useEffect(() => {
    if (tool !== "hole") return;
    const processMove = () => {
      rafRef.current = null;
      const e = pendingMoveRef.current;
      if (!e) return;
      pendingMoveRef.current = null;

      if (dragRef.current) {
        const dx = e.clientX - dragRef.current.x;
        const dy = e.clientY - dragRef.current.y;
        const nextR = Math.max(0.02, dragRef.current.r + dx * 0.0035);
        setPreviewRadius(nextR);
        setPreviewWidth(nextR * 2);
        setPreviewHeight(nextR * 2);
        setPreviewDepth(Math.max(0.02, dragRef.current.d - dy * 0.01));
        return;
      }

      if (holePlacementState === "locked") return;

      if (!selectedId) {
        if (hitRef.current) setHit(null);
        return;
      }

      const ndc = pointerNdcRef.current;
      ndc.set((e.clientX / size.width) * 2 - 1, -(e.clientY / size.height) * 2 + 1);
      const h = raycastSceneSurface(ndc, camera, scene, { nodeId: selectedId });
      if (!h) {
        if (hitRef.current) setHit(null);
        return;
      }

      if (snapTranslate) {
        h.point.set(
          Math.round(h.point.x / grid) * grid,
          Math.round(h.point.y / grid) * grid,
          Math.round(h.point.z / grid) * grid,
        );
      } else if (h.point.distanceTo(h.faceCenter) < 0.12) {
        h.point.copy(h.faceCenter);
      }

      const prev = hitRef.current;
      if (
        prev &&
        prev.nodeId === h.nodeId &&
        prev.faceIndex === h.faceIndex &&
        prev.point.distanceToSquared(h.point) < 1e-8
      ) {
        return;
      }
      setHit(h);
    };

    const onMove = (e: PointerEvent) => {
      pendingMoveRef.current = e;
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(processMove);
    };
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || tool !== "hole") return;
      if (holePlacementState === "placing") {
        const currentHit = hitRef.current;
        if (!currentHit) return;
        setLockedHit(currentHit);
        setHolePlacementState("locked");
        gl.domElement.style.cursor = "ew-resize";
        return;
      }
      if (!lockedHit) return;
      dragRef.current = {
        x: e.clientX,
        y: e.clientY,
        r: previewRadius,
        d: previewDepth,
      };
      gl.domElement.style.cursor = "ew-resize";
    };
    const onUp = () => {
      if (dragRef.current) {
        // Commit parameter changes once at drag end.
        setRadius(previewRadius);
        setWidth(previewWidth);
        setHeight(previewHeight);
        setDepth(previewDepth);
      }
      dragRef.current = null;
      if (tool === "hole") gl.domElement.style.cursor = "crosshair";
    };
    gl.domElement.addEventListener("pointermove", onMove);
    gl.domElement.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    gl.domElement.style.cursor = "crosshair";
    return () => {
      gl.domElement.removeEventListener("pointermove", onMove);
      gl.domElement.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      gl.domElement.style.cursor = "";
    };
  }, [
    tool,
    camera,
    scene,
    gl,
    size.width,
    size.height,
    snapTranslate,
    grid,
    holePlacementState,
    lockedHit,
    setDepth,
    setRadius,
    setWidth,
    setHeight,
    setHolePlacementState,
    selectedId,
  ]);

  useEffect(() => {
    if (tool !== "hole" || holePlacementState !== "locked" || !lockedHit) return;
    const holeW = holeShape === "circle" ? previewRadius * 2 : previewWidth;
    const holeH = holeShape === "circle" ? previewRadius * 2 : previewHeight;
    addHoleOperation({
      targetId: lockedHit.nodeId,
      positionWorld: lockedHit.point,
      normalWorld: lockedHit.normal,
      shape: holeShape,
      radius: previewRadius,
      width: holeW,
      height: holeH,
      depth: previewDepth,
    });
    setHolePlacementState("placing");
  }, [
    applyTick,
    tool,
    holePlacementState,
    lockedHit,
    holeShape,
    previewRadius,
    previewWidth,
    previewHeight,
    previewDepth,
    setHolePlacementState,
  ]);

  const preview = useMemo(() => {
    const activeHit = holePlacementState === "locked" ? lockedHit : hit;
    if (!activeHit) return null;
    return buildCutterPose(activeHit, previewDepth);
  }, [holePlacementState, lockedHit, hit, previewDepth]);

  const activeHit = holePlacementState === "locked" ? lockedHit : hit;
  if (tool !== "hole" || !preview || !activeHit) return null;

  return (
    <group>
      <mesh
        position={preview.position}
        quaternion={preview.quaternion}
        scale={[
          holeShape === "circle" ? previewRadius : previewWidth,
          holeShape === "circle" ? previewRadius : previewHeight,
          previewDepth,
        ]}
      >
        <primitive object={previewCutterGeometry} attach="geometry" />
        <meshStandardMaterial color="#ef4444" transparent opacity={0.35} />
      </mesh>
      <mesh
        position={activeHit.point}
        quaternion={preview.quaternion}
        scale={[
          holeShape === "circle" ? previewRadius : previewWidth,
          holeShape === "circle" ? previewRadius : previewHeight,
          1,
        ]}
      >
        <primitive object={previewRingGeometry} attach="geometry" />
        <meshBasicMaterial
          color={
            holePlacementState === "locked"
              ? "#22c55e"
              : dragging
                ? "#f97316"
                : "#22d3ee"
          }
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh
        position={activeHit.point.clone().addScaledVector(activeHit.normal, 0.003)}
        quaternion={preview.quaternion}
        scale={[
          holeShape === "circle" ? previewRadius : previewWidth,
          holeShape === "circle" ? previewRadius : previewHeight,
          1,
        ]}
      >
        <primitive object={previewDiscGeometry} attach="geometry" />
        <meshBasicMaterial
          color={holePlacementState === "locked" ? "#22c55e" : "#22d3ee"}
          transparent
          opacity={0.2}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

function buildCutterPose(hit: SurfaceHit, depth: number) {
  const q = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 0, 1),
    hit.normal,
  );
  // Push slightly inside the surface so subtract always intersects.
  const p = hit.point.clone().addScaledVector(hit.normal, -(depth * 0.5) + 0.002);
  return { position: p, quaternion: q };
}
