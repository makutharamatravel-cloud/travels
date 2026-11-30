import {
  INDONESIA_MAP_LOCATIONS,
  INDONESIA_MAP_VIEWBOX,
  JAVA_HIGHLIGHT_IDS,
} from "@/lib/destinations/indonesia-svg-map";

export { INDONESIA_MAP_VIEWBOX } from "@/lib/destinations/indonesia-svg-map";

export function IndonesiaMapBase() {
  const { x, y, w, h } = INDONESIA_MAP_VIEWBOX;

  return (
    <>
      <defs>
        <linearGradient id="indo-ocean" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#e4dfd6" />
          <stop offset="100%" stopColor="#d8d0c4" />
        </linearGradient>
        <linearGradient id="indo-land" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#e8e0d2" />
          <stop offset="100%" stopColor="#cfc3ae" />
        </linearGradient>
        <linearGradient id="indo-java" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#dbc9a0" />
          <stop offset="100%" stopColor="#c9a24e" />
        </linearGradient>
      </defs>

      <rect x={x} y={y} width={w} height={h} fill="url(#indo-ocean)" pointerEvents="none" />

      {INDONESIA_MAP_LOCATIONS.map((loc: { id: string; path: string }) => {
        const java = JAVA_HIGHLIGHT_IDS.has(loc.id);
        return (
          <path
            key={loc.id}
            id={loc.id}
            d={loc.path}
            fill={java ? "url(#indo-java)" : "url(#indo-land)"}
            fillOpacity={java ? 0.95 : 0.92}
            stroke="#2c2824"
            strokeWidth={java ? 0.55 : 0.4}
            strokeLinejoin="round"
            strokeLinecap="round"
            pointerEvents="none"
          />
        );
      })}
    </>
  );
}

export function IndonesiaMapIllustration() {
  const { x, y, w, h } = INDONESIA_MAP_VIEWBOX;
  return (
    <svg viewBox={`${x} ${y} ${w} ${h}`} className="h-full w-full" aria-hidden>
      <IndonesiaMapBase />
    </svg>
  );
}