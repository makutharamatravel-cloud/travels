const DEFAULT_WHATSAPP = "628212345779";
const DEFAULT_EMAIL = "hello@makutharama.com";

function whatsappDigits(): string {
  return process.env.NEXT_PUBLIC_WHATSAPP?.replace(/\D/g, "") || DEFAULT_WHATSAPP;
}

/** Public WhatsApp — override with NEXT_PUBLIC_WHATSAPP (digits only, e.g. 6281234567890). */
export function getWhatsAppUrl(message?: string): string {
  const raw = whatsappDigits();
  const text = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${raw}${text}`;
}

export function getPublicPhoneDisplay(): string {
  const raw = whatsappDigits();
  if (raw.startsWith("62") && raw.length >= 10) {
    const rest = raw.slice(2);
    return `+62 ${rest.slice(0, Math.min(3, rest.length))} ${rest.slice(3, 7)}${rest.length > 7 ? ` ${rest.slice(7)}` : ""}`.trim();
  }
  return `+${raw}`;
}

export function getPublicEmail(): string {
  return (process.env.NEXT_PUBLIC_CONTACT_EMAIL || DEFAULT_EMAIL).trim();
}

export function getTelHref(): string {
  return `tel:+${whatsappDigits()}`;
}

const STUDIO_MAPS_QUERY =
  "Makutharama Puppet Studio, Jl. Kali Besar Timur No. 8, Kerta Niaga, Kota Tua, Jakarta";

export function getStudioGoogleMapsUrl(): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(STUDIO_MAPS_QUERY)}`;
}