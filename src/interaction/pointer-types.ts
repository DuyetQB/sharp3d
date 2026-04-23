/**
 * Normalised pointer phase for the interaction layer.
 * Maps 1:1 from PointerEvent fields without DOM references so the same shape
 * can be fed from touch on iPad later.
 */

export type PointerPhase = "down" | "move" | "up" | "cancel";

export interface NormalisedPointer {
  phase: PointerPhase;
  pointerId: number;
  /** 0 = primary button / touch contact */
  button: number;
  buttons: number;
  clientX: number;
  clientY: number;
  shiftKey: boolean;
  metaKey: boolean;
  ctrlKey: boolean;
  /** Milliseconds since navigation start — stable ordering for gestures. */
  timeStamp: number;
}

export function fromPointerEvent(
  phase: PointerPhase,
  e: Pick<
    PointerEvent,
    | "pointerId"
    | "button"
    | "buttons"
    | "clientX"
    | "clientY"
    | "shiftKey"
    | "metaKey"
    | "ctrlKey"
    | "timeStamp"
  >,
): NormalisedPointer {
  return {
    phase,
    pointerId: e.pointerId,
    button: e.button,
    buttons: e.buttons,
    clientX: e.clientX,
    clientY: e.clientY,
    shiftKey: e.shiftKey,
    metaKey: e.metaKey,
    ctrlKey: e.ctrlKey,
    timeStamp: e.timeStamp,
  };
}
