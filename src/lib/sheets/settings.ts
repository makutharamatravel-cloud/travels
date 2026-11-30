import "server-only";

import { cache } from "react";
import { getCachedSheetValues } from "@/lib/sheets/cached";
import { settingsMapFromRows } from "@/lib/sheets/settings-map";

export const getSettingsMap = cache(async (): Promise<Map<string, string>> => {
  try {
    const raw = await getCachedSheetValues("settings");
    return settingsMapFromRows(raw);
  } catch (err) {
    if (process.env.NODE_ENV === "development") {
      console.warn("[sheets] settings unavailable, using defaults:", err);
    }
    return new Map();
  }
});

export async function getSetting(key: string, fallback = ""): Promise<string> {
  const map = await getSettingsMap();
  return map.get(key.toLowerCase()) ?? fallback;
}

export async function getNumberSetting(key: string, fallback: number): Promise<number> {
  const raw = await getSetting(key, String(fallback));
  const n = Number.parseFloat(raw);
  return Number.isFinite(n) ? n : fallback;
}