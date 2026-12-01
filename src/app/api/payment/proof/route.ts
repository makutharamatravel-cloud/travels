import { randomBytes } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { getOrderById } from "@/lib/booking/get-order";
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

  const filename = `${orderId}-${randomBytes(8).toString("hex")}.${ext}`;
  const dir = path.join(process.cwd(), "public", "payment-proofs");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, filename), Buffer.from(await file.arrayBuffer()));

  const proofUrl = `/payment-proofs/${filename}`;
  await updateOrderCells(orderId, { payment_ref: proofUrl, status: "proof_submitted" });
  return Response.json({ ok: true, proofUrl });
}
