"use client";

import { Edges } from "@react-three/drei";
import { memo, useEffect, useMemo } from "react";
import * as THREE from "three";
import type { MeshRecord } from "@/core/schema";
import { isEffectivelyVisible } from "@/core/document/queries";
import { useSceneStore } from "@/store/sceneStore";
import { useUIStore } from "@/store/uiStore";
import { isBooleanGeometry } from "@/rendering/build-mesh-geometry";
import { evaluateBooleanGeometry } from "@/rendering/evaluate-boolean";
import { buildMeshNodeLocalGeometry } from "@/rendering/build-node-geometry";

interface Props {
  nodeId: string;
}

/**
 * Renders a mesh leaf from the core document. Boolean meshes are evaluated
 * on the CPU via three-bvh-csg; geometry is disposed when it is replaced.
 */
function SceneMeshImpl({ nodeId }: Props) {
  const document = useSceneStore((s) => s.document);
  const selectedIds = useSceneStore((s) => s.selectedIds);
  const select = useSceneStore((s) => s.select);
  const sketchActive = useUIStore((s) => s.sketchActive);
  const tool = useUIStore((s) => s.tool);

  const node = document.nodesById[nodeId] as MeshRecord | undefined;
  const selected = selectedIds.includes(nodeId);
  const visible = node ? isEffectivelyVisible(document, nodeId) : false;

  const geometry = useMemo(() => {
    if (!node || node.type !== "mesh") return null;
    if (isBooleanGeometry(node.geometry)) {
      try {
        return evaluateBooleanGeometry(document, node);
      } catch {
        return new THREE.BoxGeometry(0.2, 0.2, 0.2);
      }
    }
    return buildMeshNodeLocalGeometry(document, node);
  }, [document, node]);

  useEffect(() => {
    return () => {
      geometry?.dispose();
    };
  }, [geometry]);

  if (!node || node.type !== "mesh" || !visible) return null;

  const rot = node.transform.rotation as [number, number, number];

  return (
    <mesh
      key={geometry?.uuid ?? nodeId}
      name={node.name}
      userData={{ sceneNodeId: node.id, sceneNodeKind: "mesh" }}
      position={node.transform.position}
      rotation={rot}
      scale={node.transform.scale}
      castShadow
      receiveShadow
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        if (sketchActive) return;
        if (tool === "hole" || tool === "face") return;
        e.stopPropagation();
        select(node.id, { additive: e.shiftKey });
      }}
    >
      {geometry ? <primitive object={geometry} attach="geometry" /> : null}
      <meshStandardMaterial
        color={node.material.color}
        metalness={node.material.metalness}
        roughness={node.material.roughness}
      />
      {selected ? (
        <Edges scale={1.001} color="#60a5fa" threshold={15} linewidth={1} />
      ) : null}
    </mesh>
  );
}

export const SceneMesh = memo(SceneMeshImpl);
