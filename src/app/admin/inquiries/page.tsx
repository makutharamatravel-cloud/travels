import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { InquiryList } from "@/components/admin/InquiryList";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { listInquiries } from "@/lib/sheets/inquiries";

export const instant = false;

export default async function AdminInquiriesPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");

  const inquiries = await listInquiries({ fresh: true });
  const unread = inquiries.filter((i) => i.status !== "read").length;

  return (
    <AdminShell title="Inquiries">
      <p className="mb-6 font-sans text-sm text-charcoal/70">
        Messages from the contact form.{" "}
        {unread > 0 ? (
          <strong className="text-charcoal">{unread} unread</strong>
        ) : (
          <span>All caught up.</span>
        )}
      </p>
      <InquiryList inquiries={inquiries} />
    </AdminShell>
  );
}