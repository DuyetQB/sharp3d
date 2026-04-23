"use client";

import { useSceneStore } from "@/store/sceneStore";
import type { MeshRecord, Vec3 } from "@/core/schema";

/**
 * Inspector for the primary selected scene node (first in `selectedIds`).
 */
export function PropertiesPanel() {
  const document = useSceneStore((s) => s.document);
  const selectedIds = useSceneStore((s) => s.selectedIds);
  const updateObject = useSceneStore((s) => s.updateMaterial);
  const updateGeometry = useSceneStore((s) => s.updateGeometry);
  const commit = useSceneStore((s) => s.commit);
  const primaryId = selectedIds[0] ?? null;
  const node = primaryId ? document.nodesById[primaryId] : undefined;

  if (!node) {
    return (
      <div className="p-4 text-xs text-neutral-500">
        Select an object to edit its properties. Shift-click to multi-select for
        booleans / grouping.
      </div>
    );
  }

  if (selectedIds.length > 1) {
    return (
      <div className="p-4 text-xs text-neutral-500 space-y-2">
        <p>{selectedIds.length} objects selected.</p>
        <p className="text-neutral-400">
          Use the left rail for Group or Boolean (first = A, second = B for
          subtract).
        </p>
      </div>
    );
  }

  return (
    <div className="p-3 space-y-4 text-sm">
      <Section title="Identity">
        <Row label="Name">
          <NameField id={node.id} name={node.name} />
        </Row>
        <Row label="Type">
          <span className="text-xs text-neutral-400 capitalize">{node.type}</span>
        </Row>
      </Section>

      <Section title="Transform">
        <Vec3Field
          label="Position"
          value={node.transform.position}
          step={0.05}
          onChange={(v) =>
            useSceneStore.getState().setTransform(node.id, { position: v })
          }
          onCommit={commit}
        />
        <Vec3Field
          label="Rotation"
          value={node.transform.rotation}
          step={0.05}
          onChange={(v) =>
            useSceneStore.getState().setTransform(node.id, { rotation: v })
          }
          onCommit={commit}
        />
        <Vec3Field
          label="Scale"
          value={node.transform.scale}
          step={0.05}
          onChange={(v) =>
            useSceneStore.getState().setTransform(node.id, { scale: v })
          }
          onCommit={commit}
        />
      </Section>

      {node.type === "mesh" && (
        <MeshSections
          node={node}
          updateMaterial={updateObject}
          updateGeometry={updateGeometry}
          commit={commit}
        />
      )}
    </div>
  );
}

function MeshSections({
  node,
  updateMaterial,
  updateGeometry,
  commit,
}: {
  node: MeshRecord;
  updateMaterial: (id: string, m: Partial<MeshRecord["material"]>) => void;
  updateGeometry: (id: string, g: MeshRecord["geometry"]) => void;
  commit: () => void;
}) {
  const g = node.geometry;
  return (
    <>
      <Section title="Material">
        <Row label="Color">
          <input
            type="color"
            className="h-7 w-10 bg-transparent rounded cursor-pointer border border-white/10"
            value={node.material.color}
            onChange={(e) => updateMaterial(node.id, { color: e.target.value })}
          />
          <input
            type="text"
            className="flex-1 bg-surface-200 rounded px-2 py-1 text-xs"
            value={node.material.color}
            onChange={(e) => updateMaterial(node.id, { color: e.target.value })}
          />
        </Row>
        <Slider
          label="Metalness"
          value={node.material.metalness}
          min={0}
          max={1}
          step={0.01}
          onChange={(v) => updateMaterial(node.id, { metalness: v })}
          onCommit={commit}
        />
        <Slider
          label="Roughness"
          value={node.material.roughness}
          min={0}
          max={1}
          step={0.01}
          onChange={(v) => updateMaterial(node.id, { roughness: v })}
          onCommit={commit}
        />
      </Section>

      {g.kind === "primitive" && (
        <PrimitiveParams node={node} commit={commit} updateGeometry={updateGeometry} />
      )}

      {g.kind === "extrude" && (
        <Section title="Extrude">
          <Slider
            label="Depth"
            value={g.depth}
            min={0.05}
            max={10}
            step={0.05}
            onChange={(v) =>
              updateGeometry(node.id, { ...g, depth: v })
            }
            onCommit={commit}
          />
          <p className="text-[11px] text-neutral-500">
            Live preview updates in the viewport. Drag depth for quick edits.
          </p>
        </Section>
      )}

      {g.kind === "boolean" && (
        <Section title="Boolean">
          <Row label="Op">
            <span className="text-xs text-neutral-300 capitalize">{g.op}</span>
          </Row>
          <Row label="Target A">
            <span className="text-[11px] font-mono text-neutral-400">{g.targetA}</span>
          </Row>
          <Row label="Target B">
            <span className="text-[11px] font-mono text-neutral-400">{g.targetB}</span>
          </Row>
        </Section>
      )}

      {g.kind === "helix" && (
        <Section title="Helix">
          <Slider
            label="Radius"
            value={g.radius}
            min={0.05}
            max={4}
            step={0.05}
            onChange={(v) => updateGeometry(node.id, { ...g, radius: v })}
            onCommit={commit}
          />
          <Slider
            label="Height"
            value={g.height}
            min={0.1}
            max={20}
            step={0.05}
            onChange={(v) => updateGeometry(node.id, { ...g, height: v })}
            onCommit={commit}
          />
          <Slider
            label="Turns"
            value={g.turns}
            min={0.25}
            max={24}
            step={0.25}
            onChange={(v) => updateGeometry(node.id, { ...g, turns: v })}
            onCommit={commit}
          />
          <Slider
            label="Tube"
            value={g.tube}
            min={0.01}
            max={1}
            step={0.01}
            onChange={(v) => updateGeometry(node.id, { ...g, tube: v })}
            onCommit={commit}
          />
        </Section>
      )}

      {g.kind === "gear" && (
        <Section title="Gear">
          <Slider
            label="Teeth"
            value={g.teeth}
            min={6}
            max={64}
            step={1}
            onChange={(v) => updateGeometry(node.id, { ...g, teeth: Math.floor(v) })}
            onCommit={commit}
          />
          <Slider
            label="Inner R"
            value={g.innerRadius}
            min={0.05}
            max={3}
            step={0.05}
            onChange={(v) => updateGeometry(node.id, { ...g, innerRadius: v })}
            onCommit={commit}
          />
          <Slider
            label="Outer R"
            value={g.outerRadius}
            min={0.1}
            max={6}
            step={0.05}
            onChange={(v) => updateGeometry(node.id, { ...g, outerRadius: v })}
            onCommit={commit}
          />
          <Slider
            label="Tooth"
            value={g.toothDepth}
            min={0}
            max={2}
            step={0.01}
            onChange={(v) => updateGeometry(node.id, { ...g, toothDepth: v })}
            onCommit={commit}
          />
          <Slider
            label="Depth"
            value={g.depth}
            min={0.05}
            max={4}
            step={0.01}
            onChange={(v) => updateGeometry(node.id, { ...g, depth: v })}
            onCommit={commit}
          />
        </Section>
      )}

      {node.operations?.length ? (
        <Section title="Operations">
          <p className="text-[11px] text-neutral-400">
            {node.operations.length} parametric edit(s) recorded in project JSON.
          </p>
        </Section>
      ) : null}
    </>
  );
}

function NameField({ id, name }: { id: string; name: string }) {
  const rename = useSceneStore((s) => s.rename);
  return (
    <input
      type="text"
      defaultValue={name}
      key={id}
      className="flex-1 bg-surface-200 rounded px-2 py-1 text-xs"
      onBlur={(e) => rename(id, e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
      }}
    />
  );
}

function PrimitiveParams({
  node,
  commit,
  updateGeometry,
}: {
  node: MeshRecord;
  commit: () => void;
  updateGeometry: (id: string, g: MeshRecord["geometry"]) => void;
}) {
  const g = node.geometry;
  if (g.kind !== "primitive") return null;
  const args = g.args;

  const setArg = (i: number, value: number) => {
    const next = args.slice();
    next[i] = value;
    updateGeometry(node.id, { ...g, args: next });
  };

  if (g.shape === "cube") {
    return (
      <Section title="Cube">
        {(["Width", "Height", "Depth"] as const).map((label, i) => (
          <Slider
            key={label}
            label={label}
            value={args[i] ?? 1}
            min={0.05}
            max={10}
            step={0.05}
            onChange={(v) => setArg(i, v)}
            onCommit={commit}
          />
        ))}
      </Section>
    );
  }
  if (g.shape === "sphere") {
    return (
      <Section title="Sphere">
        <Slider
          label="Radius"
          value={args[0] ?? 0.6}
          min={0.05}
          max={5}
          step={0.05}
          onChange={(v) => setArg(0, v)}
          onCommit={commit}
        />
      </Section>
    );
  }
  return (
    <Section title="Cylinder">
      <Slider
        label="Top R"
        value={args[0] ?? 0.5}
        min={0}
        max={5}
        step={0.05}
        onChange={(v) => setArg(0, v)}
        onCommit={commit}
      />
      <Slider
        label="Bottom R"
        value={args[1] ?? 0.5}
        min={0}
        max={5}
        step={0.05}
        onChange={(v) => setArg(1, v)}
        onCommit={commit}
      />
      <Slider
        label="Height"
        value={args[2] ?? 1}
        min={0.05}
        max={10}
        step={0.05}
        onChange={(v) => setArg(2, v)}
        onCommit={commit}
      />
    </Section>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <h3 className="text-[11px] uppercase tracking-widest text-neutral-500">
        {title}
      </h3>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <label className="w-20 text-xs text-neutral-400">{label}</label>
      <div className="flex-1 flex items-center gap-2 min-w-0">{children}</div>
    </div>
  );
}

function Vec3Field({
  label,
  value,
  step,
  onChange,
  onCommit,
}: {
  label: string;
  value: Vec3;
  step: number;
  onChange: (v: Vec3) => void;
  onCommit: () => void;
}) {
  return (
    <Row label={label}>
      {(["x", "y", "z"] as const).map((axis, i) => (
        <input
          key={axis}
          type="number"
          step={step}
          className="w-0 flex-1 bg-surface-200 rounded px-2 py-1 text-xs font-mono"
          value={Number(value[i].toFixed(4))}
          onFocus={onCommit}
          onChange={(e) => {
            const n = parseFloat(e.target.value);
            if (Number.isNaN(n)) return;
            const next = [...value] as Vec3;
            next[i] = n;
            onChange(next);
          }}
        />
      ))}
    </Row>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  onCommit,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  onCommit: () => void;
}) {
  return (
    <Row label={label}>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        className="flex-1 accent-accent"
        onPointerDown={onCommit}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={Number(value.toFixed(4))}
        onFocus={onCommit}
        onChange={(e) => {
          const n = parseFloat(e.target.value);
          if (!Number.isNaN(n)) onChange(n);
        }}
        className="w-16 bg-surface-200 rounded px-2 py-1 text-xs font-mono"
      />
    </Row>
  );
}
