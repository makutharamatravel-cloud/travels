export type Inquiry = {
  createdAt: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  locale: string;
  status: string;
};

export function normalizeInquiryCreatedAt(value: string): string {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  const ms = Date.parse(raw);
  if (!Number.isNaN(ms)) return new Date(ms).toISOString();
  return raw;
}

export function inquiryRowKey(createdAt: string, email: string): string {
  return `${normalizeInquiryCreatedAt(createdAt)}|${email.trim().toLowerCase()}`;
}