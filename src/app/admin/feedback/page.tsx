import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { GuestFeedbackList } from "@/components/admin/GuestFeedbackList";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { listGuestFeedbackAdmin } from "@/lib/sheets/guest-feedback";

export const instant = false;

export default async function AdminFeedbackPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");

  const items = await listGuestFeedbackAdmin({ fresh: true });
  const unread = items.filter((i) => i.status === "new").length;

  return (
    <AdminShell title="Guest reviews">
      <p className="mb-6 font-sans text-sm text-charcoal/70">
        Tour ratings from <code className="text-xs">/feedback</code>. New entries also appear on the tour page; use{" "}
        <strong>Hide on site</strong> to remove spam.{" "}
        {unread > 0 ? (
          <strong className="text-charcoal">{unread} awaiting review</strong>
        ) : (
          <span>All caught up.</span>
        )}
      </p>
      <GuestFeedbackList items={items} />
    </AdminShell>
  );
}