import type { HomeDestination } from "@/lib/destinations/types";
import type { TourPackage } from "@/lib/sheets/packages";

export type DestinationTourCounts = {
  total: number;
  dayTrip: number;
  multiDay: number;
};

function matchesDestination(pkg: TourPackage, dest: HomeDestination): boolean {
  const name = dest.name.toLowerCase();
  const slug = dest.slug.toLowerCase();
  const loc = pkg.location.toLowerCase();
  if (loc.includes(name) || loc.includes(slug)) return true;
  if (pkg.name.toLowerCase().includes(name) || pkg.slug.toLowerCase().includes(slug)) return true;
  return false;
}

export function countToursForDestination(
  packages: TourPackage[],
  destination: HomeDestination,
): DestinationTourCounts {
  const list = packages.filter((p) => matchesDestination(p, destination));
  return {
    total: list.length,
    dayTrip: list.filter((p) => p.dayType === "day_trip").length,
    multiDay: list.filter((p) => p.dayType === "multi_day").length,
  };
}

export function countToursBySlug(
  packages: TourPackage[],
  destinations: HomeDestination[],
): Record<string, DestinationTourCounts> {
  return Object.fromEntries(
    destinations.map((d) => [d.slug, countToursForDestination(packages, d)]),
  );
}