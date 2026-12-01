import { redirect } from "next/navigation";
import Link from "next/link";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminCard, AdminKpi, AdminSection, AdminTableWrap } from "@/components/admin/admin-ui";
import { DeparturesChart } from "@/components/admin/DeparturesChart";
import { getOverviewStats } from "@/lib/admin/overview-stats";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { getPackages } from "@/lib/sheets/packages";

export const instant = false;

export default async function AdminOverviewPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");

  const packages = await getPackages();
  const stats = await getOverviewStats(packages.map((p) => p.slug));
  const { counts, funnel, weekTransport } = stats;

  const attention: { text: string; href: string }[] = [];
  if (stats.needsAssignment > 0) {
    attention.push({ text: `${stats.needsAssignment} paid tour(s) need vehicle or guide`, href: "/admin/orders" });
  }
  if (stats.inquiriesUnread > 0) {
    attention.push({
      text: `${stats.inquiriesUnread} unread inquiry message(s)`,
      href: "/admin/inquiries",
    });
  }
  if (stats.feedbackNew > 0) {
    attention.push({
      text: `${stats.feedbackNew} new guest review(s) to check`,
      href: "/admin/feedback",
    });
  }
  if (stats.tightCapacity.some((r) => r.remaining === 0)) {
    attention.push({ text: "Some dates are fully booked", href: "/admin/availability" });
  }

  const pipelineSteps = [
    ["pending_payment", "Awaiting payment"],
    ["paid", "Paid"],
    ["confirmed", "Confirmed"],
    ["assigned", "Assigned"],
    ["completed", "Completed"],
    ["cancelled", "Cancelled"],
  ] as const;

  return (
    <AdminShell
      title="Overview"
      description="What needs your attention today, then the rest in one scroll."
    >
      {attention.length > 0 ? (
        <ul className="mb-6 space-y-2">
          {attention.map((item) => (
            <li key={item.href + item.text}>
              <Link
                href={item.href}
                className="flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-950 hover:bg-amber-100/80"
              >
                <span>{item.text}</span>
                <span className="shrink-0 text-xs font-medium text-amber-900/70">Open →</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-6 rounded-lg border border-stone-200/90 bg-white px-4 py-2.5 text-sm text-charcoal/55 shadow-sm">
          Nothing urgent — enjoy a calm day.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="space-y-8">
          <AdminSection
            title="Upcoming departures"
            action={
              <Link href="/admin/orders" className="text-xs font-medium text-gold hover:underline">
                All orders
              </Link>
            }
          >
            {stats.upcoming.length === 0 ? (
              <AdminCard>
                <p className="text-sm text-charcoal/55">No tours in the next 14 days.</p>
              </AdminCard>
            ) : (
              <AdminTableWrap>
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-stone-100 bg-stone-50/80 text-xs text-charcoal/55">
                      <th className="px-4 py-2.5 font-medium">Date</th>
                      <th className="px-4 py-2.5 font-medium">Guest & package</th>
                      <th className="px-4 py-2.5 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.upcoming.slice(0, 8).map((row) => (
                      <tr key={`${row.orderId}-${row.tourDate}-${row.packageSlug}`} className="border-b border-stone-50">
                        <td className="whitespace-nowrap px-4 py-2.5">
                          <Link
                            href={`/admin/orders/${encodeURIComponent(row.orderId)}`}
                            className="font-medium text-charcoal hover:underline"
                          >
                            {row.tourDate}
                          </Link>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="font-medium">{row.guest}</div>
                          <div className="text-xs text-charcoal/55">
                            {row.packageSlug} · {row.qty} pax · {row.transport}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-xs">
                          {!row.vehicleId || !row.guideId ? (
                            <span className="font-medium text-red-700">Assign fleet</span>
                          ) : (
                            <span className="text-charcoal/50">Ready</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </AdminTableWrap>
            )}
          </AdminSection>

          <AdminSection
            title="Tight capacity (7 days)"
            action={
              <Link href="/admin/availability" className="text-xs font-medium text-gold hover:underline">
                Calendar
              </Link>
            }
          >
            {stats.tightCapacity.length === 0 ? (
              <AdminCard>
                <p className="text-sm text-charcoal/55">Plenty of room this week.</p>
              </AdminCard>
            ) : (
              <ul className="space-y-2">
                {stats.tightCapacity.map((row) => (
                  <li
                    key={`${row.date}-${row.packageSlug}-${row.transport}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-stone-200/90 bg-white px-3 py-2 text-sm shadow-sm"
                  >
                    <span className="text-charcoal/80">
                      {row.date} · {row.packageSlug}{" "}
                      <span className="text-charcoal/45">{row.transport}</span>
                    </span>
                    <span
                      className={`shrink-0 text-xs font-semibold tabular-nums ${row.remaining === 0 ? "text-red-700" : "text-gold"}`}
                    >
                      {row.remaining} left
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </AdminSection>
        </div>

        <aside className="space-y-4">
          <AdminSection title="Today">
            <div className="grid grid-cols-2 gap-2">
              <AdminKpi label="Tours" value={String(stats.toursToday)} />
              <AdminKpi label="Guests" value={String(stats.guestsToday)} />
              <AdminKpi
                label="Assign"
                value={String(stats.needsAssignment)}
                emphasis={stats.needsAssignment > 0 ? "warn" : "default"}
              />
              <AdminKpi
                label="Inbox"
                value={String(stats.inquiriesUnread)}
                emphasis={stats.inquiriesUnread > 0 ? "warn" : "default"}
              />
            </div>
          </AdminSection>

          <AdminCard>
            <p className="text-xs text-charcoal/55">Revenue (paid → done)</p>
            <p className="mt-1 font-sans text-xl font-semibold tabular-nums">
              ${stats.revenueUsd.toLocaleString("en-US", { maximumFractionDigits: 0 })}
            </p>
            <p className="mt-3 border-t border-stone-100 pt-3 text-xs leading-relaxed text-charcoal/55">
              This week: {weekTransport.vipCars} VIP slots · {weekTransport.sharedGuests} shared guests
            </p>
          </AdminCard>

          <AdminCard>
            <p className="text-xs font-medium text-charcoal/70">Orders by stage</p>
            <ul className="mt-2 space-y-1.5">
              {pipelineSteps.map(([key, label]) => (
                <li key={key} className="flex items-center justify-between text-sm">
                  <span className="text-charcoal/65">{label}</span>
                  <span className="font-semibold tabular-nums text-charcoal">{counts[key]}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 border-t border-stone-100 pt-2 text-[11px] leading-snug text-charcoal/45">
              {funnel.pctPaid}% paid after checkout ({funnel.paidOrBeyond}/{funnel.checkoutTotal || "0"}).{" "}
              {funnel.pendingPayment} awaiting payment.
            </p>
          </AdminCard>

          <DeparturesChart points={stats.departuresByDay} />
        </aside>
      </div>

      <AdminSection
        className="mt-8"
        title="Latest bookings"
        action={
          stats.inquiriesUnread > 0 ? (
            <Link href="/admin/inquiries" className="text-xs font-medium text-gold hover:underline">
              {stats.inquiriesUnread} new in inbox
            </Link>
          ) : (
            <Link href="/admin/inquiries" className="text-xs text-charcoal/45 hover:text-charcoal">
              Inquiries
            </Link>
          )
        }
      >
        {stats.recentOrders.length === 0 ? (
          <AdminCard>
            <p className="text-sm text-charcoal/55">No orders yet.</p>
          </AdminCard>
        ) : (
          <AdminTableWrap>
            <table className="w-full text-sm">
              <tbody>
                {stats.recentOrders.slice(0, 5).map((o) => (
                  <tr key={o.orderId} className="border-b border-stone-50 last:border-0">
                    <td className="px-4 py-2.5">
                      <Link
                        href={`/admin/orders/${encodeURIComponent(o.orderId)}`}
                        className="font-medium hover:underline"
                      >
                        {o.orderId}
                      </Link>
                      <span className="ml-2 text-charcoal/50">{o.name}</span>
                    </td>
                    <td className="hidden px-4 py-2.5 text-xs capitalize text-charcoal/50 sm:table-cell">
                      {o.status.replace(/_/g, " ")}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold tabular-nums">${o.total || "0"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </AdminTableWrap>
        )}
      </AdminSection>
    </AdminShell>
  );
}