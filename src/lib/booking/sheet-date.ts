/** Google Sheets often returns dates as D/M/YYYY or a serial number. Booking compares ISO dates. */
export function sheetDateIso(value: unknown): string {
  if (typeof value === "number" && value > 20_000 && value < 80_000) {
    const ms = Date.UTC(1899, 11, 30) + Math.round(value) * 86_400_000;
    return new Date(ms).toISOString().slice(0, 10);
  }
  const raw = String(value ?? "").trim().replace(/^'/, "");
  if (!raw) return "";
  if (/^\d{5,6}(?:\.0+)?$/.test(raw)) {
    return sheetDateIso(Number(raw));
  }
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const slash = /^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/.exec(raw);
  if (!slash) return raw;
  const first = Number(slash[1]);
  const second = Number(slash[2]);
  const year = slash[3];
  const day = first > 12 ? first : second > 12 ? second : first;
  const month = first > 12 ? second : second > 12 ? first : second;
  if (month < 1 || month > 12 || day < 1 || day > 31) return raw;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
