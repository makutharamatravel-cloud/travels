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
import { formatMoneyLocalized } from "@/lib/currency/currency-fx";
import { getPackages } from "@/lib/sheets/packages";
import { getNumberSetting } from "@/lib/sheets/settings";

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
  /** Extra line under the intro, for example when a receipt is attached. */
  notice?: string;
  /** Line above the greeting, for the studio copy of a guest email. */
  preface?: string;
};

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
  const excludes =
    pkg?.excludes && pkg.excludes.length > 0
      ? pkg.excludes
      : listed && listed.length > 0
        ? listed
        : dict.journeysDetailPage.defaultExcludes;

  const guestMatch = /Guests:\s*(\d+)\s*adult,\s*(\d+)\s*child/i.exec(notes);
  const adults = guestMatch ? Number(guestMatch[1]) : tourLine?.qty ?? 0;
  const children = guestMatch ? Number(guestMatch[2]) : 0;
  const dropoff = /Drop-off:\s*(.+)/i.exec(notes)?.[1]?.trim();
  const request = stripKnownNotes(notes).trim();
  const vip = (input.transport ?? "").toLowerCase() === "vip" || input.lines.some((line) => line.packageSlug === "adjust:vip");
  const dateLabel = formatTourDate(tourLine?.tourDate ?? "", input.locale);
  const pickupWhen = [start, input.pickup.trim()].filter(Boolean).join(" · ");
  const included = pkg?.features?.length
    ? pkg.features.join("\n")
    : id
      ? "Sesuai paket tur"
      : "As listed for this tour package";
  const notIncluded = excludes.join("\n");
  const bring = id
    ? "Sepatu nyaman untuk berjalan, pelindung matahari/payung, dan sebaiknya memakai atasan yang ringan."
    : "Comfortable walking shoes, sun protection/umbrella, and better to wear lightweight tops.";
  const status = paymentStatus(notes, input.paid, id);
  const wa = whatsappLabel();
  const rate = await getNumberSetting("usd_to_idr_rate", 16000);
  const amount = formatMoneyLocalized(Math.round(input.totalUsd * rate), "IDR");
  const pickupAt = start && input.pickup.trim()
    ? id
      ? `${start} di ${input.pickup.trim()}`
      : `${start} at ${input.pickup.trim()}`
    : pickupWhen || "—";
  const guestLabel = id
    ? `${adults} Dewasa & ${children} Anak`
    : `${adults} Adult & ${children} Child`;

  const subject = input.paid
    ? id
      ? `Pemesanan terkonfirmasi! Tur Anda bersama Makutharama Tour and Travel – ${input.orderId}`
      : `Booking Confirmed! Your Tour with Makutharama Tour and Travel – ${input.orderId}`
    : id
      ? `Pesanan ${input.orderId} tercatat — Makutharama Tour and Travel`
      : `Booking received — ${input.orderId} · Makutharama Tour and Travel`;

  const greeting = id ? `Yth. ${input.name},` : `Dear ${input.name},`;
  const thanks = id
    ? "Terima kasih telah memesan bersama Makutharama Travel! Kami senang menyambut Anda dan berbagi cerita budaya serta warisan Kota Jakarta."
    : "Thank you for booking with Makutharama Travel! We are excited to welcome you and share the cultural stories and heritage of Jakarta City with you.";
  const detailsLead = input.paid
    ? id
      ? "Berikut detail pemesanan yang sudah terkonfirmasi:"
      : "Here are your confirmed booking details:"
    : id
      ? "Berikut detail pemesanan Anda. Tur dikonfirmasi setelah pembayaran selesai."
      : "Here are your booking details. We confirm the tour once payment is complete.";

  const punctual = id
    ? `Mohon siap di titik jemput 10 menit sebelum jam jemput yang dijadwalkan agar itinerary berjalan maksimal. ${vip ? "Kendaraan VIP sudah termasuk pada permintaan tambahan, jadi perjalanan ini tidak berbagi kendaraan dengan tamu lain." : "Kecuali Kendaraan VIP ditambahkan pada Permintaan tambahan, perjalanan Anda dapat berbagi kendaraan dengan tamu lain di tanggal yang sama, sehingga jam jemput berjalan berurutan dan penyesuaian kecil dapat terjadi."}`
    : `Please be ready at the pick-up point 10 minutes before your scheduled pick-up time so we can make the most of your itinerary. ${vip ? "A VIP vehicle is included under Additional Request, so this trip does not share a vehicle with other guests." : "Unless VIP Vehicle is added under Additional Request, your trip may share a vehicle with other guests booked on the same date, so pick-up times run sequentially and slight adjustments may occur."}`;
  const changesIntro = id
    ? `Jika rencana berubah atau jadwal perlu disesuaikan, hubungi kami sesegera mungkin lewat WhatsApp di ${wa}:`
    : `If your plans change or you need to adjust your schedule, please contact us as early as possible via WhatsApp at ${wa}:`;
  const cancellations = id
    ? "Pembatalan gratis hingga 24 jam sebelumnya. Pembatalan kurang dari 24 jam tidak dapat dikembalikan. Untuk pembayaran tunai di tempat, biaya sebesar harga paket tur tetap ditagihkan."
    : "Free cancellation up to 24 hours in advance. Cancellations made less than 24 hours in advance are non-refundable or for on-the-spot cash payments, a fee equal to the full tour package price will be charged.";
  const pickupChanges = id
    ? "Harus diminta minimal 3 jam sebelum tur dimulai lewat WhatsApp. Perubahan kurang dari 3 jam dikenakan biaya Rp 300.000."
    : "Must be requested at least 3 hours before the tour starts via WhatsApp. Changes made less than 3 hours prior will incur a Rp 300,000 fee.";
  const dropoffChanges = id
    ? "Gratis jika diminta sebelum tur dimulai. Perubahan yang diminta setelah tur selesai dikenakan biaya tambahan sesuai jarak dari tujuan akhir tur."
    : "Free if requested before the tour starts. Changes requested after the tour ends will incur an additional fee based on the distance from the final tour destination.";
  const help = id
    ? "Jika ada catatan makanan, kebutuhan akses, atau pertanyaan sebelum perjalanan, cukup balas email ini atau kirim pesan di WhatsApp—kami siap membantu!"
    : "If you have any dietary notes, accessibility needs, or questions ahead of your trip, simply reply to this email or message us on WhatsApp—we’re happy to help!";

  const fields: [string, string][] = [
    [id ? "Kode booking" : "Booking Reference", input.orderId],
    [id ? "Paket tur" : "Tour Package", tourLine?.title || "—"],
    [id ? "Tanggal tur" : "Tour Date", dateLabel],
    [id ? "Perkiraan durasi" : "Estimated Duration", pkg?.durationLabel || "—"],
    [id ? "Jam & titik jemput" : "Pick-Up Time & Location", pickupAt],
    [id ? "Titik drop-off" : "Drop-Off Location", dropoff || (id ? "Sama dengan jemput" : "Same as pick-up")],
    [
      id ? "Permintaan tambahan" : "Additional Request",
      [request, vip && !/vip/i.test(request) ? (id ? "Kendaraan VIP" : "VIP vehicle") : ""].filter(Boolean).join("\n") || "—",
    ],
    [id ? "Jumlah tamu" : "Number of Guests", guestLabel],
    [id ? "Total" : "Total Amount", amount],
    [id ? "Status pembayaran" : "Payment Status", status],
    [id ? "Termasuk" : "Included", included],
    [id ? "Tidak termasuk" : "Not Included", notIncluded],
    [id ? "Yang perlu dibawa" : "What to Bring", bring],
  ];

  const reminder = (label: string, body: string) =>
    `<p style="margin:0 0 10px;font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:${CHARCOAL};"><strong>${esc(label)}</strong> ${esc(body)}</p>`;

  const html = brandEmailHtml(`
          ${input.preface ? `<p style="margin:0 0 16px;font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:${CHARCOAL};">${esc(input.preface)}</p>` : ""}
          <p style="margin:0 0 12px;font-family:Georgia,serif;font-size:22px;line-height:1.35;color:${CHARCOAL};">${esc(greeting)}</p>
          <p style="margin:0 0 12px;font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:${CHARCOAL};">${esc(thanks)}</p>
          <p style="margin:0;font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:${CHARCOAL};">${esc(detailsLead)}</p>
          ${input.notice ? `<p style="margin:12px 0 0;font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:${CHARCOAL};">${esc(input.notice)}</p>` : ""}
          ${emailSection(id ? "1. Ringkasan Tur & Jadwal" : "1. Tour & Schedule Summary", fields.slice(0, 7).map(([label, value]) => emailRow(label, value)).join(""))}
          ${emailSection(id ? "2. Ringkasan Tamu & Pembayaran" : "2. Guest & Payment Summary", fields.slice(7, 10).map(([label, value]) => emailRow(label, value)).join(""))}
          ${emailSection(id ? "3. Yang Termasuk & Yang Perlu Diketahui" : "3. What’s Included & Good to Know", fields.slice(10).map(([label, value]) => emailRow(label, value)).join(""))}
          <h2 style="margin:28px 0 8px;font-family:Georgia,serif;font-size:18px;font-weight:normal;color:${CHARCOAL};">${id ? "4. Pengingat Penting" : "4. Important Reminders"}</h2>
          ${reminder(id ? "Ketepatan waktu:" : "Punctuality:", punctual)}
          ${reminder(id ? "Perubahan & pembatalan:" : "Changes & Cancellations:", changesIntro)}
          ${reminder(id ? "Pembatalan:" : "Cancellations:", cancellations)}
          ${reminder(id ? "Perubahan titik jemput:" : "Pick-Up Location Changes:", pickupChanges)}
          ${reminder(id ? "Perubahan titik drop-off:" : "Drop-Off Location Changes:", dropoffChanges)}
          <p style="margin:18px 0 0;font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:${CHARCOAL};">${esc(help)}</p>
          <p style="margin:22px 0 0;font-family:Georgia,serif;font-size:16px;color:${CHARCOAL};">${id ? "Salam hangat," : "Warm regards,"}<br/>Makutharama Travel Team</p>
          ${
            input.payUrl && !input.paid
              ? `<p style="margin:18px 0 0;"><a href="${esc(input.payUrl)}" style="display:inline-block;background:${CHARCOAL};color:${PARCHMENT};font-family:Arial,sans-serif;font-size:12px;letter-spacing:0.14em;text-transform:uppercase;text-decoration:none;padding:12px 18px;">${id ? "Lanjut bayar" : "Continue to payment"}</a></p>`
              : ""
          }`);

  const text = [
    input.preface ?? "",
    greeting,
    "",
    thanks,
    "",
    detailsLead,
    input.notice ?? "",
    "",
    ...fields.map(([label, value]) => `${label}: ${value}`),
    "",
    `${id ? "Ketepatan waktu" : "Punctuality"}: ${punctual}`,
    "",
    `${id ? "Perubahan & pembatalan" : "Changes & Cancellations"}: ${changesIntro}`,
    `${id ? "Pembatalan" : "Cancellations"}: ${cancellations}`,
    `${id ? "Perubahan titik jemput" : "Pick-Up Location Changes"}: ${pickupChanges}`,
    `${id ? "Perubahan titik drop-off" : "Drop-Off Location Changes"}: ${dropoffChanges}`,
    "",
    help,
    "",
    id ? "Salam hangat," : "Warm regards,",
    "Makutharama Travel Team",
    ...(input.payUrl && !input.paid ? [`${id ? "Bayar" : "Pay"}: ${input.payUrl}`] : []),
    `WhatsApp: ${wa}`,
    "https://www.makutharamatravel.com",
  ].join("\n");

  return { subject, html, text };
}
