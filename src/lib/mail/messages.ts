import "server-only";

import { vehicleFromPackageSlug } from "@/lib/car-rental/catalog";
import type { getOrderById } from "@/lib/booking/get-order";
import { readStartWindow } from "@/lib/booking/time-slots";
import { sendEmail } from "@/lib/mail/send";
import { getPackages } from "@/lib/sheets/packages";

type Line = { title: string; tourDate: string; qty: number; subtotal: number };

type OrderMail = {
  locale: string;
  to: string;
  name: string;
  orderId: string;
  totalUsd: number;
  lines: Line[];
  pickup: string;
  startTime?: string;
  payUrl: string;
};

function esc(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function money(usd: number): string {
  return `USD ${usd.toFixed(2)}`;
}

function lineText(lines: Line[]): string {
  return lines
    .map((line) => `${line.title} · ${line.tourDate} · ${line.qty} · ${money(line.subtotal)}`)
    .join("\n");
}

function lineHtml(lines: Line[]): string {
  return lines
    .map(
      (line) =>
        `<li>${esc(line.title)} · ${esc(line.tourDate)} · ${line.qty} · ${esc(money(line.subtotal))}</li>`,
    )
    .join("");
}

export async function sendOrderReceivedEmail(input: OrderMail): Promise<void> {
  const id = input.locale === "id";
  const when = input.startTime ? `${input.lines[0]?.tourDate ?? ""} · ${input.startTime}` : input.lines[0]?.tourDate ?? "";
  const subject = id
    ? `Pesanan ${input.orderId} tercatat — Makutharama`
    : `Booking ${input.orderId} received — Makutharama`;
  const text = id
    ? `Halo ${input.name},\n\nPesanan Anda sudah tercatat dan menunggu pembayaran.\n\nNomor: ${input.orderId}\nJemput: ${input.pickup}\nWaktu: ${when}\nTotal: ${money(input.totalUsd)}\n\n${lineText(input.lines)}\n\nBayar: ${input.payUrl}\n\nMakutharama`
    : `Hello ${input.name},\n\nYour booking is reserved and waiting for payment.\n\nReference: ${input.orderId}\nPickup: ${input.pickup}\nTime: ${when}\nTotal: ${money(input.totalUsd)}\n\n${lineText(input.lines)}\n\nPay: ${input.payUrl}\n\nMakutharama`;
  const html = `<p>${id ? "Halo" : "Hello"} ${esc(input.name)},</p><p>${
    id
      ? "Pesanan Anda sudah tercatat dan menunggu pembayaran."
      : "Your booking is reserved and waiting for payment."
  }</p><p><strong>${esc(input.orderId)}</strong><br/>${id ? "Jemput" : "Pickup"}: ${esc(input.pickup)}<br/>${
    id ? "Waktu" : "Time"
  }: ${esc(when)}<br/>Total: ${esc(money(input.totalUsd))}</p><ul>${lineHtml(input.lines)}</ul><p><a href="${esc(input.payUrl)}">${
    id ? "Lanjut bayar" : "Continue to payment"
  }</a></p>`;
  await sendEmail({ to: input.to, subject, html, text });
}

export async function sendPaymentResultEmail(
  input: Omit<OrderMail, "payUrl"> & { paid: boolean },
): Promise<void> {
  const id = input.locale === "id";
  const when = input.startTime ? `${input.lines[0]?.tourDate ?? ""} · ${input.startTime}` : input.lines[0]?.tourDate ?? "";
  const subject = input.paid
    ? id
      ? `Pembayaran ${input.orderId} diterima — Makutharama`
      : `Payment received for ${input.orderId} — Makutharama`
    : id
      ? `Pembayaran ${input.orderId} tidak selesai — Makutharama`
      : `Payment for ${input.orderId} was not completed — Makutharama`;
  const lead = input.paid
    ? id
      ? "Pembayaran sudah kami terima. Tim kami akan mengatur kendaraan dan pemandu."
      : "We have received your payment. Our team will assign the vehicle and guide."
    : id
      ? "Pembayaran tidak selesai, jadi jam jemput ini kami lepas. Anda bisa memesan ulang."
      : "The payment did not finish, so this pickup time has been released. You can book again.";
  const text = `${id ? "Halo" : "Hello"} ${input.name},\n\n${lead}\n\n${input.orderId}\n${input.pickup}\n${when}\n${money(input.totalUsd)}\n\n${lineText(input.lines)}\n\nMakutharama`;
  const html = `<p>${id ? "Halo" : "Hello"} ${esc(input.name)},</p><p>${esc(lead)}</p><p><strong>${esc(input.orderId)}</strong><br/>${esc(input.pickup)}<br/>${esc(when)}<br/>${esc(money(input.totalUsd))}</p><ul>${lineHtml(input.lines)}</ul>`;
  await sendEmail({ to: input.to, subject, html, text });
}

export async function paymentMailFromRecord(
  record: NonNullable<Awaited<ReturnType<typeof getOrderById>>>,
  locale: string,
  paid: boolean,
) {
  const packages = await getPackages(locale === "id" ? "id" : "en");
  const names = new Map(packages.map((pkg) => [pkg.slug, pkg.name]));
  const start = readStartWindow(record.order.notes);
  return {
    locale,
    to: record.order.email,
    name: record.order.name,
    orderId: record.order.orderId,
    totalUsd: Number.parseFloat(record.order.total) || 0,
    pickup: record.order.pickup,
    startTime: start?.time,
    paid,
    lines: record.lines.map((line) => ({
      title:
        line.packageSlug === "adjust:vip"
          ? "VIP private car"
          : (vehicleFromPackageSlug(line.packageSlug)?.name ?? names.get(line.packageSlug) ?? line.packageSlug),
      tourDate: line.tourDate,
      qty: Number.parseInt(line.qty, 10) || 1,
      subtotal: Number.parseFloat(line.subtotal) || 0,
    })),
  };
}

export async function sendGuestFeedbackEmails(input: {
  locale: string;
  feedbackId: string;
  tourSlug: string;
  tourName: string;
  rating: number;
  name: string;
  email: string;
  tourDate: string;
  review: string;
}): Promise<void> {
  const id = input.locale === "id";
  const studio = process.env.EMAIL_STUDIO?.trim() || process.env.EMAIL_REPLY_TO?.trim();
  const stars = `${"★".repeat(input.rating)}${"☆".repeat(5 - input.rating)}`;
  const guestEmail = input.email.trim();

  if (guestEmail.includes("@")) {
    await sendEmail({
      to: guestEmail,
      subject: id ? "Ulasan Anda sudah kami terima — Makutharama" : "We received your review — Makutharama",
      text: id
        ? `Halo ${input.name},\n\nTerima kasih atas ulasan untuk ${input.tourName} (${stars}).\n\nTim Makutharama membaca setiap masukan sebelum menampilkannya di website.\n\nMakutharama`
        : `Hello ${input.name},\n\nThank you for reviewing ${input.tourName} (${stars}).\n\nOur team reads every note before publishing on the site.\n\nMakutharama`,
      html: `<p>${id ? "Halo" : "Hello"} ${esc(input.name)},</p><p>${
        id
          ? `Terima kasih atas ulasan untuk <strong>${esc(input.tourName)}</strong> (${esc(stars)}).`
          : `Thank you for reviewing <strong>${esc(input.tourName)}</strong> (${esc(stars)}).`
      }</p><p>${
        id
          ? "Tim Makutharama membaca setiap masukan sebelum menampilkannya di website."
          : "Our team reads every note before publishing on the site."
      }</p>`,
      bcc: null,
    });
  }

  if (!studio) return;

  const subject = `Ulasan tur baru ${input.rating}/5 — ${input.name} · ${input.tourName}`;
  const text = [
    `ID: ${input.feedbackId}`,
    `Tur: ${input.tourName} (${input.tourSlug})`,
    `Rating: ${input.rating}/5 ${stars}`,
    `Nama: ${input.name}`,
    `Email: ${guestEmail || "—"}`,
    `Tanggal tur: ${input.tourDate || "—"}`,
    `Bahasa: ${input.locale}`,
    "",
    input.review,
  ].join("\n");

  const html = `<p><strong>Ulasan baru</strong> · ${esc(input.feedbackId)}</p>
<ul>
<li>Tur: ${esc(input.tourName)} (<code>${esc(input.tourSlug)}</code>)</li>
<li>Rating: ${input.rating}/5 <span style="color:#c9a227">${esc(stars)}</span></li>
<li>Nama: ${esc(input.name)}</li>
<li>Email: ${guestEmail ? esc(guestEmail) : "—"}</li>
<li>Tanggal tur: ${input.tourDate ? esc(input.tourDate) : "—"}</li>
</ul>
<p>${esc(input.review).replaceAll("\n", "<br/>")}</p>`;

  const studioSent = await sendEmail({
    to: studio,
    replyTo: guestEmail.includes("@") ? guestEmail : undefined,
    subject,
    text,
    html,
    bcc: null,
  });
  if (!studioSent.ok) {
    console.error("[mail] guest feedback studio:", studioSent.error);
  }
}

export async function sendInquiryEmails(input: {
  locale: string;
  name: string;
  email: string;
  phone: string;
  message: string;
}): Promise<void> {
  const id = input.locale === "id";
  const studio = process.env.EMAIL_STUDIO?.trim() || process.env.EMAIL_REPLY_TO?.trim();
  await sendEmail({
    to: input.email,
    subject: id ? "Pesan Anda sudah kami terima — Makutharama" : "We received your message — Makutharama",
    text: id
      ? `Halo ${input.name},\n\nTerima kasih. Kami sudah menerima pesan Anda dan akan membalas ke email ini.\n\nMakutharama`
      : `Hello ${input.name},\n\nThank you. We have your message and will reply to this email.\n\nMakutharama`,
    html: `<p>${id ? "Halo" : "Hello"} ${esc(input.name)},</p><p>${
      id
        ? "Terima kasih. Kami sudah menerima pesan Anda dan akan membalas ke email ini."
        : "Thank you. We have your message and will reply to this email."
    }</p>`,
    bcc: null,
  });
  if (!studio) return;
  await sendEmail({
    to: studio,
    replyTo: input.email,
    subject: `Pesan kontak dari ${input.name}`,
    text: `${input.name}\n${input.email}\n${input.phone}\n\n${input.message}`,
    html: `<p><strong>${esc(input.name)}</strong><br/>${esc(input.email)}<br/>${esc(input.phone)}</p><p>${esc(input.message).replaceAll("\n", "<br/>")}</p>`,
    bcc: null,
  });
}
