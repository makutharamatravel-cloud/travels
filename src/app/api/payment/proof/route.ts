import { randomBytes } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { getOrderById } from "@/lib/booking/get-order";
import { formatMoneyLocalized } from "@/lib/currency/currency-fx";
import { getLocale } from "@/i18n/get-locale";
import { mailConfigured } from "@/lib/mail/send";
import { sendPaymentProofEmails } from "@/lib/mail/messages";
import { getNumberSetting } from "@/lib/sheets/settings";
import { updateOrderCells } from "@/lib/sheets/update-order";

const MAX_BYTES = 4 * 1024 * 1024;
const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function POST(request: Request) {
  const form = await request.formData();
  const orderId = String(form.get("orderId") ?? "").trim();
  if (!/^ORD-[A-Za-z0-9-]+$/.test(orderId)) {
    return Response.json({ ok: false, error: "Invalid order." }, { status: 400 });
  }

  const record = await getOrderById(orderId);
  if (!record) return Response.json({ ok: false, error: "Order not found." }, { status: 404 });

  const status = record.order.status.toLowerCase();
  if (status !== "pending_payment" && status !== "proof_submitted") {
    return Response.json({ ok: false, error: "This order is no longer waiting for payment." }, { status: 409 });
  }

  const file = form.get("proof");
  if (!(file instanceof File)) {
    return Response.json({ ok: false, error: "Upload the payment proof." }, { status: 400 });
  }
  if (file.size <= 0 || file.size > MAX_BYTES) {
    return Response.json({ ok: false, error: "Proof image must be under 4 MB." }, { status: 400 });
  }
  const ext = TYPES[file.type];
  if (!ext) {
    return Response.json({ ok: false, error: "Use a JPG, PNG, or WebP image." }, { status: 400 });
  }

  const locale = await getLocale();
  if (!mailConfigured()) {
    return Response.json(
      {
        ok: false,
        error:
          locale === "id"
            ? "Email studio belum siap, jadi bukti belum terkirim. Coba lagi nanti."
            : "Studio email is not ready, so the proof was not sent. Please try again later.",
      },
      { status: 503 },
    );
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const filename = `${orderId}-${randomBytes(8).toString("hex")}.${ext}`;
  const dir = path.join(process.cwd(), "public", "payment-proofs");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, filename), bytes);

  const total = Number.parseFloat(record.order.total) || 0;
  const rate = await getNumberSetting("usd_to_idr_rate", 16000);
  const amountLabel = formatMoneyLocalized(Math.round(total * rate), "IDR");
  const mailed = await sendPaymentProofEmails({
    locale,
    guestEmail: record.order.email,
    guestName: record.order.name,
    orderId,
    amountLabel,
    pickup: record.order.pickup,
    filename: `payment-proof-${orderId}.${ext}`,
    contentBase64: bytes.toString("base64"),
  });
  if (!mailed.ok) {
    return Response.json(
      {
        ok: false,
        error:
          locale === "id"
            ? "Bukti belum terkirim ke email. Coba unggah lagi."
            : "The proof was not emailed. Please upload it again.",
      },
      { status: 502 },
    );
  }

  const proofUrl = `/payment-proofs/${filename}`;
  await mkdir(path.join(process.cwd(), ".data", "payment-proof-mailed"), { recursive: true });
  await writeFile(path.join(process.cwd(), ".data", "payment-proof-mailed", filename), new Date().toISOString());
  await updateOrderCells(orderId, { payment_ref: proofUrl, status: "proof_submitted" });
  return Response.json({ ok: true, proofUrl });
}
