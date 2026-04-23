"use client";

import { GizmoHelper, GizmoViewport, Grid, OrbitControls } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useSceneStore } from "@/store/sceneStore";
import { useUIStore } from "@/store/uiStore";
import { SceneBranch } from "./SceneBranch";
import { TransformGizmo } from "./TransformGizmo";
import { SketchLayer } from "./SketchLayer";
import { CameraFocusRig } from "./CameraFocusRig";
import { HoleToolOverlay } from "@/features/hole/HoleToolOverlay";
import { FaceEditOverlay } from "@/features/face-edit/FaceEditOverlay";

/**
 * R3F scene: syncs the core `SceneDocument` into a Three.js hierarchy via
 * `<SceneBranch />` (groups + meshes). Lighting follows the UI light preset.
 */
export function SceneContents() {
  const rootIds = useSceneStore((s) => s.document.rootIds);
  const clearSelection = useSceneStore((s) => s.clearSelection);
  const showGrid = useUIStore((s) => s.showGrid);
  const sketchActive = useUIStore((s) => s.sketchActive);
  const tool = useUIStore((s) => s.tool);
  const cameraResetTick = useUIStore((s) => s.cameraResetTick);
  const lightPreset = useUIStore((s) => s.lightPreset);

  const controlsRef = useRef<any>(null);
  const { camera } = useThree();

  useEffect(() => {
    camera.position.set(5, 4, 5);
    camera.lookAt(0, 0, 0);
    controlsRef.current?.reset?.();
  }, [cameraResetTick, camera]);

  const studio = lightPreset === "studio";

  return (
    <>
      {studio ? (
        <>
          <ambientLight intensity={0.52} />
          <directionalLight
            position={[6, 10, 4]}
            intensity={1.05}
            castShadow
            shadow-mapSize={[1024, 1024]}
          />
          <directionalLight position={[-4, 2, -6]} intensity={0.25} />
          <hemisphereLight args={["#9fb4ff", "#121216", 0.32]} />
        </>
      ) : (
        <>
          <ambientLight intensity={0.65} />
          <directionalLight
            position={[18, 22, 10]}
            intensity={1.35}
            castShadow
            shadow-mapSize={[1024, 1024]}
          />
          <hemisphereLight args={["#b8e1ff", "#3a2a1a", 0.45]} />
        </>
      )}

      {showGrid && (
        <Grid
          position={[0, 0, 0]}
          args={[40, 40]}
          cellColor="#2b2b30"
          sectionColor="#3b82f6"
          sectionThickness={1}
          cellThickness={0.6}
          fadeDistance={35}
          fadeStrength={1.2}
          infiniteGrid
        />
      )}

      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.0001, 0]}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          if (sketchActive) return;
          if (tool === "hole" || tool === "face") return;
          if (!e.shiftKey) clearSelection();
        }}
        visible={false}
      >
        <planeGeometry args={[2000, 2000]} />
        <meshBasicMaterial />
      </mesh>

      {rootIds.map((id) => (
        <SceneBranch key={id} id={id} />
      ))}

      <CameraFocusRig controlsRef={controlsRef} />
      {!sketchActive && <TransformGizmo controlsRef={controlsRef} />}
      {sketchActive && <SketchLayer />}
      {!sketchActive && <HoleToolOverlay />}
      {!sketchActive && <FaceEditOverlay />}

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.06}
        rotateSpeed={0.85}
        maxPolarAngle={Math.PI * 0.95}
      />

      <GizmoHelper alignment="bottom-right" margin={[80, 80]}>
        <GizmoViewport
          axisColors={["#ef4444", "#22c55e", "#3b82f6"]}
          labelColor="#ffffff"
        />
      </GizmoHelper>

      <color attach="background" args={["#0a0a0b"]} />
      <fog attach="fog" args={["#0a0a0b", 50, 120]} />

      {void THREE}
    </>
  );
}
