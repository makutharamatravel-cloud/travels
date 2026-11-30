import { getLanguageDefinition, googleTranslateTarget } from "@/lib/i18n/languages";

export type GoogTransPair = { from: string; to: string };

export function parseGoogTransValue(raw: string | null | undefined): GoogTransPair | null {
  if (!raw) return null;
  let decoded = raw.trim();
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    /* use raw */
  }
  const parts = decoded.replace(/^\/+/, "").split("/").filter(Boolean);
  if (parts.length < 2) return null;
  return { from: parts[0], to: parts[1] };
}

function languageCodesMatch(a: string, b: string): boolean {
  if (a === b) return true;
  return a.split("-")[0].toLowerCase() === b.split("-")[0].toLowerCase();
}

/** Whether an existing googtrans cookie already targets this visitor language. */
export function googTransSatisfies(
  cookieValue: string | null | undefined,
  contentBase: "en" | "id",
  visitorLang: string,
): boolean {
  const parsed = parseGoogTransValue(cookieValue);
  if (!parsed) return false;
  const target =
    googleTranslateTarget(visitorLang) ?? getLanguageDefinition(visitorLang)?.googleCode;
  if (!target) return false;
  return languageCodesMatch(parsed.from, contentBase) && languageCodesMatch(parsed.to, target);
}

export function desiredGoogTransValue(contentBase: "en" | "id", visitorLang: string): string | null {
  const to = googleTranslateTarget(visitorLang) ?? getLanguageDefinition(visitorLang)?.googleCode;
  if (!to) return null;
  return `/${contentBase}/${to}`;
}

export function readGoogTransCookie(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|;\s*)googtrans=([^;]*)/);
  return match?.[1] ?? null;
}