import "server-only";

/** Swallows Sheets/auth errors so admin pages can render with empty data. */
export async function trySheetRows(
  read: () => Promise<string[][]>,
  context: string,
): Promise<string[][]> {
  try {
    return await read();
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.warn(`[sheets] ${context}:`, error);
    }
    return [];
  }
}