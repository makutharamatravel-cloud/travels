/** Keys whose values are pipe-separated lists — when the Sheet has duplicate rows, keep the richest list. */
const PIPE_LIST_KEYS = new Set([
  "locales_enabled",
  "locales_order",
  "currencies_enabled",
  "currencies_order",
]);

function pipeCount(value: string): number {
  return value
    .split("|")
    .map((s) => s.trim())
    .filter(Boolean).length;
}

function putSetting(map: Map<string, string>, key: string, value: string): void {
  if (PIPE_LIST_KEYS.has(key)) {
    const prev = map.get(key);
    if (prev !== undefined && pipeCount(prev) > pipeCount(value)) return;
  }
  map.set(key, value);
}

export function settingsMapFromRows(raw: string[][]): Map<string, string> {
  const map = new Map<string, string>();
  for (const row of raw.slice(1)) {
    const key = String(row[0] ?? "").trim().toLowerCase();
    if (!key) continue;
    putSetting(map, key, String(row[1] ?? "").trim());
  }
  return map;
}