import { getLocale, getVisitorLanguage } from "@/i18n/get-locale";
import { sendInquiryEmails } from "@/lib/mail/messages";
import { appendSheetRows } from "@/lib/sheets/append";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    name?: string;
    email?: string;
    phone?: string;
    message?: string;
  };

  const name = body.name?.trim() ?? "";
  const email = body.email?.trim() ?? "";
  const phone = body.phone?.trim() ?? "";
  const message = body.message?.trim() ?? "";

  if (!name || !email.includes("@") || !message || message.length < 10) {
    return Response.json({ ok: false, error: "Invalid form" }, { status: 400 });
  }

  const locale = await getVisitorLanguage();
  const mailLocale = await getLocale();

  try {
    await appendSheetRows("inquiries", [
      [new Date().toISOString(), name, email, phone, message, locale, "new"],
    ]);
  } catch {
    return Response.json({ ok: false, error: "Storage error" }, { status: 503 });
  }

  await sendInquiryEmails({ locale: mailLocale, name, email, phone, message });
  return Response.json({ ok: true });
}