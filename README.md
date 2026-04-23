# Sharp3D

Web-based CAD-lite modeling: scene graph, sketch → extrude, mesh booleans (union / subtract / intersect), STL/OBJ export, and versioned JSON projects. Dark, minimal UI inspired by Shapr3D.

## Stack

- **Next.js 14** (App Router) + **TypeScript** (strict)
- **Three.js** + **React Three Fiber** + **Drei**
- **three-bvh-csg** + **three-mesh-bvh** for runtime CSG (rendering layer only)
- **Zustand** for editor shell state (`sceneStore`, `uiStore`, `sketchStore`, `productStore`)

## Run

```bash
npm install
npm run dev
# http://localhost:3000
```

Production:

```bash
npm run build && npm start
```

---

## Architecture (3 layers)

### 1. Core engine — `src/core/` (pure TypeScript)

No React, no Three.js. Intended to be reusable from a native shell (e.g. iOS) later.

| Area | Responsibility |
|------|----------------|
| `schema.ts` | Versioned domain types: `SceneDocument`, nodes (`group` / `mesh`), materials, sketches (`CoreSketch`), project file v2 |
| `document/` | Immutable graph ops: insert/remove, primitives, extrude payloads, booleans as **data**, grouping |
| `migration/` | v1 flat `objects[]` → v2 scene graph |
| `sketch/` | `coreSketchFromPrimitives`, constraint helpers (`applySegmentConstraints`) |

**Booleans in core:** stored as `geometry: { kind: 'boolean', op, targetA, targetB }` — a DAG of intent. **Mesh evaluation** (triangle CSG) runs in the rendering layer where Three.js lives.

### 2. Rendering — `src/rendering/`

| Module | Role |
|--------|------|
| `world-matrix.ts` | Parent-chain world `Matrix4` (parity with Three) |
| `build-mesh-geometry.ts` | `BufferGeometry` from descriptors (primitive / extrude / buffer) |
| `evaluate-boolean.ts` | `three-bvh-csg` evaluator, bakes world result into the boolean mesh’s local frame |

`components/canvas/SceneBranch.tsx` mirrors the core graph into `<group>` / `<mesh>` for R3F.

### 3. Interaction — `src/interaction/`

| Module | Role |
|--------|------|
| `pointer-types.ts` | `NormalisedPointer` + `fromPointerEvent` — DOM-free shape for future touch |

High-frequency sketch hits still go through R3F `ThreeEvent`s; the normaliser is the seam for a future unified controller.

### Editor shell

- **`store/sceneStore.ts`** — Zustand façade over `SceneDocument` + **snapshot undo/redo** (120 steps).
- **`store/uiStore.ts`** — tools, sketch session, grid / snap, lighting preset, camera bookmarks, focus tick.
- **`store/productStore.ts`** — mock auth + **free-tier limits** (50 meshes, 5 mock “cloud” saves).
- **`features/`** — keyboard chords, save/load, STL import, mesh export.

---

## Features (post-upgrade)

- **Scene graph** — root group, nested groups, meshes; tree in the right panel.
- **Transforms** — gizmo with optional **grid snap** (magnet toggle in top bar).
- **Sketch** — line / rect / circle; extrude stores both `legacySketch` (tessellation) and `CoreSketch` (points/segments) for constraints.
- **Booleans** — select two meshes (Shift-click); union / subtract / intersect from the left rail (order = A, B for subtract).
- **Lighting** — Studio vs outdoor presets.
- **Camera** — `F` reset orbit, **⌘F** frame selection, smooth focus rig.
- **Import** — drag **JSON** project (v1 or v2) or **ASCII STL** onto the editor.
- **Export** — STL / OBJ (selected or whole scene), JSON v2.
- **Monetization-ready (mock)** — sign-in / sign-out, cloud save increments a 5-project cap, mesh count capped at 50.

### Shortcuts

| Keys | Action |
|------|--------|
| Q / W / E / R | Select / move / rotate / scale |
| F | Reset camera |
| ⌘F | Frame selection |
| ⌘G | Group selection |
| ⌘Z / ⌘⇧Z | Undo / redo |
| ⌘D | Duplicate primary |
| Delete | Remove selected |

---

## Folder layout

```
src/
  core/                 # Pure engine (types, graph, sketch, migration)
  rendering/            # Three.js mesh builders + CSG + world matrices
  interaction/          # Pointer normalisation (touch-ready seam)
  components/           # R3F canvas + React panels
  features/             # IO, keyboard, STL import
  store/                # Zustand stores
  lib/legacy-types.ts   # v1 migration types only
  lib/three/            # Extrude + STL/OBJ text exporters
```

---

## Project file format (v2)

Top-level shape:

```json
{
  "formatVersion": 2,
  "document": { "formatVersion": 2, "rootIds": [], "nodesById": {} },
  "selectedIds": []
}
```

v1 files with `"version": 1` and `"objects": [...]` are still accepted on import.

---

## Performance notes

- Meshes are **memoised** in `SceneMesh` by descriptor; boolean CSG is the hot path — nested booleans are depth-limited.
- For 100+ meshes, consider splitting the store (per-node subscriptions) or moving CSG to a Web Worker.

---

## License

MIT.
