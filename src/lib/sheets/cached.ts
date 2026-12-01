import "server-only";

import { cache } from "react";
import { readSheetTabCached } from "@/lib/sheets/sheet-store-cache";

/** One logical read per tab per HTTP request; backed by short TTL store cache. */
export const getCachedSheetValues = cache((tab: string) => readSheetTabCached(tab));