export type AdminDurationBucket = "half" | "full";

export const ADMIN_DURATION_OPTIONS: {
  value: AdminDurationBucket;
  label: string;
  defaultLabel: string;
}[] = [
  { value: "half", label: "Half day", defaultLabel: "4–5 hours" },
  { value: "full", label: "Full day", defaultLabel: "7–8 hours" },
];

export function defaultDurationLabelForBucket(bucket: AdminDurationBucket): string {
  return ADMIN_DURATION_OPTIONS.find((o) => o.value === bucket)?.defaultLabel ?? "4–5 hours";
}

export function readDurationBucket(row: Record<string, string>): AdminDurationBucket {
  const raw = row.duration_bucket?.trim().toLowerCase();
  if (raw === "full" || raw === "long" || raw === "full_day") return "full";
  if (raw === "half" || raw === "short" || raw === "half_day") return "half";

  const label = `${row.duration_label ?? ""} ${row.duration ?? ""}`.toLowerCase();
  if (/full|7\s*[–-]\s*8|8\s*hour|sehari|seharian/.test(label)) return "full";
  if (/half|4\s*[–-]\s*5|setengah/.test(label)) return "half";

  const slug = row.slug?.toLowerCase() ?? "";
  if (slug.includes("full-day") || slug.includes("full_day") || slug.includes("-full")) return "full";
  if (slug.includes("half-day") || slug.includes("half_day") || slug.includes("-half")) return "half";

  return "half";
}