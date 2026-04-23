"use client";

import {
  Eye,
  EyeOff,
  Trash2,
  Copy,
  Box,
  Circle,
  Cylinder,
  Boxes,
  Folder,
  Lock,
  Unlock,
  Orbit,
  Cog,
} from "lucide-react";
import clsx from "clsx";
import { useState } from "react";
import type { MeshRecord, SceneNode } from "@/core/schema";
import { useSceneStore } from "@/store/sceneStore";

export function ObjectTree() {
  const rootIds = useSceneStore((s) => s.document.rootIds);
  const document = useSceneStore((s) => s.document);
  const meshCount = useSceneStore((s) => s.meshIdsInOrder().length);

  return (
    <div className="max-h-[45vh] flex flex-col">
      <div className="px-3 py-2 flex items-center justify-between">
        <h2 className="text-[11px] uppercase tracking-widest text-neutral-500">
          Scene
        </h2>
        <span className="text-[11px] text-neutral-500">{meshCount} meshes</span>
      </div>
      <div className="flex-1 overflow-y-auto px-1 pb-2">
        {rootIds.length === 0 && (
          <div className="px-3 py-6 text-xs text-neutral-500">Empty scene.</div>
        )}
        {rootIds.map((id) => (
          <TreeNode key={id} id={id} depth={0} />
        ))}
      </div>
    </div>
  );
}

function TreeNode({ id, depth }: { id: string; depth: number }) {
  const document = useSceneStore((s) => s.document);
  const selectedIds = useSceneStore((s) => s.selectedIds);
  const select = useSceneStore((s) => s.select);
  const toggleVisible = useSceneStore((s) => s.toggleNodeVisible);
  const toggleLock = useSceneStore((s) => s.toggleNodeLock);
  const remove = useSceneStore((s) => s.remove);
  const duplicate = useSceneStore((s) => s.duplicate);
  const rename = useSceneStore((s) => s.rename);

  const [editing, setEditing] = useState(false);
  const node = document.nodesById[id] as SceneNode | undefined;
  if (!node) return null;

  const selected = selectedIds.includes(id);
  const Icon = iconFor(node);

  return (
    <div>
      <div
        className={clsx(
          "group flex items-center gap-1 rounded-md px-2 py-1.5 cursor-pointer text-sm",
          selected
            ? "bg-accent/15 text-neutral-100"
            : "text-neutral-300 hover:bg-white/5",
        )}
        style={{ paddingLeft: 8 + depth * 12 }}
        onClick={(e) => select(id, { additive: e.shiftKey })}
      >
        <Icon size={14} className={clsx(selected ? "text-accent" : "text-neutral-500")} />
        {editing ? (
          <input
            autoFocus
            defaultValue={node.name}
            onBlur={(e) => {
              rename(id, e.target.value);
              setEditing(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
              if (e.key === "Escape") setEditing(false);
            }}
            className="flex-1 min-w-0 bg-surface-200 px-1.5 py-0.5 rounded text-xs focus:outline-none"
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span
            className="flex-1 truncate"
            onDoubleClick={(e) => {
              e.stopPropagation();
              setEditing(true);
            }}
          >
            {node.name}
          </span>
        )}
        {node.type === "mesh" && (
          <button
            type="button"
            className="p-1 text-neutral-500 hover:text-neutral-200 opacity-0 group-hover:opacity-100"
            onClick={(e) => {
              e.stopPropagation();
              duplicate(id);
            }}
            aria-label="Duplicate"
          >
            <Copy size={13} />
          </button>
        )}
        <button
          type="button"
          className="p-1 text-neutral-500 hover:text-neutral-200"
          onClick={(e) => {
            e.stopPropagation();
            toggleLock(id);
          }}
          aria-label={node.locked ? "Unlock" : "Lock"}
        >
          {node.locked ? <Lock size={13} /> : <Unlock size={13} />}
        </button>
        <button
          type="button"
          className="p-1 text-neutral-500 hover:text-neutral-200"
          onClick={(e) => {
            e.stopPropagation();
            toggleVisible(id);
          }}
          aria-label={node.visible ? "Hide" : "Show"}
        >
          {node.visible ? <Eye size={13} /> : <EyeOff size={13} />}
        </button>
        <button
          type="button"
          className="p-1 text-neutral-500 hover:text-red-400 opacity-0 group-hover:opacity-100"
          onClick={(e) => {
            e.stopPropagation();
            remove(id);
          }}
          aria-label="Delete"
        >
          <Trash2 size={13} />
        </button>
      </div>
      {node.type === "group" &&
        node.childIds.map((cid) => (
          <TreeNode key={cid} id={cid} depth={depth + 1} />
        ))}
    </div>
  );
}

function iconFor(node: SceneNode) {
  if (node.type === "group") return Folder;
  const m = node as MeshRecord;
  if (m.geometry.kind === "boolean") return Boxes;
  if (m.geometry.kind === "extrude") return Boxes;
  if (m.geometry.kind === "helix") return Orbit;
  if (m.geometry.kind === "gear") return Cog;
  if (m.geometry.kind === "buffer") return Box;
  if (m.geometry.shape === "sphere") return Circle;
  if (m.geometry.shape === "cylinder") return Cylinder;
  return Box;
}
