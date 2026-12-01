import { normalizeStartTime } from "@/lib/booking/time-slots";

export type ParsedTourBookingQuery = {
  packageSlug: string;
  date: string;
  adults: number;
  children: number;
  guests: number;
  transport: "shared" | "vip";
  startTime: string;
};

export function parseTourBookingQuery(input: {
  package?: string;
  date?: string;
  guests?: string;
  adults?: string;
  children?: string;
  transport?: string;
  time?: string;
}): ParsedTourBookingQuery | null {
  const packageSlug = input.package?.trim();
  const date = input.date?.trim();
  if (!packageSlug || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;

  const parsedAdults = Number.parseInt(input.adults ?? "", 10);
  const parsedChildren = Number.parseInt(input.children ?? "", 10);
  const parsedGuests = Number.parseInt(input.guests ?? "", 10);

  let adults: number;
  let children: number;
  if (Number.isFinite(parsedAdults) && parsedAdults > 0) {
    adults = parsedAdults;
    children = Number.isFinite(parsedChildren) && parsedChildren >= 0 ? parsedChildren : 0;
  } else if (Number.isFinite(parsedGuests) && parsedGuests > 0) {
    adults = parsedGuests;
    children = 0;
  } else {
    adults = 2;
    children = 0;
  }

  const transport = input.transport === "vip" ? "vip" : "shared";
  const startTime = normalizeStartTime(input.time);

  return {
    packageSlug,
    date,
    adults,
    children,
    guests: adults + children,
    transport,
    startTime,
  };
}