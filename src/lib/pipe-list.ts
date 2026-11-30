/** Pure string helper — safe for client components (no Sheets / Node imports). */
export function splitPipeList(value: string): string[] {
  return value
    .split("|")
    .map((part) => part.trim())
    .filter(Boolean);
}