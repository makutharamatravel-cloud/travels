import { randomBytes } from "node:crypto";

import { revalidatePath } from "next/cache";
import { getLocale, getVisitorLanguage } from "@/i18n/get-locale";
import { sendGuestFeedbackEmails } from "@/lib/mail/messages";
import { ensureSpreadsheetTab } from "@/lib/sheets/ensure-tab";
import { appendSheetRows } from "@/lib/sheets/append";
import { getPackageBySlug } from "@/lib/sheets/packages";

const TAB = "guest_feedback";

const HEADERS = [
  "id",
  "created_at",
  "tour_slug",
  "rating",
  "name",
  "email",
  "tour_date",
  "body",
  "locale",
  "status",
] as const;

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    tourSlug?: string;
    rating?: number;
    name?: string;
    email?: string;
    tourDate?: string;
    review?: string;
  } | null;

  const tourSlug = body?.tourSlug?.trim() ?? "";
  const name = body?.name?.trim() ?? "";
  const email = body?.email?.trim() ?? "";
  const tourDate = body?.tourDate?.trim() ?? "";
  const review = body?.review?.trim() ?? "";
  const rating = Number(body?.rating);

  if (!tourSlug || !name || !review || !Number.isFinite(rating) || rating < 1 || rating > 5) {
    return Response.json({ ok: false, error: "Invalid form" }, { status: 400 });
  }

  if (email && !email.includes("@")) {
    return Response.json({ ok: false, error: "Invalid email" }, { status: 400 });
  }

  const locale = await getVisitorLanguage();
  const id = `FB-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${randomBytes(4).toString("hex").toUpperCase()}`;

  try {
    await ensureSpreadsheetTab(TAB, HEADERS);
    await appendSheetRows(TAB, [
      [
        id,
        new Date().toISOString(),
        tourSlug,
        rating,
        name,
        email,
        tourDate,
        review,
        locale,
        "new",
      ],
    ]);
  } catch {
    return Response.json({ ok: false, error: "Storage error" }, { status: 503 });
  }

  revalidatePath(`/journeys/${tourSlug}`);
  revalidatePath("/journeys");

  const mailLocale = await getLocale();
  const pkg = await getPackageBySlug(tourSlug, mailLocale);
  try {
    await sendGuestFeedbackEmails({
      locale: mailLocale,
      feedbackId: id,
      tourSlug,
      tourName: pkg?.name ?? tourSlug,
      rating,
      name,
      email,
      tourDate,
      review,
    });
  } catch (error) {
    console.error("[feedback] email", error);
  }

  return Response.json({ ok: true, id });
}