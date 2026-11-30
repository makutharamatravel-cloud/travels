/** Parse "$285" or "285" into a number for checkout totals (placeholder until payment gateway). */
export function parsePriceDisplay(display: string): number {
  const match = display.replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
  if (!match) return 0;
  return Number.parseFloat(match[1]);
}

export function formatMoney(amount: number, currency = "USD"): string {
  if (currency === "USD") {
    return `$${amount.toFixed(0)}`;
  }
  return `${currency} ${amount.toFixed(0)}`;
}