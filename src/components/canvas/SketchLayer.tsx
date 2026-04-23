"use client";

import { ThreeEvent, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useSketchStore, makePrimitive } from "@/store/sketchStore";
import { useUIStore } from "@/store/uiStore";
import type { SketchPlane, Vec2 } from "@/core/schema";
import type { LegacySketchPrimitive } from "@/lib/legacy-types";
import { sketchToShapes, sketchToWorld, worldToSketch } from "@/lib/three/geometry";
import { makeR3FPointerAdapter } from "@/interaction/pointer-adapter";

/** How big the sketch plane is (also clamps where the user can draw). */
const PLANE_SIZE = 40;

/**
 * Interactive 2D sketch layer that lives inside the R3F canvas.
 *
 * The plane is invisible but pickable; we intersect pointer rays against it
 * to produce 2D points in sketch-space, then render live feedback via <Line>s
 * and a filled preview of the committed primitives.
 */
export function SketchLayer() {
  const plane = useUIStore((s) => s.sketchPlane);
  const offset = useUIStore((s) => s.sketchOffset);
  const tool = useUIStore((s) => s.tool);
  const snap = useUIStore((s) => s.sketchSnap);
  const snapSize = useUIStore((s) => s.sketchSnapSize);

  const primitives = useSketchStore((s) => s.primitives);
  const draft = useSketchStore((s) => s.draft);
  const startDraft = useSketchStore((s) => s.startDraft);
  const updateDraft = useSketchStore((s) => s.updateDraft);
  const commitDraft = useSketchStore((s) => s.commitDraft);

  const { gl } = useThree();
  const isDrawingRef = useRef(false);

  useEffect(() => {
    gl.domElement.style.cursor = "crosshair";
    return () => {
      gl.domElement.style.cursor = "";
    };
  }, [gl]);

  const planeRotation = useMemo<[number, number, number]>(() => {
    if (plane === "xz") return [-Math.PI / 2, 0, 0];
    if (plane === "yz") return [0, Math.PI / 2, 0];
    return [0, 0, 0];
  }, [plane]);

  const planePos = useMemo<[number, number, number]>(() => {
    if (plane === "xz") return [0, offset, 0];
    if (plane === "yz") return [offset, 0, 0];
    return [0, 0, offset];
  }, [plane, offset]);

  const pickPoint = useCallback(
    (e: ThreeEvent<PointerEvent>): Vec2 => {
      const p = e.point.clone();
      const [x, y] = worldToSketch(p, plane);
      if (!snap) return [x, y];
      const q = snapSize;
      return [Math.round(x / q) * q, Math.round(y / q) * q];
    },
    [plane, snap, snapSize],
  );

  const onDown = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (e.button !== 0) return;
      const kind = toolToKind(tool);
      if (!kind) return;
      e.stopPropagation();
      const pt = pickPoint(e);
      isDrawingRef.current = true;
      startDraft(makePrimitive(kind, pt, pt));
      (e.target as HTMLElement)?.setPointerCapture?.(e.pointerId);
    },
    [tool, pickPoint, startDraft],
  );

  const onMove = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (!isDrawingRef.current) return;
      const pt = pickPoint(e);
      updateDraft((d) => updatePrimitive(d, pt));
    },
    [pickPoint, updateDraft],
  );

  const onUp = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (!isDrawingRef.current) return;
      isDrawingRef.current = false;
      commitDraft();
      (e.target as HTMLElement)?.releasePointerCapture?.(e.pointerId);
    },
    [commitDraft],
  );

  const pointerAdapter = useMemo(
    () =>
      makeR3FPointerAdapter({
        pointerDown: (ev) => {
          if (ev.button === 0) isDrawingRef.current = true;
        },
        pointerMove: () => undefined,
        pointerUp: () => {
          isDrawingRef.current = false;
        },
        pointerCancel: () => {
          isDrawingRef.current = false;
        },
      }),
    [],
  );

  return (
    <group>
      {/* Visual floor for the sketch plane — subtle tint helps orientation. */}
      <mesh position={planePos} rotation={planeRotation}>
        <planeGeometry args={[PLANE_SIZE, PLANE_SIZE]} />
        <meshBasicMaterial color="#3b82f6" opacity={0.04} transparent />
      </mesh>

      {/* Invisible hit-plane that captures pointer events. Slightly in front
          so it beats other geometry to the ray. */}
      <mesh
        position={planePos}
        rotation={planeRotation}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={pointerAdapter.onPointerCancel}
      >
        <planeGeometry args={[PLANE_SIZE, PLANE_SIZE]} />
        <meshBasicMaterial visible={false} side={THREE.DoubleSide} />
      </mesh>

      {/* Committed primitives */}
      {primitives.map((p) => (
        <SketchPrimitiveView
          key={p.id}
          primitive={p}
          plane={plane}
          offset={offset}
          color="#93c5fd"
        />
      ))}

      {/* In-flight preview */}
      {draft && (
        <SketchPrimitiveView
          primitive={draft}
          plane={plane}
          offset={offset}
          color="#60a5fa"
          dashed
        />
      )}
    </group>
  );
}

function toolToKind(
  tool: string,
): "line" | "rect" | "circle" | null {
  if (tool === "sketch-line") return "line";
  if (tool === "sketch-rect") return "rect";
  if (tool === "sketch-circle") return "circle";
  return null;
}

function updatePrimitive(d: LegacySketchPrimitive, pt: Vec2): LegacySketchPrimitive {
  if (d.kind === "line") return { ...d, b: pt };
  if (d.kind === "rect") {
    const a: Vec2 = [d.min[0], d.min[1]];
    return { ...d, ...normalizedRect(a, pt) };
  }
  const dx = pt[0] - d.center[0];
  const dy = pt[1] - d.center[1];
  return { ...d, radius: Math.hypot(dx, dy) };
}

function normalizedRect(a: Vec2, b: Vec2) {
  return {
    min: [Math.min(a[0], b[0]), Math.min(a[1], b[1])] as Vec2,
    max: [Math.max(a[0], b[0]), Math.max(a[1], b[1])] as Vec2,
  };
}

interface PrimViewProps {
  primitive: LegacySketchPrimitive;
  plane: SketchPlane;
  offset: number;
  color: string;
  dashed?: boolean;
}

function SketchPrimitiveView({ primitive, plane, offset, color }: PrimViewProps) {
  const points = useMemo(() => {
    const ps: THREE.Vector3[] = [];
    if (primitive.kind === "line") {
      ps.push(sketchToWorld(primitive.a[0], primitive.a[1], plane, offset));
      ps.push(sketchToWorld(primitive.b[0], primitive.b[1], plane, offset));
    } else if (primitive.kind === "rect") {
      const [x0, y0] = primitive.min;
      const [x1, y1] = primitive.max;
      ps.push(sketchToWorld(x0, y0, plane, offset));
      ps.push(sketchToWorld(x1, y0, plane, offset));
      ps.push(sketchToWorld(x1, y1, plane, offset));
      ps.push(sketchToWorld(x0, y1, plane, offset));
      ps.push(sketchToWorld(x0, y0, plane, offset));
    } else {
      const segs = 48;
      for (let i = 0; i <= segs; i++) {
        const t = (i / segs) * Math.PI * 2;
        ps.push(
          sketchToWorld(
            primitive.center[0] + Math.cos(t) * primitive.radius,
            primitive.center[1] + Math.sin(t) * primitive.radius,
            plane,
            offset,
          ),
        );
      }
    }
    return ps;
  }, [primitive, plane, offset]);

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setFromPoints(points);
    return g;
  }, [points]);

  return (
    <line>
      <primitive object={geometry} attach="geometry" />
      <lineBasicMaterial color={color} linewidth={2} transparent opacity={0.95} />
    </line>
  );
}

/** Exported so the toolbar can preview the extrusion shapes count. */
export function useSketchHasShapes(): boolean {
  const primitives = useSketchStore((s) => s.primitives);
  return useMemo(() => sketchToShapes(primitives).length > 0, [primitives]);
}
