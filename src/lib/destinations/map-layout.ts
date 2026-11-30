import { INDONESIA_MAP_VIEWBOX, mapCoordForSlug } from "@/lib/destinations/indonesia-svg-map";

/** Pin position as % inside the map viewBox (for Sheet overrides & legacy fields). */
export function mapPositionForSlug(slug: string): { x: number; y: number } {
  const c = mapCoordForSlug(slug);
  const { x, y, w, h } = INDONESIA_MAP_VIEWBOX;
  return {
    x: ((c.x - x) / w) * 100,
    y: ((c.y - y) / h) * 100,
  };
}