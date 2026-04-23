import type { ThreeEvent } from "@react-three/fiber";
import { fromPointerEvent, type NormalisedPointer } from "./pointer-types";

export interface PointerHandlers {
  pointerDown?: (ev: NormalisedPointer) => void;
  pointerMove?: (ev: NormalisedPointer) => void;
  pointerUp?: (ev: NormalisedPointer) => void;
  pointerCancel?: (ev: NormalisedPointer) => void;
}

/**
 * Converts renderer events into app-level pointer phases.
 * Keeps interaction logic independent from mouse-specific APIs.
 */
export function makeR3FPointerAdapter(handlers: PointerHandlers) {
  return {
    onPointerDown: (e: ThreeEvent<PointerEvent>) =>
      handlers.pointerDown?.(fromPointerEvent("down", e.nativeEvent)),
    onPointerMove: (e: ThreeEvent<PointerEvent>) =>
      handlers.pointerMove?.(fromPointerEvent("move", e.nativeEvent)),
    onPointerUp: (e: ThreeEvent<PointerEvent>) =>
      handlers.pointerUp?.(fromPointerEvent("up", e.nativeEvent)),
    onPointerCancel: (e: ThreeEvent<PointerEvent>) =>
      handlers.pointerCancel?.(fromPointerEvent("cancel", e.nativeEvent)),
  };
}
