"use client";

import {
  Camera,
  Download,
  FolderOpen,
  Grid3x3,
  Redo2,
  Save,
  Trash2,
  Undo2,
  Focus,
  Cloud,
  LogIn,
  LogOut,
  Sun,
  Moon,
  Magnet,
} from "lucide-react";
import { useRef } from "react";
import { Tooltip } from "@/components/ui/Tooltip";
import { useSceneStore } from "@/store/sceneStore";
import { useUIStore } from "@/store/uiStore";
import { useProductStore } from "@/store/productStore";
import type { ProjectFileV2 } from "@/core/schema";
import { PROJECT_FORMAT_VERSION } from "@/core/schema";
import { exportProject as downloadJson } from "@/features/save-load";
import { exportSelected } from "@/features/export-mesh";
import { canSaveCloudProject } from "@/store/productStore";

export function TopBar() {
  const undo = useSceneStore((s) => s.undo);
  const redo = useSceneStore((s) => s.redo);
  const reset = useSceneStore((s) => s.reset);
  const loadProject = useSceneStore((s) => s.loadProject);
  const loadLegacyV1 = useSceneStore((s) => s.loadLegacyV1);
  const exportProject = useSceneStore((s) => s.exportProject);

  const showGrid = useUIStore((s) => s.showGrid);
  const setShowGrid = useUIStore((s) => s.setShowGrid);
  const resetCamera = useUIStore((s) => s.resetCamera);
  const lightPreset = useUIStore((s) => s.lightPreset);
  const setLightPreset = useUIStore((s) => s.setLightPreset);
  const focusOnSelection = useUIStore((s) => s.focusOnSelection);
  const snapTranslate = useUIStore((s) => s.snapTranslate);
  const setSnapTranslate = useUIStore((s) => s.setSnapTranslate);

  const user = useProductStore((s) => s.user);
  const loginMock = useProductStore((s) => s.loginMock);
  const logoutMock = useProductStore((s) => s.logoutMock);
  const incrementCloudProjects = useProductStore((s) => s.incrementCloudProjects);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const onLoadFile = async (f: File) => {
    const text = await f.text();
    try {
      const json = JSON.parse(text) as Record<string, unknown>;
      if (json.formatVersion === PROJECT_FORMAT_VERSION && json.document) {
        loadProject(json as unknown as ProjectFileV2);
        return;
      }
      if (json.version === 1 && Array.isArray(json.objects)) {
        loadLegacyV1(
          json.objects as Parameters<typeof loadLegacyV1>[0],
          (json.selectedId as string | null) ?? null,
        );
        return;
      }
      alert("Unsupported project file");
    } catch {
      alert("Could not parse project file");
    }
  };

  const cloudSave = () => {
    if (!user) {
      alert("Sign in (mock) to use cloud save.");
      return;
    }
    if (!canSaveCloudProject()) {
      alert("Free plan: max 5 cloud projects (mock counter).");
      return;
    }
    if (incrementCloudProjects()) {
      downloadJson(exportProject());
      alert("Saved to mock cloud (+1 project slot used). JSON also downloaded.");
    }
  };

  return (
    <header className="panel h-12 rounded-xl px-3 flex items-center gap-2 no-select transition-shadow duration-200 hover:shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
      <div className="flex items-center gap-2 pr-3">
        <div className="w-7 h-7 rounded-md bg-gradient-to-br from-accent to-blue-700 grid place-items-center text-[11px] font-bold text-white">
          S3
        </div>
        <span className="text-sm font-medium text-neutral-200">Sharp3D</span>
      </div>

      <div className="divider w-px h-6 mx-1 bg-white/5" />

      <IconButton label="Undo (⌘Z)" onClick={undo}>
        <Undo2 size={16} />
      </IconButton>
      <IconButton label="Redo (⌘⇧Z)" onClick={redo}>
        <Redo2 size={16} />
      </IconButton>

      <div className="divider w-px h-6 mx-1 bg-white/5" />

      <IconButton
        label="Save project (.json)"
        onClick={() => downloadJson(exportProject())}
      >
        <Save size={16} />
      </IconButton>
      <IconButton
        label="Open project (.json)"
        onClick={() => fileInputRef.current?.click()}
      >
        <FolderOpen size={16} />
      </IconButton>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onLoadFile(f);
          e.target.value = "";
        }}
      />
      <IconButton label="Export selected STL/OBJ" onClick={exportSelected}>
        <Download size={16} />
      </IconButton>
      <IconButton label="Mock cloud save" onClick={cloudSave}>
        <Cloud size={16} />
      </IconButton>

      <div className="flex-1" />

      <IconButton
        label={snapTranslate ? "Transform snap on" : "Transform snap off"}
        onClick={() => setSnapTranslate(!snapTranslate)}
        active={snapTranslate}
      >
        <Magnet size={16} />
      </IconButton>
      <IconButton
        label={lightPreset === "studio" ? "Lighting: studio" : "Lighting: outdoor"}
        onClick={() =>
          setLightPreset(lightPreset === "studio" ? "outdoor" : "studio")
        }
        active={lightPreset === "outdoor"}
      >
        {lightPreset === "studio" ? <Moon size={16} /> : <Sun size={16} />}
      </IconButton>
      <IconButton
        label={showGrid ? "Hide grid" : "Show grid"}
        onClick={() => setShowGrid(!showGrid)}
        active={showGrid}
      >
        <Grid3x3 size={16} />
      </IconButton>
      <IconButton label="Reset camera (F)" onClick={resetCamera}>
        <Camera size={16} />
      </IconButton>
      <IconButton label="Frame selection" onClick={focusOnSelection}>
        <Focus size={16} />
      </IconButton>
      <IconButton
        label="Clear scene"
        onClick={() => {
          if (confirm("Clear the whole scene? This cannot be undone.")) reset();
        }}
      >
        <Trash2 size={16} />
      </IconButton>

      <div className="divider w-px h-6 mx-1 bg-white/5" />

      {user ? (
        <IconButton label={`Sign out ${user.email}`} onClick={logoutMock}>
          <LogOut size={16} />
        </IconButton>
      ) : (
        <IconButton label="Mock sign in" onClick={loginMock}>
          <LogIn size={16} />
        </IconButton>
      )}
    </header>
  );
}

function IconButton({
  children,
  label,
  active,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <Tooltip label={label} side="bottom">
      <button
        type="button"
        className="h-8 w-8 grid place-items-center rounded-md text-neutral-400 hover:text-neutral-100 hover:bg-white/5 transition-colors duration-150 data-[active=true]:bg-accent/20 data-[active=true]:text-accent"
        data-active={active || undefined}
        onClick={onClick}
        aria-label={label}
      >
        {children}
      </button>
    </Tooltip>
  );
}
