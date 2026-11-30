"use client";

import { useCallback, useRef } from "react";
import { mapCoordToPercent, percentToMapCoord } from "@/lib/destinations/indonesia-svg-map";
import { INDONESIA_MAP_VIEWBOX, IndonesiaMapBase } from "@/components/destinations/IndonesiaMapIllustration";
import { parseDecimalInput } from "@/lib/parse-decimal-input";

type Props = {
  mapX: number;
  mapY: number;
  disabled?: boolean;
  onChange: (mapX: number, mapY: number) => void;
};

function clampPct(n: number) {
  return Math.min(100, Math.max(0, Math.round(n * 10) / 10));
}

function clientToSvgPoint(svg: SVGSVGElement, clientX: number, clientY: number): { x: number; y: number } {
  const ctm = svg.getScreenCTM();
  if (ctm) {
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const loc = pt.matrixTransform(ctm.inverse());
    return { x: loc.x, y: loc.y };
  }
  const rect = svg.getBoundingClientRect();
  const vb = INDONESIA_MAP_VIEWBOX;
  if (rect.width <= 0 || rect.height <= 0) return { x: vb.x, y: vb.y };
  return {
    x: vb.x + ((clientX - rect.left) / rect.width) * vb.w,
    y: vb.y + ((clientY - rect.top) / rect.height) * vb.h,
  };
}

export function DestinationMapPinPicker({ mapX, mapY, disabled, onChange }: Props) {
  const { x: vbX, y: vbY, w, h } = INDONESIA_MAP_VIEWBOX;
  const pin = percentToMapCoord(mapX, mapY);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);

  const applyClientPoint = useCallback(
    (clientX: number, clientY: number) => {
      const svg = svgRef.current;
      if (!svg || disabled) return;
      const loc = clientToSvgPoint(svg, clientX, clientY);
      const pct = mapCoordToPercent(loc.x, loc.y);
      onChange(clampPct(pct.mapX), clampPct(pct.mapY));
    },
    [disabled, onChange],
  );

  return (
    <div className="space-y-3">
      <p className="text-[11px] leading-relaxed text-charcoal/55">
        Klik pada peta untuk menempelkan penanda, atau tarik penanda emas. Koordinat = % area peta (presisi Papua, Jawa,
        dll.).
      </p>
      <div className="overflow-hidden rounded-lg border border-stone-200 bg-stone-100/80 p-2">
        <svg
          ref={svgRef}
          viewBox={`${INDONESIA_MAP_VIEWBOX.x} ${INDONESIA_MAP_VIEWBOX.y} ${INDONESIA_MAP_VIEWBOX.w} ${INDONESIA_MAP_VIEWBOX.h}`}
          className={`h-auto w-full touch-none ${disabled ? "opacity-60" : "cursor-crosshair"}`}
          role="img"
          aria-label="Pilih posisi penanda di peta Indonesia"
          onPointerDown={(e) => {
            if (disabled || e.button !== 0) return;
            if ((e.target as Element).closest("[data-map-pin]")) return;
            applyClientPoint(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!dragging.current || disabled) return;
            applyClientPoint(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            dragging.current = false;
          }}
          onPointerLeave={() => {
            dragging.current = false;
          }}
        >
          <IndonesiaMapBase />
          <g
            data-map-pin
            className={disabled ? "" : "cursor-grab active:cursor-grabbing"}
            onPointerDown={(e) => {
              if (disabled || e.button !== 0) return;
              e.stopPropagation();
              dragging.current = true;
              (e.currentTarget as Element).setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!dragging.current || disabled) return;
              e.stopPropagation();
              applyClientPoint(e.clientX, e.clientY);
            }}
            onPointerUp={(e) => {
              dragging.current = false;
              if ((e.currentTarget as Element).hasPointerCapture(e.pointerId)) {
                (e.currentTarget as Element).releasePointerCapture(e.pointerId);
              }
            }}
          >
            <circle cx={pin.x} cy={pin.y} r={16} fill="#c9a24e" fillOpacity={0.35} />
            <circle cx={pin.x} cy={pin.y} r={9} fill="#c9a24e" stroke="#2c2824" strokeWidth={2} />
          </g>
        </svg>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="text-xs text-charcoal/55">map_x (%)</span>
          <input
            type="text"
            inputMode="decimal"
            disabled={disabled}
            className="input-admin mt-1 w-full"
            value={mapX}
            onChange={(e) => onChange(clampPct(parseDecimalInput(e.target.value)), mapY)}
          />
        </label>
        <label className="block text-sm">
          <span className="text-xs text-charcoal/55">map_y (%)</span>
          <input
            type="text"
            inputMode="decimal"
            disabled={disabled}
            className="input-admin mt-1 w-full"
            value={mapY}
            onChange={(e) => onChange(mapX, clampPct(parseDecimalInput(e.target.value)))}
          />
        </label>
      </div>
      <p className="font-mono text-[10px] text-charcoal/40">
        viewBox {vbX} {vbY} {w}×{h} — pin @ ({pin.x.toFixed(1)}, {pin.y.toFixed(1)})
      </p>
    </div>
  );
}