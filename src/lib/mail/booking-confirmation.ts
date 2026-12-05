import "server-only";

import { getDictionary } from "@/i18n/get-dictionary";
import type { Locale } from "@/i18n/config";
import { readStartWindow } from "@/lib/booking/time-slots";
import {
  CHARCOAL,
  PARCHMENT,
  brandEmailHtml,
  emailRow,
  emailSection,
  esc,
  whatsappLabel,
} from "@/lib/mail/brand-layout";
import { getPackages } from "@/lib/sheets/packages";

export type ConfirmationLine = {
  packageSlug?: string;
  title: string;
  tourDate: string;
  qty: number;
  subtotal: number;
};

export type ConfirmationInput = {
  locale: string;
  name: string;
  orderId: string;
  totalUsd: number;
  lines: ConfirmationLine[];
  pickup: string;
  notes?: string;
  transport?: string;
  startTime?: string;
  paid: boolean;
  payUrl?: string;
};

function money(usd: number): string {
  return `USD ${usd.toFixed(2)}`;
}

function formatTourDate(iso: string, locale: string): string {
  const date = new Date(`${iso.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) return iso || "—";
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function stripKnownNotes(notes: string): string {
  return notes
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .filter(
      (line) =>
        !/^Start time:/i.test(line) &&
        !/^Guests:/i.test(line) &&
        !/^Drop-off:/i.test(line) &&
        !/^Payment preference:/i.test(line) &&
        !/^Drop-off detail:/i.test(line) &&
        !/^Detail antar:/i.test(line) &&
        !/^Pickup detail:/i.test(line) &&
        !/^Detail jemput:/i.test(line),
    )
    .join("\n");
}

function paymentStatus(notes: string, paid: boolean, id: boolean): string {
  if (paid) return id ? "Lunas" : "Paid in full";
  if (/cash|tunai/i.test(notes)) return id ? "Bayar tunai" : "Payment by cash";
  return id ? "Menunggu pembayaran" : "Payment pending";
}

export async function renderBookingConfirmation(input: ConfirmationInput): Promise<{
  subject: string;
  html: string;
  text: string;
}> {
  const id = input.locale === "id";
  const locale: Locale = id ? "id" : "en";
  const notes = input.notes ?? "";
  const start = input.startTime || readStartWindow(notes)?.time || "";
  const tourLine = input.lines.find((line) => line.packageSlug !== "adjust:vip") ?? input.lines[0];
  const packages = await getPackages(locale);
  const pkg = packages.find((item) => item.slug === tourLine?.packageSlug);
  const dict = getDictionary(locale);
  const slug = tourLine?.packageSlug;
  const detail =
    slug && slug in dict.tourDetails ? dict.tourDetails[slug as keyof typeof dict.tourDetails] : undefined;
  const listed = detail?.excludes;
  const excludes = listed && listed.length > 0 ? listed : dict.journeysDetailPage.defaultExcludes;

  const guestMatch = /Guests:\s*(\d+)\s*adult,\s*(\d+)\s*child/i.exec(notes);
  const adults = guestMatch ? Number(guestMatch[1]) : tourLine?.qty ?? 0;
  const children = guestMatch ? Number(guestMatch[2]) : 0;
  const guests = guestMatch
    ? id
      ? `${adults} dewasa & ${children} anak`
      : `${adults} adult & ${children} child`
    : id
      ? `${adults} tamu`
      : `${adults} guest${adults === 1 ? "" : "s"}`;

  const dropoff = /Drop-off:\s*(.+)/i.exec(notes)?.[1]?.trim();
  const request = stripKnownNotes(notes).trim();
  const vip = (input.transport ?? "").toLowerCase() === "vip" || input.lines.some((line) => line.packageSlug === "adjust:vip");
  const dateLabel = formatTourDate(tourLine?.tourDate ?? "", input.locale);
  const pickupWhen = [start, input.pickup.trim()].filter(Boolean).join(" · ");
  const included = pkg?.features?.length ? pkg.features.join(" · ") : id ? "Sesuai paket tur" : "As listed for this tour package";
  const notIncluded = excludes.join(" · ");
  const bring = id
    ? "Sepatu nyaman untuk berjalan, pelindung matahari atau payung, dan atasan yang ringan."
    : "Comfortable walking shoes, sun protection or an umbrella, and lightweight clothing.";
  const status = paymentStatus(notes, input.paid, id);
  const wa = whatsappLabel();

  const subject = input.paid
    ? id
      ? `Pemesanan terkonfirmasi — ${input.orderId} · Makutharama`
      : `Booking Confirmed! Your Tour with Makutharama Tour and Travel – ${input.orderId}`
    : id
      ? `Pesanan ${input.orderId} tercatat — Makutharama`
      : `Booking received — ${input.orderId} · Makutharama`;

  const greeting = id
    ? `Halo ${input.name},`
    : `Dear ${input.name},`;
  const intro = input.paid
    ? id
      ? "Terima kasih telah memesan bersama Makutharama Travel. Kami siap menyambut Anda dan berbagi cerita serta warisan Jakarta."
      : "Thank you for booking with Makutharama Travel. We are excited to welcome you and share the cultural stories and heritage of Jakarta with you."
    : id
      ? "Pesanan Anda sudah tercatat. Detail di bawah ini mengikuti pilihan Anda. Kami mengonfirmasi setelah pembayaran selesai."
      : "Your booking is recorded. The details below follow what you reserved. We confirm the tour once payment is complete.";

  const punctual = id
    ? `Ketepatan waktu: mohon siap di titik jemput 10 menit sebelum jam yang dijadwalkan. ${vip ? "Perjalanan ini memakai kendaraan VIP." : "Tanpa kendaraan VIP, perjalanan dapat berbagi mobil dengan tamu lain di tanggal yang sama, sehingga urutan jemput bisa bergeser sedikit."}`
    : `Punctuality: please be ready at the pick-up point 10 minutes before your scheduled time. ${vip ? "This booking includes a VIP vehicle." : "Unless a VIP vehicle is added, your trip may share a vehicle with other guests on the same date, so pick-up times run in sequence and slight adjustments may occur."}`;
  const cancel = id
    ? `Pembatalan gratis hingga 24 jam sebelum tur. Pembatalan kurang dari 24 jam tidak dapat dikembalikan. Untuk pembayaran tunai di tempat, biaya sebesar harga paket tetap ditagihkan. Perubahan titik jemput paling lambat 3 jam sebelum tur lewat WhatsApp ${wa}; kurang dari itu dikenakan Rp 300.000. Perubahan drop-off gratis jika diminta sebelum tur mulai.`
    : `Free cancellation up to 24 hours in advance. Cancellations made less than 24 hours ahead are non-refundable. For on-the-spot cash payments, a fee equal to the full tour price will be charged. Pick-up changes must be requested at least 3 hours before the tour via WhatsApp ${wa}. Changes made later incur a Rp 300,000 fee. Drop-off changes are free if requested before the tour starts.`;

  const fields: [string, string][] = [
    [id ? "Kode booking" : "Booking reference", input.orderId],
    [id ? "Paket tur" : "Tour package", tourLine?.title || "—"],
    [id ? "Tanggal tur" : "Tour date", dateLabel],
    [id ? "Perkiraan durasi" : "Estimated duration", pkg?.durationLabel || "—"],
    [id ? "Jam & titik jemput" : "Pick-up time & location", pickupWhen || "—"],
    [id ? "Titik drop-off" : "Drop-off location", dropoff || (id ? "Sama dengan jemput" : "Same as pick-up")],
    [id ? "Permintaan tambahan" : "Additional request", request || "—"],
    [id ? "Jumlah tamu" : "Number of guests", guests],
    [id ? "Total" : "Total amount", money(input.totalUsd)],
    [id ? "Status pembayaran" : "Payment status", status],
    [id ? "Termasuk" : "Included", included],
    [id ? "Tidak termasuk" : "Not included", notIncluded],
    [id ? "Yang perlu dibawa" : "What to bring", bring],
  ];

  const html = brandEmailHtml(`
          <p style="margin:0 0 12px;font-family:Georgia,serif;font-size:22px;line-height:1.35;color:${CHARCOAL};">${esc(greeting)}</p>
          <p style="margin:0;font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:${CHARCOAL};">${esc(intro)}</p>
          ${emailSection(id ? "1. Ringkasan tur & jadwal" : "1. Tour & schedule", fields.slice(0, 7).map(([label, value]) => emailRow(label, value)).join(""))}
          ${emailSection(id ? "2. Tamu & pembayaran" : "2. Guest & payment", fields.slice(7, 10).map(([label, value]) => emailRow(label, value)).join(""))}
          ${emailSection(id ? "3. Termasuk & catatan" : "3. What's included & good to know", fields.slice(10).map(([label, value]) => emailRow(label, value)).join(""))}
          <h2 style="margin:28px 0 8px;font-family:Georgia,serif;font-size:18px;font-weight:normal;color:${CHARCOAL};">${id ? "4. Pengingat penting" : "4. Important reminders"}</h2>
          <p style="margin:0 0 10px;font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:${CHARCOAL};">${esc(punctual)}</p>
          <p style="margin:0;font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:${CHARCOAL};">${esc(cancel)}</p>
          <p style="margin:18px 0 0;font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:${CHARCOAL};">${
            id
              ? "Catatan makanan, kebutuhan akses, atau pertanyaan lain bisa dibalas lewat email ini atau WhatsApp."
              : "Dietary notes, accessibility needs, or questions can be sent by replying to this email or messaging us on WhatsApp."
          }</p>
          <p style="margin:22px 0 0;font-family:Georgia,serif;font-size:16px;color:${CHARCOAL};">${id ? "Salam hangat," : "Warm regards,"}<br/>Makutharama Travel Team</p>
          ${
            input.payUrl && !input.paid
              ? `<p style="margin:18px 0 0;"><a href="${esc(input.payUrl)}" style="display:inline-block;background:${CHARCOAL};color:${PARCHMENT};font-family:Arial,sans-serif;font-size:12px;letter-spacing:0.14em;text-transform:uppercase;text-decoration:none;padding:12px 18px;">${id ? "Lanjut bayar" : "Continue to payment"}</a></p>`
              : ""
          }`);

  const text = [
    greeting,
    "",
    intro,
    "",
    ...fields.map(([label, value]) => `${label}: ${value}`),
    "",
    punctual,
    "",
    cancel,
    "",
    id ? "Salam hangat," : "Warm regards,",
    "Makutharama Travel Team",
    input.payUrl && !input.paid ? `${id ? "Bayar" : "Pay"}: ${input.payUrl}` : "",
    `WhatsApp: ${wa}`,
    "https://www.makutharamatravel.com",
  ].join("\n");

  return { subject, html, text };
}
