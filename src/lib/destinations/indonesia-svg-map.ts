import indonesiaMap from "@svg-maps/indonesia";

/** Official @svg-maps/indonesia view box (province boundaries). */
export const INDONESIA_MAP_VIEWBOX = (() => {
  const [x, y, w, h] = indonesiaMap.viewBox.split(/\s+/).map(Number);
  return { x, y, w, h };
})();

export const INDONESIA_MAP_LOCATIONS = indonesiaMap.locations;

/** Provinsi di jalur operasi Makutharama — sedikit lebih menonjol di peta. */
export const JAVA_HIGHLIGHT_IDS = new Set([
  "id-jb",
  "id-jk",
  "id-jt",
  "id-yo",
  "id-ji",
  "id-bt",
  "id-ba",
]);

/** Koordinat marker dalam ruang viewBox peta (bukan persen). */
export const DESTINATION_MAP_COORDS: Record<string, { x: number; y: number }> = {
  jakarta: { x: 198, y: 248 },
  bandung: { x: 228, y: 258 },
  yogyakarta: { x: 272, y: 272 },
  bromo: { x: 368, y: 262 },
};

export function mapCoordForSlug(slug: string): { x: number; y: number } {
  const { x, y, w, h } = INDONESIA_MAP_VIEWBOX;
  const fallback = { x: x + w * 0.4, y: y + h * 0.55 };
  const c = DESTINATION_MAP_COORDS[slug];
  if (!c) return fallback;
  return c;
}

/** Legacy % for Sheet `map_x` / `map_y` (admin) → coords. */
export function percentToMapCoord(mapX: number, mapY: number): { x: number; y: number } {
  const { x, y, w, h } = INDONESIA_MAP_VIEWBOX;
  return { x: x + (mapX / 100) * w, y: y + (mapY / 100) * h };
}

export function mapCoordToPercent(cx: number, cy: number): { mapX: number; mapY: number } {
  const { x, y, w, h } = INDONESIA_MAP_VIEWBOX;
  return {
    mapX: Math.min(100, Math.max(0, ((cx - x) / w) * 100)),
    mapY: Math.min(100, Math.max(0, ((cy - y) / h) * 100)),
  };
}