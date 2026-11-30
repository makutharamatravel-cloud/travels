import {
  createBookingOrder,
  createCarRentalOrder,
  type BookingInput,
  type CarRentalInput,
} from "@/lib/booking/create-order";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as BookingInput &
      Partial<CarRentalInput> & { product?: string };
    const idempotencyKey =
      body.idempotencyKey ??
      request.headers.get("Idempotency-Key") ??
      undefined;

    if (body.product === "car_rental") {
      const order = await createCarRentalOrder({
        vehicleSlug: body.vehicleSlug ?? "",
        city: body.city ?? "jakarta",
        startDate: body.startDate ?? "",
        endDate: body.endDate ?? "",
        name: body.name,
        phone: body.phone,
        email: body.email,
        pickup: body.pickup,
        notes: body.notes,
        idempotencyKey,
      });
      return Response.json({ ok: true, order });
    }

    const order = await createBookingOrder({ ...body, idempotencyKey });
    return Response.json({ ok: true, order });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Booking failed.";
    const status = message.includes("capacity") ? 409 : 400;
    return Response.json({ ok: false, error: message }, { status });
  }
}