"use client";

import {
  useState,
  useRef,
  useLayoutEffect,
  useCallback,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

type Side = "right" | "bottom" | "left";

type TooltipCoords = {
  top: number;
  left: number;
  transform: string;
};

/**
 * Tooltip rendered via a portal on `document.body` with `position: fixed`.
 * This keeps labels above the WebGL canvas, which would otherwise win in
 * compositor stacking even against very high z-index siblings.
 */
export function Tooltip({
  label,
  side = "right",
  children,
}: {
  label: ReactNode;
  side?: Side;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<TooltipCoords | null>(null);

  const updatePosition = useCallback(() => {
    const el = wrapRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const pad = 8;
    if (side === "right") {
      setCoords({
        top: r.top + r.height / 2,
        left: r.right + pad,
        transform: "translateY(-50%)",
      });
    } else if (side === "bottom") {
      setCoords({
        top: r.bottom + pad,
        left: r.left + r.width / 2,
        transform: "translateX(-50%)",
      });
    } else {
      setCoords({
        top: r.top + r.height / 2,
        left: r.left - pad,
        transform: "translate(-100%, -50%)",
      });
    }
  }, [side]);

  useLayoutEffect(() => {
    setMounted(true);
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      setCoords(null);
      return;
    }
    updatePosition();
    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);
    return () => {
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [open, updatePosition]);

  const portal =
    mounted &&
    open &&
    coords &&
    typeof document !== "undefined" &&
    createPortal(
      <div
        role="tooltip"
        className="pointer-events-none fixed z-[2147483647] whitespace-nowrap rounded-md bg-surface-300 px-2 py-1 text-xs text-neutral-100 shadow-panel"
        style={{
          top: coords.top,
          left: coords.left,
          transform: coords.transform,
        }}
      >
        {label}
      </div>,
      document.body,
    );

  return (
    <div
      ref={wrapRef}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children}
      {portal}
    </div>
  );
}
