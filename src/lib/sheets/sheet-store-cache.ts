import "server-only";

import { connection } from "next/server";
import { getSheetValues } from "@/lib/sheets/append";

const DEFAULT_TTL_MS =
  Number(process.env.SHEETS_READ_CACHE_MS) ||
  (process.env.NODE_ENV === "development" ? 180_000 : 45_000);

type CacheCell = { expiresAt: number; rows: string[][] };

const memory = new Map<string, CacheCell>();
const inflight = new Map<string, Promise<string[][]>>();

/** Cross-request read cache — cuts Google Sheets quota during dev / burst traffic. */
export async function readSheetTabCached(tab: string): Promise<string[][]> {
  await connection();
  const now = Date.now();
  const hit = memory.get(tab);
  if (hit && hit.expiresAt > now) {
    return hit.rows;
  }

  let pending = inflight.get(tab);
  if (!pending) {
    pending = getSheetValues(tab)
      .then((rows) => {
        memory.set(tab, { expiresAt: Date.now() + DEFAULT_TTL_MS, rows });
        return rows;
      })
      .finally(() => {
        inflight.delete(tab);
      });
    inflight.set(tab, pending);
  }

  return pending;
}

export function bustSheetTabCache(...tabs: string[]): void {
  if (tabs.length === 0) {
    memory.clear();
    inflight.clear();
    return;
  }
  for (const tab of tabs) {
    memory.delete(tab);
    inflight.delete(tab);
  }
}