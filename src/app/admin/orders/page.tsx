import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminTableWrap } from "@/components/admin/admin-ui";
import { listOrders } from "@/lib/booking/get-order";
import { isAdminAuthenticated } from "@/lib/admin/session";

export const instant = false;

export default async function AdminOrdersPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");

  const orders = [...(await listOrders())].reverse();

  return (
    <AdminShell title="Orders">
      <AdminTableWrap>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-stone-100 bg-stone-50/80 text-left text-xs text-charcoal/55">
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Guest</th>
              <th className="px-4 py-3">Transport</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-charcoal/55">
                  No orders yet.
                </td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr key={order.orderId} className="border-b border-stone-100 hover:bg-stone-50/80">
                  <td className="px-4 py-3 font-mono text-xs">{order.orderId}</td>
                  <td className="px-4 py-3">
                    <div>{order.name}</div>
                    <div className="text-xs text-charcoal/55">{order.email}</div>
                  </td>
                  <td className="px-4 py-3 uppercase text-xs">{order.transport}</td>
                  <td className="px-4 py-3">${order.total}</td>
                  <td className="px-4 py-3 capitalize">{order.status.replace(/_/g, " ")}</td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/orders/${encodeURIComponent(order.orderId)}`}
                      className="text-xs font-medium text-gold hover:underline"
                    >
                      Open
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </AdminTableWrap>
    </AdminShell>
  );
}