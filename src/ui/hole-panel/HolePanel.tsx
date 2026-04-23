"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { MeshOperation } from "@/core/schema";
import { useSceneStore } from "@/store/sceneStore";
import { useUIStore } from "@/store/uiStore";

type HoleOp = Extract<MeshOperation, { type: "hole" }>;

export function HolePanel() {
  const document = useSceneStore((s) => s.document);
  const selectedId = useSceneStore((s) => s.selectedIds[0] ?? null);
  const updateHoleOperation = useSceneStore((s) => s.updateHoleOperation);

  const holeShape = useUIStore((s) => s.holeShape);
  const setHoleShape = useUIStore((s) => s.setHoleShape);
  const holeRadius = useUIStore((s) => s.holeRadius);
  const setHoleRadius = useUIStore((s) => s.setHoleRadius);
  const holeWidth = useUIStore((s) => s.holeWidth);
  const setHoleWidth = useUIStore((s) => s.setHoleWidth);
  const holeHeight = useUIStore((s) => s.holeHeight);
  const setHoleHeight = useUIStore((s) => s.setHoleHeight);
  const holeDepth = useUIStore((s) => s.holeDepth);
  const setHoleDepth = useUIStore((s) => s.setHoleDepth);
  const requestApply = useUIStore((s) => s.requestHoleApply);
  const holePlacementState = useUIStore((s) => s.holePlacementState);
  const setHolePlacementState = useUIStore((s) => s.setHolePlacementState);
  const selectedHoleIndex = useUIStore((s) => s.selectedHoleIndex);
  const setSelectedHoleIndex = useUIStore((s) => s.setSelectedHoleIndex);

  const node = selectedId ? document.nodesById[selectedId] : null;
  const holeOps = useMemo(
    () =>
      node && node.type === "mesh"
        ? (node.operations ?? []).filter((o): o is HoleOp => o.type === "hole")
        : [],
    [node],
  );

  useEffect(() => {
    if (holeOps.length === 0) {
      setSelectedHoleIndex(null);
      return;
    }
    if (
      selectedHoleIndex == null ||
      selectedHoleIndex < 0 ||
      selectedHoleIndex >= holeOps.length
    ) {
      setSelectedHoleIndex(holeOps.length - 1);
    }
  }, [holeOps, selectedHoleIndex, setSelectedHoleIndex]);

  const selectedHole =
    selectedHoleIndex != null && selectedHoleIndex >= 0
      ? holeOps[selectedHoleIndex] ?? null
      : null;

  const [draft, setDraft] = useState<HoleOp | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setDraft(selectedHole ? structuredClone(selectedHole) : null);
  }, [selectedHole]);

  const commitDraft = () => {
    if (!selectedId || selectedHoleIndex == null || !draft) return;
    updateHoleOperation(selectedId, selectedHoleIndex, draft);
  };

  useEffect(() => {
    if (!draft) return;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(commitDraft, 160);
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [draft]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="p-3 space-y-4 text-sm">
      <h3 className="text-[11px] uppercase tracking-widest text-neutral-500">Hole Tool</h3>

      <div className="space-y-2">
        <label className="text-xs text-neutral-400">Shape</label>
        <select
          className="w-full bg-surface-200 rounded px-2 py-1 text-xs"
          value={holeShape}
          onChange={(e) => setHoleShape(e.target.value as "circle" | "square" | "triangle")}
        >
          <option value="circle">circle</option>
          <option value="square">square</option>
          <option value="triangle">triangle</option>
        </select>
      </div>

      <NumberRow label="Radius" value={holeRadius} setValue={setHoleRadius} />
      <NumberRow label="Width" value={holeWidth} setValue={setHoleWidth} />
      <NumberRow label="Height" value={holeHeight} setValue={setHoleHeight} />
      <NumberRow label="Depth" value={holeDepth} setValue={setHoleDepth} />

      <button
        type="button"
        className="w-full rounded-md bg-accent/20 text-accent py-2 text-xs font-semibold disabled:opacity-40"
        onClick={requestApply}
        disabled={!selectedId || holePlacementState !== "locked"}
      >
        Apply Hole
      </button>
      <button
        type="button"
        className="w-full rounded-md bg-surface-200 text-neutral-200 py-2 text-xs font-semibold"
        onClick={() => setHolePlacementState("placing")}
      >
        {holePlacementState === "locked" ? "Unlock Preview" : "Lock by clicking surface"}
      </button>

      <div className="space-y-2">
        <h4 className="text-[11px] uppercase tracking-widest text-neutral-500">
          Holes ({holeOps.length})
        </h4>
        <div className="space-y-1 max-h-32 overflow-y-auto">
          {holeOps.map((op, i) => (
            <button
              key={`${i}-${op.shape}`}
              type="button"
              className={`w-full text-left px-2 py-1 rounded text-xs ${
                selectedHoleIndex === i ? "bg-accent/20 text-accent" : "bg-surface-200 text-neutral-300"
              }`}
              onClick={() => setSelectedHoleIndex(i)}
            >
              #{i + 1} {op.shape}
            </button>
          ))}
        </div>
      </div>

      {draft ? (
        <div className="space-y-2">
          <h4 className="text-[11px] uppercase tracking-widest text-neutral-500">
            Edit Selected Hole
          </h4>
          <select
            className="w-full bg-surface-200 rounded px-2 py-1 text-xs"
            value={draft.shape}
            onChange={(e) =>
              setDraft({ ...draft, shape: e.target.value as HoleOp["shape"] })
            }
          >
            <option value="circle">circle</option>
            <option value="square">square</option>
            <option value="triangle">triangle</option>
          </select>
          <DraftNumberRow
            label="Depth"
            value={draft.params.depth}
            onChange={(v) => setDraft({ ...draft, params: { ...draft.params, depth: v } })}
            onEnter={commitDraft}
          />
          <DraftNumberRow
            label="Radius"
            value={draft.params.radius}
            onChange={(v) => setDraft({ ...draft, params: { ...draft.params, radius: v } })}
            onEnter={commitDraft}
          />
          <DraftNumberRow
            label="Width"
            value={draft.params.width}
            onChange={(v) => setDraft({ ...draft, params: { ...draft.params, width: v } })}
            onEnter={commitDraft}
          />
          <DraftNumberRow
            label="Height"
            value={draft.params.height}
            onChange={(v) => setDraft({ ...draft, params: { ...draft.params, height: v } })}
            onEnter={commitDraft}
          />
          <Vec3Row
            label="Position"
            value={draft.position}
            onChange={(next) => setDraft({ ...draft, position: next })}
            onEnter={commitDraft}
          />
        </div>
      ) : null}
    </div>
  );
}

function NumberRow({
  label,
  value,
  setValue,
}: {
  label: string;
  value: number;
  setValue: (v: number) => void;
}) {
  return (
    <div className="space-y-1">
      <label className="text-xs text-neutral-400">{label}</label>
      <input
        type="number"
        value={Number(value.toFixed(4))}
        step={0.01}
        min={0.02}
        className="w-full bg-surface-200 rounded px-2 py-1 text-xs font-mono"
        onChange={(e) => setValue(parseFloat(e.target.value) || 0.02)}
      />
    </div>
  );
}

function DraftNumberRow({
  label,
  value,
  onChange,
  onEnter,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  onEnter: () => void;
}) {
  return (
    <div className="space-y-1">
      <label className="text-xs text-neutral-400">{label}</label>
      <input
        type="number"
        value={Number(value.toFixed(4))}
        step={0.01}
        min={0.02}
        className="w-full bg-surface-200 rounded px-2 py-1 text-xs font-mono"
        onChange={(e) => onChange(parseFloat(e.target.value) || 0.02)}
        onKeyDown={(e) => {
          if (e.key === "Enter") onEnter();
        }}
      />
    </div>
  );
}

function Vec3Row({
  label,
  value,
  onChange,
  onEnter,
}: {
  label: string;
  value: [number, number, number];
  onChange: (v: [number, number, number]) => void;
  onEnter: () => void;
}) {
  return (
    <div className="space-y-1">
      <label className="text-xs text-neutral-400">{label}</label>
      <div className="grid grid-cols-3 gap-1">
        {(["x", "y", "z"] as const).map((axis, i) => (
          <input
            key={axis}
            type="number"
            step={0.01}
            value={Number(value[i].toFixed(4))}
            className="bg-surface-200 rounded px-2 py-1 text-xs font-mono"
            onChange={(e) => {
              const n = parseFloat(e.target.value);
              if (Number.isNaN(n)) return;
              const next = [...value] as [number, number, number];
              next[i] = n;
              onChange(next);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") onEnter();
            }}
          />
        ))}
      </div>
    </div>
  );
}
