import "server-only";

import { connection } from "next/server";
import { getSheetValues } from "@/lib/sheets/append";

const DEFAULT_TTL_MS =
  Number(process.env.SHEETS_READ_CACHE_MS) ||
  (process.env.NODE_ENV === "development" ? 180_000 : 45_000);

type CacheCell = { expiresAt: number; rows: string[][] };

type SheetStore = {
  memory: Map<string, CacheCell>;
  inflight: Map<string, Promise<string[][]>>;
  generation: Map<string, number>;
};

function sheetStore(): SheetStore {
  const g = globalThis as typeof globalThis & { __laoraSheetStore?: SheetStore };
  if (!g.__laoraSheetStore) {
    g.__laoraSheetStore = {
      memory: new Map(),
      inflight: new Map(),
      generation: new Map(),
    };
  }
  return g.__laoraSheetStore;
}

/** Cross-request read cache — cuts Google Sheets quota during dev / burst traffic. */
export async function readSheetTabCached(tab: string): Promise<string[][]> {
  await connection();
  const { memory, inflight, generation } = sheetStore();
  const now = Date.now();
  const hit = memory.get(tab);
  if (hit && hit.expiresAt > now) {
    return hit.rows;
  }

  const gen = generation.get(tab) ?? 0;
  let pending = inflight.get(tab);
  if (!pending) {
    pending = getSheetValues(tab)
      .then((rows) => {
        if ((generation.get(tab) ?? 0) === gen) {
          memory.set(tab, { expiresAt: Date.now() + DEFAULT_TTL_MS, rows });
        }
        return rows;
      })
      .finally(() => {
        if (inflight.get(tab) === pending) inflight.delete(tab);
      });
    inflight.set(tab, pending);
  }

  return pending;
}

export function bustSheetTabCache(...tabs: string[]): void {
  const { memory, inflight, generation } = sheetStore();
  const names = tabs.length > 0 ? tabs : [...memory.keys()];
  for (const tab of names) {
    memory.delete(tab);
    inflight.delete(tab);
    generation.set(tab, (generation.get(tab) ?? 0) + 1);
  }
}