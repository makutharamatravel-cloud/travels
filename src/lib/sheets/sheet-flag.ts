const OFF = new Set(["false", "0", "no", "off", "salah"]);

/**
 * Google Sheets in Indonesian shows a real boolean FALSE as "SALAH" and TRUE as "BENAR".
 * `whenEmpty` is for flags that stay on until someone explicitly turns them off.
 */
export function isSheetFlagOn(value: string | undefined | null, whenEmpty: boolean): boolean {
  const v = (value ?? "").trim().toLowerCase();
  if (!v) return whenEmpty;
  if (OFF.has(v)) return false;
  return true;
}

/** Keep yes/no as text. USER_ENTERED would otherwise store a boolean and read it back as BENAR/SALAH. */
export function sheetBooleanCell(value: string): string {
  const v = value.trim().toLowerCase();
  if (v === "true" || v === "benar" || v === "yes" || v === "on") return "'true";
  if (v === "false" || v === "salah" || v === "no" || v === "off") return "'false";
  return value;
}
