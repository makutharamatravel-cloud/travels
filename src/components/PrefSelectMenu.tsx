"use client";

import { useLayoutEffect, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";

const MENU_WIDTH = 208;

type Props = {
  open: boolean;
  onClose: () => void;
  anchorRef: RefObject<HTMLElement | null>;
  children: ReactNode;
};

export function PrefSelectMenu({ open, onClose, anchorRef, children }: Props) {
  const [style, setStyle] = useState<CSSProperties | null>(null);

  useLayoutEffect(() => {
    if (!open || !anchorRef.current) {
      setStyle(null);
      return;
    }

    function position() {
      const node = anchorRef.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const left = Math.max(8, Math.min(rect.right - MENU_WIDTH, window.innerWidth - MENU_WIDTH - 8));
      setStyle({
        position: "fixed",
        top: rect.bottom + 4,
        left,
        width: MENU_WIDTH,
        zIndex: 280,
      });
    }

    position();
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    return () => {
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
    };
  }, [open, anchorRef]);

  if (!open || !style || typeof document === "undefined") return null;

  return createPortal(
    <>
      <button
        type="button"
        className="fixed inset-0 z-[270] cursor-default bg-transparent"
        aria-label="Close"
        onClick={onClose}
      />
      <ul
        style={style}
        className="max-h-64 overflow-auto border border-stone-200 bg-parchment py-1 shadow-lg"
        role="listbox"
      >
        {children}
      </ul>
    </>,
    document.body,
  );
}