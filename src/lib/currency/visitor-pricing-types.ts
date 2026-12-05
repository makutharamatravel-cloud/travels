export type VisitorPackageQuotes = {
  currency: string;
  priceBySlug: Record<string, string>;
  unitBySlug: Record<string, number>;
  compareBySlug?: Record<string, string | null>;
};