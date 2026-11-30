"use client";

import { useMemo, useRef, useState } from "react";
import { DraggableMapDetailPanel } from "@/components/destinations/DraggableMapDetailPanel";
import type { HomeDestination } from "@/lib/destinations/types";
import {
  INDONESIA_MAP_VIEWBOX,
  IndonesiaMapBase,
} from "@/components/destinations/IndonesiaMapIllustration";

type Labels = {
  soonLabel: string;
  availableLabel: string;
  mapHint: string;
  selectDestination: string;
};

export function JavaDestinationMap({
  destinations,
  labels,
}: {
  destinations: HomeDestination[];
  labels: Labels;
}) {
  const mapStageRef = useRef<HTMLDivElement>(null);
  const firstAvailable = destinations.find((d) => d.available) ?? destinations[0];
  const [selected, setSelected] = useState(firstAvailable?.slug ?? "");

  const active = useMemo(
    () => destinations.find((d) => d.slug === selected) ?? destinations[0],
    [destinations, selected],
  );

  if (!active) return null;

  return (
    <div className="mt-10">
      <div className="relative overflow-hidden rounded-2xl border-2 border-stone-200/90 bg-gradient-to-br from-stone-100 via-parchment to-stone-50 shadow-[0_12px_40px_-20px_rgba(44,40,36,0.35)] sm:rounded-3xl">
        <div className="border-b border-stone-200/60 px-4 py-3 sm:px-6 sm:py-4">
          <p className="font-sans text-[10px] font-semibold tracking-[0.28em] text-charcoal/45 uppercase">
            {labels.mapHint}
          </p>
        </div>

        <div className="relative px-2 pb-4 pt-2 sm:px-4 sm:pb-6 sm:pt-4 lg:px-6 lg:pb-8">
          <div
            ref={mapStageRef}
            className="relative mx-auto w-full min-h-[200px] sm:min-h-[260px] lg:min-h-[320px] xl:min-h-[380px]"
          >
            <svg
              viewBox={`${INDONESIA_MAP_VIEWBOX.x} ${INDONESIA_MAP_VIEWBOX.y} ${INDONESIA_MAP_VIEWBOX.w} ${INDONESIA_MAP_VIEWBOX.h}`}
              className="h-auto w-full touch-manipulation drop-shadow-sm"
              role="application"
              aria-label={labels.mapHint}
            >
              <IndonesiaMapBase />

              <g pointerEvents="none">
                {destinations
                  .filter((d) => d.slug !== "jakarta")
                  .map((d) => {
                    const j = destinations.find((x) => x.slug === "jakarta");
                    if (!j) return null;
                    const { x: vbX, y: vbY, w, h } = INDONESIA_MAP_VIEWBOX;
                    const x1 = vbX + (j.mapX / 100) * w;
                    const y1 = vbY + (j.mapY / 100) * h;
                    const x2 = vbX + (d.mapX / 100) * w;
                    const y2 = vbY + (d.mapY / 100) * h;
                    return (
                      <path
                        key={`route-${d.slug}`}
                        d={`M ${x1} ${y1} Q ${(x1 + x2) / 2} ${(y1 + y2) / 2 - 22} ${x2} ${y2}`}
                        fill="none"
                        stroke="#c9a24e"
                        strokeWidth="1.5"
                        strokeDasharray="6 5"
                        strokeOpacity={selected === d.slug ? 0.75 : 0.3}
                      />
                    );
                  })}
              </g>

              {destinations.map((d) => {
                const isSelected = d.slug === selected;
                const { x: vbX, y: vbY, w, h } = INDONESIA_MAP_VIEWBOX;
                const cx = vbX + (d.mapX / 100) * w;
                const cy = vbY + (d.mapY / 100) * h;
                const fill = d.available ? "#c9a24e" : "#c8c4bc";
                const stroke = d.available ? "#2c2824" : "#78716c";
                const label = `${d.name}${d.available ? "" : `, ${labels.soonLabel}`}`;

                return (
                  <g
                    key={d.slug}
                    role="button"
                    tabIndex={0}
                    aria-label={label}
                    aria-pressed={isSelected}
                    className="cursor-pointer outline-none"
                    onClick={() => setSelected(d.slug)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelected(d.slug);
                      }
                    }}
                  >
                    <circle cx={cx} cy={cy} r={32} fill="transparent" />
                    {isSelected ? (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={20}
                        fill="#c9a24e"
                        fillOpacity={0.28}
                        pointerEvents="none"
                      />
                    ) : null}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isSelected ? 11 : 9}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={2}
                      pointerEvents="none"
                    />
                    {isSelected ? (
                      <g pointerEvents="none">
                        <rect
                          x={cx - 56}
                          y={cy + 16}
                          width={112}
                          height={24}
                          rx={4}
                          fill="#2c2824"
                        />
                        <text
                          x={cx}
                          y={cy + 32}
                          textAnchor="middle"
                          fill="#f5f0e6"
                          fontSize="11"
                          fontWeight="600"
                          letterSpacing="0.08em"
                        >
                          {d.name.toUpperCase()}
                        </text>
                      </g>
                    ) : null}
                  </g>
                );
              })}
            </svg>

            <DraggableMapDetailPanel
              active={active}
              labels={{
                soonLabel: labels.soonLabel,
                availableLabel: labels.availableLabel,
                selectDestination: labels.selectDestination,
              }}
              containerRef={mapStageRef}
            />
          </div>

          <div className="mt-2 flex flex-col items-center gap-2 sm:mt-4 sm:flex-row sm:justify-between sm:px-2">
            <p className="text-center text-[9px] text-charcoal/40 sm:text-left">
              Peta batas provinsi (sumber:{" "}
              <a
                href="https://github.com/ammap/svg-maps"
                className="underline decoration-stone-300 hover:text-charcoal"
                target="_blank"
                rel="noopener noreferrer"
              >
                svg-maps
              </a>
              , CC BY 4.0)
            </p>
            <div className="flex flex-wrap justify-center gap-4 text-[10px] text-charcoal/55">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full border border-gold bg-gold" />
                {labels.availableLabel}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full border border-stone-400 bg-stone-300" />
                {labels.soonLabel}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}