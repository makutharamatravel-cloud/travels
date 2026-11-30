import "server-only";

function errorText(err: unknown): string {
  if (err instanceof Error) return `${err.message} ${err.cause ?? ""}`;
  return String(err);
}

/** Transient TLS / proxy blips when hitting Google OAuth or APIs. */
export function isTransientSheetError(err: unknown): boolean {
  const text = errorText(err).toLowerCase();
  const code = String((err as { code?: unknown })?.code ?? "").toLowerCase();
  if (code && ["econnreset", "etimedout", "econnrefused", "enotfound", "eai_again"].includes(code)) {
    return true;
  }
  return (
    text.includes("econnreset") ||
    text.includes("etimedout") ||
    text.includes("socket hang up") ||
    text.includes("network") && text.includes("error")
  );
}

export async function withSheetRetries<T>(label: string, fn: () => Promise<T>, attempts = 3): Promise<T> {
  let last: unknown;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      last = err;
      if (!isTransientSheetError(err) || attempt === attempts) throw err;
      const delayMs = 300 * attempt;
      if (process.env.NODE_ENV === "development") {
        console.warn(`[sheets] ${label} failed (${attempt}/${attempts}), retry in ${delayMs}ms…`);
      }
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  throw last;
}