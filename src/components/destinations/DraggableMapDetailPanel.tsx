"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { HomeDestination } from "@/lib/destinations/types";

type PanelPos = { left: number; top: number };

function clamp(n: number, min: number, max: number) {
  return Math.min(Math.max(n, min), max);
}

type Props = {
  active: HomeDestination;
  labels: {
    soonLabel: string;
    availableLabel: string;
    selectDestination: string;
  };
  containerRef: React.RefObject<HTMLDivElement | null>;
};

export function DraggableMapDetailPanel({ active, labels, containerRef }: Props) {
  const panelRef = useRef<HTMLElement>(null);
  const [panelPos, setPanelPos] = useState<PanelPos | null>(null);
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; originLeft: number; originTop: number } | null>(
    null,
  );

  const snapToPixels = useCallback(() => {
    const panel = panelRef.current;
    const container = containerRef.current;
    if (!panel || !container) return null;
    const panelRect = panel.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    return {
      left: panelRect.left - containerRect.left,
      top: panelRect.top - containerRect.top,
    };
  }, [containerRef]);

  const onHandlePointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const container = containerRef.current;
    const panel = panelRef.current;
    if (!container || !panel) return;

    const snapped = panelPos ?? snapToPixels();
    if (!snapped) return;
    setPanelPos(snapped);

    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originLeft: snapped.left,
      originTop: snapped.top,
    };
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onHandlePointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    const container = containerRef.current;
    const panel = panelRef.current;
    if (!drag || !container || !panel || !dragging) return;

    const containerRect = container.getBoundingClientRect();
    const panelRect = panel.getBoundingClientRect();
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const maxLeft = Math.max(0, containerRect.width - panelRect.width);
    const maxTop = Math.max(0, containerRect.height - panelRect.height);

    setPanelPos({
      left: clamp(drag.originLeft + dx, 0, maxLeft),
      top: clamp(drag.originTop + dy, 0, maxTop),
    });
  };

  const endDrag = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
    setDragging(false);
  };

  const positioned = panelPos !== null;

  return (
    <aside
      ref={panelRef}
      style={
        positioned
          ? {
              left: panelPos.left,
              top: panelPos.top,
              right: "auto",
              bottom: "auto",
            }
          : undefined
      }
      className={`pointer-events-auto z-10 w-full max-w-md ${
        positioned
          ? "absolute"
          : "relative mt-4 sm:absolute sm:bottom-5 sm:right-5 sm:mt-0 sm:max-w-sm lg:max-w-md"
      } ${dragging ? "select-none" : ""}`}
      aria-live="polite"
    >
      <div
        className={`overflow-hidden rounded-xl border border-stone-200/90 bg-white/95 shadow-lg backdrop-blur-md sm:rounded-2xl ${
          dragging ? "ring-2 ring-gold/40" : ""
        }`}
      >
        <button
          type="button"
          onPointerDown={onHandlePointerDown}
          onPointerMove={onHandlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className="flex w-full touch-none cursor-grab items-center justify-center gap-2 border-b border-stone-200/80 bg-stone-50/90 py-1.5 font-sans text-[9px] font-semibold tracking-[0.2em] text-charcoal/50 uppercase active:cursor-grabbing sm:py-2"
          aria-label="Geser kartu destinasi"
          title="Geser kartu — drag to move"
        >
          <span className="inline-flex gap-0.5" aria-hidden>
            <span className="h-1 w-1 rounded-full bg-charcoal/35" />
            <span className="h-1 w-1 rounded-full bg-charcoal/35" />
            <span className="h-1 w-1 rounded-full bg-charcoal/35" />
          </span>
          Geser kartu
          <span className="inline-flex gap-0.5" aria-hidden>
            <span className="h-1 w-1 rounded-full bg-charcoal/35" />
            <span className="h-1 w-1 rounded-full bg-charcoal/35" />
            <span className="h-1 w-1 rounded-full bg-charcoal/35" />
          </span>
        </button>

        <div className="flex flex-col sm:flex-row">
          <div className="relative aspect-[16/9] w-full shrink-0 bg-stone-200 sm:aspect-auto sm:w-28 sm:self-stretch md:w-36">
            {active.image ? (
              <Image
                src={active.image}
                alt=""
                fill
                className="object-cover pointer-events-none"
                sizes="(max-width: 640px) 100vw, 144px"
                unoptimized={active.image.startsWith("http")}
                draggable={false}
              />
            ) : (
              <span className="flex h-full min-h-[120px] items-center justify-center font-display text-lg text-charcoal/40 sm:min-h-0">
                {active.name}
              </span>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-charcoal/40 via-transparent to-transparent sm:bg-gradient-to-r" />
            <div className="pointer-events-none absolute bottom-2 left-3 sm:hidden">
              <h3 className="font-display text-2xl text-parchment shadow-sm">{active.name}</h3>
            </div>
          </div>
          <div className="flex flex-1 flex-col p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="hidden font-display text-xl text-charcoal sm:block md:text-2xl">{active.name}</h3>
              <span
                className={`rounded-md px-2 py-0.5 font-sans text-[9px] font-bold tracking-[0.12em] uppercase ${
                  active.available ? "bg-gold text-charcoal" : "bg-charcoal/85 text-parchment"
                }`}
              >
                {active.available ? labels.availableLabel : labels.soonLabel}
              </span>
            </div>
            <p className="mt-1 font-sans text-[10px] font-medium tracking-[0.18em] text-gold uppercase">
              {labels.selectDestination}
            </p>
            <p className="mt-2 line-clamp-3 font-sans text-sm leading-relaxed text-charcoal/75 sm:line-clamp-4">
              {active.body}
            </p>
            {active.available ? (
              <Link
                href={active.href}
                className="mt-4 inline-flex w-fit items-center gap-2 bg-charcoal px-5 py-2.5 font-sans text-[10px] font-bold tracking-[0.14em] text-parchment uppercase transition hover:bg-charcoal/90"
              >
                {active.cta} →
              </Link>
            ) : (
              <Link
                href="/contact"
                className="mt-4 inline-flex w-fit border border-charcoal/30 px-5 py-2.5 font-sans text-[10px] font-semibold tracking-[0.12em] text-charcoal uppercase hover:border-charcoal"
              >
                {labels.soonLabel}
              </Link>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}