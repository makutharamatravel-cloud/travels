import type { MetadataRoute } from "next";
import { defaultLocale } from "@/i18n/config";
import { siteOrigin } from "@/lib/site-url";
import { getCharacters } from "@/lib/sheets/characters";
import { getHomeDestinations } from "@/lib/sheets/destinations";
import { getInspirationPageCopy } from "@/lib/sheets/inspiration";
import { getPackages } from "@/lib/sheets/packages";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const STATIC_PATHS = [
  "/",
  "/about",
  "/contact",
  "/journeys",
  "/destination",
  "/inspiration",
  "/wayang",
  "/car-rental",
  "/feedback",
] as const;

function priorityFor(path: string): number {
  if (path === "/") return 1;
  if (path.split("/").length === 2) return 0.8;
  return 0.6;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = siteOrigin();

  const [packages, destinations, inspiration, characters] = await Promise.all([
    getPackages(defaultLocale).catch(() => []),
    getHomeDestinations(defaultLocale).catch(() => []),
    getInspirationPageCopy(defaultLocale).catch(() => null),
    getCharacters(defaultLocale).catch(() => []),
  ]);

  const paths = new Set<string>(STATIC_PATHS);

  for (const pkg of packages) {
    if (SLUG.test(pkg.slug)) paths.add(`/journeys/${pkg.slug}`);
  }
  for (const destination of destinations) {
    if (destination.available && SLUG.test(destination.slug)) {
      paths.add(`/destination/${destination.slug}`);
    }
  }
  for (const post of inspiration?.posts ?? []) {
    if (SLUG.test(post.slug)) paths.add(`/inspiration/${post.slug}`);
  }
  for (const character of characters) {
    if (SLUG.test(character.slug)) paths.add(`/wayang/${character.slug}`);
  }

  return [...paths].map((path) => ({
    url: path === "/" ? origin : `${origin}${path}`,
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: priorityFor(path),
  }));
}
