"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import { SceneContents } from "./SceneContents";

/**
 * Top-level R3F viewport. Kept thin so that swapping cameras or post-processing
 * later doesn't force a re-render of the whole editor.
 */
export default function Viewport() {
  return (
    <Canvas
      className="bg-gradient-to-b from-surface-50 to-surface-0"
      shadows
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      camera={{ position: [5, 4, 5], fov: 45, near: 0.1, far: 500 }}
    >
      <Suspense fallback={null}>
        <SceneContents />
      </Suspense>
    </Canvas>
  );
}
