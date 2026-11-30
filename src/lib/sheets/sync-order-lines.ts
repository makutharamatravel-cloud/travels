import { getGoogleSheetsClient, getSpreadsheetId } from "@/lib/google-sheets";
import { parsePriceDisplay } from "@/lib/booking/prices";
import { getSheetValues } from "@/lib/sheets/append";
import { getPackages } from "@/lib/sheets/packages";

export type OrderLineInput = { packageSlug: string; tourDate: string; qty: number };

export async function syncOrderLines(orderId: string, lines: OrderLineInput[]): Promise<number> {
  const all = await getSheetValues("order_lines");
  if (all.length < 1) throw new Error("order_lines sheet missing headers.");

  const headers = all[0].map((h) => h.toLowerCase());
  const orderIdx = headers.indexOf("order_id");
  const pkgIdx = headers.indexOf("package_slug");
  const dateIdx = headers.indexOf("tour_date");
  const qtyIdx = headers.indexOf("qty");
  const subIdx = headers.indexOf("subtotal");

  const packages = await getPackages();
  const bySlug = new Map(packages.map((p) => [p.slug, p]));

  const kept: string[][] = [all[0]];
  for (let i = 1; i < all.length; i++) {
    if (all[i][orderIdx] !== orderId) kept.push(all[i]);
  }

  let total = 0;
  for (const line of lines) {
    const pkg = bySlug.get(line.packageSlug);
    const unit = pkg ? parsePriceDisplay(pkg.price) : 0;
    const subtotal = unit * line.qty;
    total += subtotal;

    const row = new Array(headers.length).fill("");
    row[orderIdx] = orderId;
    row[pkgIdx] = line.packageSlug;
    row[dateIdx] = line.tourDate;
    row[qtyIdx] = String(line.qty);
    row[subIdx] = String(subtotal);
    kept.push(row);
  }

  const sheets = await getGoogleSheetsClient();
  const spreadsheetId = getSpreadsheetId();
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `order_lines!A1:Z${Math.max(kept.length, 2)}`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: kept },
  });
  if (kept.length < all.length) {
    await sheets.spreadsheets.values.clear({
      spreadsheetId,
      range: `order_lines!A${kept.length + 1}:Z${all.length}`,
    });
  }

  return total;
}