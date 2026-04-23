"use client";

import { useEffect } from "react";
import { useSceneStore } from "@/store/sceneStore";
import { useUIStore } from "@/store/uiStore";

/**
 * Global keyboard shortcuts. Pointer / touch parity is handled at the canvas
 * layer; here we only bind high-level editor chords.
 */
export function useKeyboardShortcuts() {
  useEffect(() => {
    const isTextTarget = (el: EventTarget | null): boolean => {
      const t = el as HTMLElement | null;
      if (!t) return false;
      const tag = t.tagName;
      return (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        t.isContentEditable === true
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTextTarget(e.target)) return;

      const { setTool, resetCamera, sketchActive, focusOnSelection } =
        useUIStore.getState();
      const { undo, redo, remove, selectedIds, duplicate, groupSelected } =
        useSceneStore.getState();

      const meta = e.metaKey || e.ctrlKey;

      if (meta && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (meta && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
        return;
      }

      if (meta && e.key.toLowerCase() === "f") {
        e.preventDefault();
        focusOnSelection();
        return;
      }

      if (meta && e.key.toLowerCase() === "g") {
        e.preventDefault();
        groupSelected();
        return;
      }

      const primary = selectedIds[0];
      if (meta && e.key.toLowerCase() === "d" && primary) {
        e.preventDefault();
        duplicate(primary);
        return;
      }

      if ((e.key === "Delete" || e.key === "Backspace") && selectedIds.length) {
        e.preventDefault();
        for (const id of [...selectedIds]) remove(id);
        return;
      }

      if (sketchActive) return;

      switch (e.key.toLowerCase()) {
        case "q":
          setTool("select");
          break;
        case "w":
          setTool("translate");
          break;
        case "e":
          setTool("rotate");
          break;
        case "r":
          setTool("scale");
          break;
        case "f":
          resetCamera();
          break;
        case "h":
          setTool("hole");
          break;
        case "x":
          setTool("face");
          break;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}
