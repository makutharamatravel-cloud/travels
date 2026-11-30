import "server-only";

import { cache } from "react";
import { getSheetValues } from "@/lib/sheets/append";

/** One Google Sheets read per tab per HTTP request (React dedupe). */
export const getCachedSheetValues = cache((tab: string) => getSheetValues(tab));