"use client";

import { memo, useMemo } from "react";
import * as THREE from "three";
import type { GroupRecord, SceneNode } from "@/core/schema";
import { useSceneStore } from "@/store/sceneStore";
import { SceneMesh } from "./SceneMesh";
import { useUIStore } from "@/store/uiStore";

/**
 * Renders one node in the scene graph — either a transform group or a mesh leaf.
 * Kept separate from SceneContents so React can bail out unchanged subtrees.
 */
function SceneBranchImpl({ id }: { id: string }) {
  const node = useSceneStore((s) => s.document.nodesById[id]) as SceneNode | undefined;
  const select = useSceneStore((s) => s.select);
  const tool = useUIStore((s) => s.tool);

  const rot = useMemo(() => {
    if (!node) return [0, 0, 0] as [number, number, number];
    return node.transform.rotation as [number, number, number];
  }, [node]);

  if (!node || !node.visible) return null;

  if (node.type === "group") {
    const g = node as GroupRecord;
    return (
      <group
        userData={{ sceneNodeId: g.id, sceneNodeKind: "group" }}
        position={g.transform.position}
        rotation={rot}
        scale={g.transform.scale}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          if (tool === "hole" || tool === "face") return;
          e.stopPropagation();
          select(g.id, { additive: e.shiftKey });
        }}
      >
        {g.childIds.map((cid) => (
          <SceneBranch key={cid} id={cid} />
        ))}
      </group>
    );
  }

  return <SceneMesh nodeId={node.id} />;
}

export const SceneBranch = memo(SceneBranchImpl);
