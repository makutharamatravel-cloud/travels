import "server-only";

import { existsSync } from "fs";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";

import { vehicleFromPackageSlug } from "@/lib/car-rental/catalog";
import { getOrderById } from "@/lib/booking/get-order";
import { readStartWindow } from "@/lib/booking/time-slots";
import { renderBookingConfirmation, type ConfirmationLine } from "@/lib/mail/booking-confirmation";
import {
  brandEmailHtml,
  emailQuote,
  emailRow,
  emailSection,
  mailGreeting,
  mailParagraph,
  mailSignoff,
} from "@/lib/mail/brand-layout";
import { mailConfigured, sendEmail } from "@/lib/mail/send";
import { getPublicEmail } from "@/lib/site-contact";
import { getPackages } from "@/lib/sheets/packages";

function formatMailDate(iso: string, locale: string): string {
  const raw = iso.trim();
  if (!raw) return "—";
  const date = new Date(`${raw.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) return raw;
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function starLabel(rating: number): string {
  const score = Math.max(0, Math.min(5, rating));
  return `${"★".repeat(score)}${"☆".repeat(5 - score)} ${score}/5`;
}

type OrderMail = {
  locale: string;
  to: string;
  name: string;
  orderId: string;
  totalUsd: number;
  lines: ConfirmationLine[];
  pickup: string;
  notes?: string;
  transport?: string;
  startTime?: string;
  payUrl?: string;
};

async function deliverConfirmation(input: OrderMail & { paid: boolean }): Promise<void> {
  const rendered = await renderBookingConfirmation({
    locale: input.locale,
    name: input.name,
    orderId: input.orderId,
    totalUsd: input.totalUsd,
    lines: input.lines,
    pickup: input.pickup,
    notes: input.notes,
    transport: input.transport,
    startTime: input.startTime,
    paid: input.paid,
    payUrl: input.payUrl,
  });
  await sendEmail({
    to: input.to,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
  });
}

export async function sendOrderReceivedEmail(input: OrderMail): Promise<void> {
  await deliverConfirmation({ ...input, paid: false });
}

export async function sendPaymentResultEmail(
  input: Omit<OrderMail, "payUrl"> & { paid: boolean },
): Promise<void> {
  if (!input.paid) {
    const id = input.locale === "id";
    const subject = id
      ? `Pembayaran ${input.orderId} tidak selesai — Makutharama`
      : `Payment for ${input.orderId} was not completed — Makutharama`;
    const lead = id
      ? "Pembayaran tidak selesai, jadi jam jemput ini kami lepas. Anda bisa memesan ulang."
      : "The payment did not finish, so this pickup time has been released. You can book again.";
    await sendEmail({
      to: input.to,
      subject,
      text: `${id ? "Halo" : "Hello"} ${input.name},\n\n${lead}\n\n${input.orderId}\n\nMakutharama`,
      html: `<p style="font-family:Georgia,serif;color:#2c2824;">${id ? "Halo" : "Hello"} ${input.name},</p><p style="font-family:Arial,sans-serif;color:#2c2824;">${lead}</p><p style="font-family:Arial,sans-serif;color:#9a7b4f;">${input.orderId}</p>`,
    });
    return;
  }
  await deliverConfirmation({ ...input, paid: true });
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
    notes: record.order.notes,
    transport: record.order.transport,
    startTime: start?.time,
    paid,
    lines: record.lines.map((line) => ({
      packageSlug: line.packageSlug,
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
  const stars = starLabel(input.rating);
  const guestEmail = input.email.trim();
  const tourDate = formatMailDate(input.tourDate, input.locale);
  const greeting = id ? `Halo ${input.name},` : `Dear ${input.name},`;
  const intro = id
    ? `Terima kasih atas ulasan untuk ${input.tourName}. Tim Makutharama membaca setiap masukan sebelum menampilkannya di website.`
    : `Thank you for reviewing ${input.tourName}. Our team reads every note before it appears on the website.`;

  if (guestEmail.includes("@")) {
    const text = [
      greeting,
      "",
      intro,
      "",
      `${id ? "Tur" : "Tour"}: ${input.tourName}`,
      `${id ? "Penilaian" : "Rating"}: ${stars}`,
      `${id ? "Tanggal tur" : "Tour date"}: ${tourDate}`,
      "",
      input.review,
      "",
      id ? "Salam hangat," : "Warm regards,",
      "Makutharama Travel Team",
    ].join("\n");
    await sendEmail({
      to: guestEmail,
      subject: id ? "Ulasan Anda sudah kami terima — Makutharama" : "We received your review — Makutharama",
      text,
      html: brandEmailHtml(`
        ${mailGreeting(greeting)}
        ${mailParagraph(intro)}
        ${emailSection(
          id ? "Ulasan Anda" : "Your review",
          [
            emailRow(id ? "Tur" : "Tour", input.tourName),
            emailRow(id ? "Penilaian" : "Rating", stars),
            emailRow(id ? "Tanggal tur" : "Tour date", tourDate),
          ].join(""),
        )}
        ${emailQuote(input.review)}
        ${mailSignoff(id)}
      `),
      bcc: null,
    });
  }

  if (!studio) return;

  const subject = `Ulasan baru ${input.rating}/5 — ${input.name} · ${input.tourName}`;
  const text = [
    "Halo tim Makutharama,",
    "",
    "Ada ulasan baru. Ulasan ini belum tampil di website sampai statusnya diubah di admin.",
    "",
    `ID: ${input.feedbackId}`,
    `Tur: ${input.tourName} (${input.tourSlug})`,
    `Penilaian: ${stars}`,
    `Nama: ${input.name}`,
    `Email: ${guestEmail || "—"}`,
    `Tanggal tur: ${tourDate}`,
    `Bahasa: ${input.locale}`,
    "",
    input.review,
  ].join("\n");

  const studioSent = await sendEmail({
    to: studio,
    replyTo: guestEmail.includes("@") ? guestEmail : undefined,
    subject,
    text,
    html: brandEmailHtml(`
      ${mailGreeting("Halo tim Makutharama,")}
      ${mailParagraph("Ada ulasan baru dari tamu. Ulasan ini belum tampil di website sampai statusnya diubah di admin.")}
      ${emailSection(
        "Detail ulasan",
        [
          emailRow("ID", input.feedbackId),
          emailRow("Tur", `${input.tourName} · ${input.tourSlug}`),
          emailRow("Penilaian", stars),
          emailRow("Nama", input.name),
          emailRow("Email", guestEmail || "—"),
          emailRow("Tanggal tur", tourDate),
          emailRow("Bahasa", input.locale),
        ].join(""),
      )}
      ${emailQuote(input.review)}
      ${mailSignoff(true)}
    `),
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
  const greeting = id ? `Halo ${input.name},` : `Dear ${input.name},`;
  const intro = id
    ? "Terima kasih telah menghubungi Makutharama Travel. Pesan Anda sudah kami terima, dan balasan akan dikirim ke email ini."
    : "Thank you for writing to Makutharama Travel. We have your message, and the reply will come to this email.";

  await sendEmail({
    to: input.email,
    subject: id ? "Pesan Anda sudah kami terima — Makutharama" : "We received your message — Makutharama",
    text: [greeting, "", intro, "", input.message, "", id ? "Salam hangat," : "Warm regards,", "Makutharama Travel Team"].join(
      "\n",
    ),
    html: brandEmailHtml(`
      ${mailGreeting(greeting)}
      ${mailParagraph(intro)}
      ${emailSection(id ? "Pesan Anda" : "Your message", "")}
      ${emailQuote(input.message)}
      ${mailSignoff(id)}
    `),
    bcc: null,
  });
  if (!studio) return;
  await sendEmail({
    to: studio,
    replyTo: input.email,
    subject: `Inquiry baru dari ${input.name} — Makutharama`,
    text: [
      "Halo tim Makutharama,",
      "",
      "Ada pesan baru dari formulir kontak. Balas email ini untuk menjawab langsung ke tamu.",
      "",
      `Nama: ${input.name}`,
      `Email: ${input.email}`,
      `Telepon: ${input.phone || "—"}`,
      "",
      input.message,
    ].join("\n"),
    html: brandEmailHtml(`
      ${mailGreeting("Halo tim Makutharama,")}
      ${mailParagraph("Ada pesan baru dari formulir kontak. Balas email ini untuk menjawab langsung ke tamu.")}
      ${emailSection(
        "Detail inquiry",
        [
          emailRow("Nama", input.name),
          emailRow("Email", input.email),
          emailRow("Telepon", input.phone || "—"),
        ].join(""),
      )}
      ${emailQuote(input.message)}
      ${mailSignoff(true)}
    `),
    bcc: null,
  });
}

export async function sendPaymentProofEmails(input: {
  locale: string;
  guestEmail: string;
  guestName: string;
  orderId: string;
  amountLabel: string;
  pickup: string;
  filename: string;
  contentBase64: string;
}): Promise<{ ok: boolean; error?: string }> {
  const id = input.locale === "id";
  const studio = process.env.EMAIL_STUDIO?.trim() || process.env.EMAIL_REPLY_TO?.trim() || getPublicEmail();
  const attachment = [{ filename: input.filename, content: input.contentBase64 }];
  const notice = id
    ? "Struk transfer terlampir di email ini. Tanggal ini tetap ditahan sampai studio mengonfirmasi pembayaran."
    : "Your transfer receipt is attached to this email. This date stays reserved until the studio confirms the payment.";
  const record = await getOrderById(input.orderId);
  const mail = record ? await paymentMailFromRecord(record, input.locale, false) : null;
  const rendered = mail ? await renderBookingConfirmation({ ...mail, paid: false, notice }) : null;
  const studioLead = id
    ? `Tamu ${input.guestName} mengunggah bukti transfer untuk ${input.orderId}. Struknya terlampir, dan detail pemesanan lengkap ada di bawah.`
    : `${input.guestName} uploaded a transfer receipt for ${input.orderId}. The image is attached, and the full booking details are below.`;
  const studioRendered = mail
    ? await renderBookingConfirmation({ ...mail, paid: false, notice, preface: studioLead })
    : null;
  const studioResult = await sendEmail({
    to: studio,
    replyTo: input.guestEmail,
    bcc: null,
    subject: id
      ? `Bukti pembayaran ${input.orderId} — Makutharama Tour and Travel`
      : `Payment proof ${input.orderId} — Makutharama Tour and Travel`,
    text: studioRendered ? studioRendered.text : `${studioLead}\n\n${input.orderId}\n${input.amountLabel}`,
    html: studioRendered
      ? studioRendered.html
      : brandEmailHtml(`${mailGreeting(id ? "Halo tim Makutharama," : "Hello Makutharama team,")}${mailParagraph(studioLead)}${mailSignoff(id)}`),
    attachments: attachment,
  });
  if (!studioResult.ok) return studioResult;

  const guest = input.guestEmail.trim();
  if (guest.includes("@") && guest.toLowerCase() !== studio.toLowerCase() && rendered) {
    await sendEmail({
      to: guest,
      bcc: null,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
      attachments: attachment,
    });
  }
  return { ok: true };
}

function proofMailMarker(filename: string): string {
  return path.join(process.cwd(), ".data", "payment-proof-mailed", filename);
}

export async function emailStoredPaymentProofOnce(input: {
  locale: string;
  guestEmail: string;
  guestName: string;
  orderId: string;
  amountLabel: string;
  pickup: string;
  proofUrl: string;
}): Promise<void> {
  if (!mailConfigured()) return;
  const filename = path.basename(input.proofUrl);
  if (!filename || filename !== path.basename(input.proofUrl) || !input.proofUrl.startsWith("/payment-proofs/")) return;
  const imagePath = path.join(process.cwd(), "public", "payment-proofs", filename);
  const marker = proofMailMarker(filename);
  if (existsSync(marker) || !existsSync(imagePath)) return;
  const bytes = await readFile(imagePath);
  const mailed = await sendPaymentProofEmails({
    locale: input.locale,
    guestEmail: input.guestEmail,
    guestName: input.guestName,
    orderId: input.orderId,
    amountLabel: input.amountLabel,
    pickup: input.pickup,
    filename,
    contentBase64: bytes.toString("base64"),
  });
  if (!mailed.ok) return;
  await mkdir(path.dirname(marker), { recursive: true });
  await writeFile(marker, new Date().toISOString());
}
