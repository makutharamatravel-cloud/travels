import type { DurationBucket } from "@/lib/sheets/packages";

export type DepartureSlot = { time: string; hours: number };

/** How long a departure occupies a car and guide. */
export function slotsForBucket(bucket: DurationBucket): DepartureSlot[] {
  if (bucket === "full") {
    return [
      { time: "08:00", hours: 8 },
      { time: "09:00", hours: 8 },
    ];
  }
  if (bucket === "multi") return [{ time: "08:00", hours: 10 }];
  return [
    { time: "08:00", hours: 5 },
    { time: "09:00", hours: 5 },
    { time: "13:00", hours: 5 },
    { time: "14:00", hours: 5 },
  ];
}

export function isStartTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

/** "9:00" -> "09:00"; returns "" when not a valid clock time. */
export function normalizeStartTime(value: string | undefined | null): string {
  const trimmed = (value ?? "").trim();
  if (!trimmed) return "";
  const match = /^(\d{1,2}):(\d{2})$/.exec(trimmed);
  if (!match) return "";
  const hour = Number.parseInt(match[1], 10);
  const minute = Number.parseInt(match[2], 10);
  if (!Number.isFinite(hour) || !Number.isFinite(minute) || hour > 23 || minute > 59) return "";
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function minutesOf(time: string): number {
  const [h, m] = time.split(":");
  return Number(h) * 60 + Number(m);
}

export function rangesOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function readStartWindow(notes: string): { time: string; hours: number } | null {
  const match = /Start time:\s*([0-2]\d:[0-5]\d)(?:\s*\((\d+)h\))?/.exec(notes);
  if (!match || !isStartTime(match[1])) return null;
  const hours = Number.parseInt(match[2] ?? "8", 10);
  return { time: match[1], hours: Number.isFinite(hours) && hours > 0 ? hours : 8 };
}

export function withStartTime(notes: string | undefined, startTime: string, hours: number): string {
  const rest = (notes ?? "").replace(/Start time:\s*[0-2]\d:[0-5]\d(?:\s*\(\d+h\))?\s*/g, "").trim();
  const line = `Start time: ${startTime} (${hours}h)`;
  return rest ? `${line}\n${rest}` : line;
}
