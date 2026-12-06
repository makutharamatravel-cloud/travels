type CalendarDeparture = { time: string; remaining: number; booked?: boolean };

export type CalendarMonthDay = {
  date: string;
  configured?: boolean;
  capacity: number;
  used: number;
  remaining: number;
  departures?: CalendarDeparture[];
};

const inflight = new Map<string, Promise<CalendarMonthDay[]>>();
const settled = new Map<string, { at: number; days: CalendarMonthDay[] }>();

const CACHE_MS = 45_000;

function cacheKey(packageSlug: string, transport: string, month: string): string {
  return `${packageSlug}|${transport}|${month}`;
}

/** One in-flight request per package/transport/month (sidebar + mobile calendar share this). */
export function fetchCalendarMonth(
  packageSlug: string,
  transport: "shared" | "vip",
  month: string,
): Promise<CalendarMonthDay[]> {
  const key = cacheKey(packageSlug, transport, month);
  const hit = settled.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) {
    return Promise.resolve(hit.days);
  }

  let pending = inflight.get(key);
  if (!pending) {
    pending = (async () => {
      const q = new URLSearchParams({ package: packageSlug, transport, month });
      const res = await fetch(`/api/booking/availability-calendar?${q}`, { cache: "no-store" });
      const data = (await res.json()) as { ok: boolean; error?: string; days?: CalendarMonthDay[] };
      if (!res.ok || !data.ok || !data.days) {
        throw new Error(data.error ?? "Calendar load failed");
      }
      settled.set(key, { at: Date.now(), days: data.days });
      return data.days;
    })().finally(() => {
      inflight.delete(key);
    });
    inflight.set(key, pending);
  }

  return pending;
}

export function clearCalendarMonthCache(
  packageSlug: string,
  transport: string,
  month: string,
): void {
  settled.delete(cacheKey(packageSlug, transport, month));
}