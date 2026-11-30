export type RentalCity = "jakarta" | "tangerang" | "south-tangerang" | "airport";

export type RentalVehicle = {
  slug: string;
  name: string;
  typeEn: string;
  typeId: string;
  seats: number;
  bags: number;
  usdPerDay: number;
  /** How many of this model can be out on the same day. */
  fleetSize: number;
  image: string;
};

export const RENTAL_CITIES: RentalCity[] = ["jakarta", "tangerang", "south-tangerang", "airport"];

/** With-driver daily rates. Charged in USD through the existing checkout. */
export const RENTAL_VEHICLES: RentalVehicle[] = [
  {
    slug: "avanza",
    name: "Toyota Avanza",
    typeEn: "Mini MPV",
    typeId: "MPV kecil",
    seats: 6,
    bags: 2,
    usdPerDay: 22,
    fleetSize: 2,
    image: "/car-rental/avanza.jpg",
  },
  {
    slug: "ertiga",
    name: "Suzuki Ertiga",
    typeEn: "Mini MPV",
    typeId: "MPV kecil",
    seats: 6,
    bags: 2,
    usdPerDay: 24,
    fleetSize: 2,
    image: "/car-rental/ertiga.jpg",
  },
  {
    slug: "innova",
    name: "Toyota Innova",
    typeEn: "Compact MPV",
    typeId: "MPV",
    seats: 6,
    bags: 3,
    usdPerDay: 36,
    fleetSize: 2,
    image: "/car-rental/innova.jpg",
  },
  {
    slug: "fortuner",
    name: "Toyota Fortuner",
    typeEn: "SUV",
    typeId: "SUV",
    seats: 6,
    bags: 3,
    usdPerDay: 48,
    fleetSize: 1,
    image: "/car-rental/fortuner.jpg",
  },
  {
    slug: "alphard",
    name: "Toyota Alphard",
    typeEn: "Minivan",
    typeId: "Minivan",
    seats: 6,
    bags: 4,
    usdPerDay: 72,
    fleetSize: 1,
    image: "/car-rental/alphard.jpg",
  },
  {
    slug: "hiace",
    name: "Toyota Hiace",
    typeEn: "Minibus",
    typeId: "Minibus",
    seats: 12,
    bags: 6,
    usdPerDay: 78,
    fleetSize: 1,
    image: "/car-rental/hiace.jpg",
  },
];

export function rentalPackageSlug(vehicleSlug: string): string {
  return `car:${vehicleSlug}`;
}

export function vehicleFromPackageSlug(packageSlug: string): RentalVehicle | null {
  if (!packageSlug.startsWith("car:")) return null;
  return RENTAL_VEHICLES.find((v) => v.slug === packageSlug.slice(4)) ?? null;
}

export function getRentalVehicle(slug: string): RentalVehicle | null {
  return RENTAL_VEHICLES.find((v) => v.slug === slug) ?? null;
}

export function isRentalCity(value: string): value is RentalCity {
  return (RENTAL_CITIES as string[]).includes(value);
}

/** Inclusive day count. Same start and end = 1 rental day (until 23:59). */
export function rentalDayCount(startDate: string, endDate: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) return null;
  const start = Date.parse(`${startDate}T12:00:00`);
  const end = Date.parse(`${endDate}T12:00:00`);
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return null;
  const days = Math.round((end - start) / 86_400_000) + 1;
  if (days < 1 || days > 14) return null;
  return days;
}

export function eachRentalDate(startDate: string, days: number): string[] {
  const start = new Date(`${startDate}T12:00:00`);
  const out: string[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    out.push(`${y}-${m}-${day}`);
  }
  return out;
}
