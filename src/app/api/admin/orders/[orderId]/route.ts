import { assertCapacityForBooking } from "@/lib/booking/occupancy";
import { getOrderById } from "@/lib/booking/get-order";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { deleteOrderFromSheets } from "@/lib/sheets/delete-order";
import { syncOrderLines } from "@/lib/sheets/sync-order-lines";
import { paymentMailFromRecord, sendPaymentResultEmail } from "@/lib/mail/messages";
import { updateOrderCells } from "@/lib/sheets/update-order";

type LinePatch = { package_slug: string; tour_date: string; qty: number };

type PatchBody = {
  status?: string;
  name?: string;
  email?: string;
  phone?: string;
  pickup?: string;
  transport?: string;
  vehicle_id?: string;
  guide_id?: string;
  notes?: string;
  lines?: LinePatch[];
};

const ALLOWED_STATUS = new Set([
  "pending_payment",
  "proof_submitted",
  "paid",
  "confirmed",
  "assigned",
  "completed",
  "cancelled",
]);

function validateLineDates(lines: LinePatch[]): string | null {
  for (const line of lines) {
    if (!line.package_slug || !line.tour_date) return "Each line needs package and date.";
    const qty = Number(line.qty);
    if (!Number.isFinite(qty) || qty < 1 || qty > 30) return "Guest count must be 1–30.";
    const date = new Date(line.tour_date);
    if (Number.isNaN(date.getTime())) return "Invalid tour date.";
  }
  return null;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { orderId } = await context.params;
  const body = (await request.json()) as PatchBody;
  const patch: Record<string, string> = {};

  const record = await getOrderById(orderId);
  if (!record) {
    return Response.json({ ok: false, error: "Order not found" }, { status: 404 });
  }

  if (body.status) {
    if (!ALLOWED_STATUS.has(body.status)) {
      return Response.json({ ok: false, error: "Invalid status" }, { status: 400 });
    }
    patch.status = body.status;
  }
  if (body.name !== undefined) patch.name = body.name;
  if (body.email !== undefined) patch.email = body.email;
  if (body.phone !== undefined) patch.phone = body.phone;
  if (body.pickup !== undefined) patch.pickup = body.pickup;
  if (body.vehicle_id !== undefined) patch.vehicle_id = body.vehicle_id;
  if (body.guide_id !== undefined) patch.guide_id = body.guide_id;
  if (body.notes !== undefined) patch.notes = body.notes;

  const transport =
    body.transport !== undefined ? body.transport.toLowerCase() : record.order.transport.toLowerCase();
  if (transport !== "vip" && transport !== "shared") {
    return Response.json({ ok: false, error: "Invalid transport" }, { status: 400 });
  }
  if (body.transport !== undefined) patch.transport = transport;

  if (body.lines) {
    const lineError = validateLineDates(body.lines);
    if (lineError) {
      return Response.json({ ok: false, error: lineError }, { status: 400 });
    }

    try {
      await assertCapacityForBooking(
        transport as "vip" | "shared",
        body.lines.map((l) => ({
          packageSlug: l.package_slug,
          tourDate: l.tour_date,
          qty: l.qty,
        })),
        orderId,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "Capacity check failed.";
      return Response.json({ ok: false, error: message }, { status: 409 });
    }

    const total = await syncOrderLines(
      orderId,
      body.lines.map((l) => ({
        packageSlug: l.package_slug,
        tourDate: l.tour_date,
        qty: l.qty,
      })),
    );
    patch.total = String(total);
    patch.package_slugs = body.lines.map((l) => l.package_slug).join("|");
  }

  if (Object.keys(patch).length > 0) {
    await updateOrderCells(orderId, patch);
  }

  const success = new Set(["paid", "confirmed", "assigned", "completed"]);
  const wasSuccess = success.has(record.order.status.toLowerCase());
  if (patch.status && success.has(patch.status) && !wasSuccess) {
    const mail = await paymentMailFromRecord(record, "id", true);
    if (body.email?.includes("@")) mail.to = body.email.trim();
    await sendPaymentResultEmail(mail);
  }

  return Response.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { orderId } = await context.params;
  const record = await getOrderById(orderId);
  if (!record) {
    return Response.json({ ok: false, error: "Order not found" }, { status: 404 });
  }

  try {
    const removed = await deleteOrderFromSheets(orderId);
    if (!removed) {
      return Response.json(
        { ok: false, error: "Order row not found in sheet (id mismatch?)" },
        { status: 404 },
      );
    }
    return Response.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Delete failed";
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}