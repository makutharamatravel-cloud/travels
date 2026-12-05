import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { listInquiries, markInquiryRead } from "@/lib/sheets/inquiries";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const inquiries = await listInquiries();
  return Response.json({ ok: true, inquiries });
}

export async function PATCH(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json()) as { created_at?: string; email?: string };
  if (!body.created_at || !body.email) {
    return Response.json({ ok: false, error: "Missing fields" }, { status: 400 });
  }
  const updated = await markInquiryRead(body.created_at, body.email);
  if (!updated) {
    return Response.json({ ok: false, error: "Inquiry not found" }, { status: 404 });
  }
  revalidatePath("/admin/inquiries");
  revalidatePath("/admin");
  return Response.json({ ok: true });
}