import type { CalendarMonthDay } from "@/lib/booking/calendar-month-client";

export type VisitorPanelSlot = {
  time: string;
  remaining: number;
  capacity: number;
  available: boolean;
  booked?: boolean;
};

type PanelResult = {
  days: CalendarMonthDay[];
  slots: VisitorPanelSlot[] | null;
};

const inflight = new Map<string, Promise<PanelResult>>();
const settled = new Map<string, { at: number; data: PanelResult }>();
const CACHE_MS = 60_000;

function panelKey(input: {
  packageSlug: string;
  transport: string;
  month: string;
  date: string;
  guests: number;
  bucket: string;
}): string {
  return [
    input.packageSlug,
    input.transport,
    input.month,
    input.date || "-",
    input.guests,
    input.bucket,
  ].join("|");
}

/** One network call for calendar month + optional pickup slots (deduped in-flight). */
export async function fetchVisitorBookingPanel(input: {
  packageSlug: string;
  transport: "shared" | "vip";
  month: string;
  date?: string;
  guests: number;
  bucket: string;
}): Promise<PanelResult> {
  const key = panelKey({ ...input, date: input.date ?? "" });
  const cached = settled.get(key);
  if (cached && Date.now() - cached.at < CACHE_MS) {
    return cached.data;
  }

  let pending = inflight.get(key);
  if (!pending) {
    pending = (async () => {
      const q = new URLSearchParams({
        package: input.packageSlug,
        transport: input.transport,
        month: input.month,
        guests: String(input.guests),
        bucket: input.bucket,
      });
      if (input.date) q.set("date", input.date);
      const res = await fetch(`/api/booking/visitor-panel?${q}`, { cache: "no-store" });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        days?: CalendarMonthDay[];
        slots?: VisitorPanelSlot[] | null;
      };
      if (!res.ok || !data.ok || !data.days) {
        throw new Error(data.error ?? "Booking panel failed");
      }
      const result: PanelResult = { days: data.days, slots: data.slots ?? null };
      settled.set(key, { at: Date.now(), data: result });
      return result;
    })().finally(() => {
      inflight.delete(key);
    });
    inflight.set(key, pending);
  }

  return pending;
}

export function clearVisitorPanelCache(): void {
  settled.clear();
}