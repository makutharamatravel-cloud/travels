import { notFound, redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { OrderEditor } from "@/components/admin/OrderEditor";
import { listGuides, listVehicles } from "@/lib/admin/resources";
import { getOrderById } from "@/lib/booking/get-order";
import { isAdminAuthenticated } from "@/lib/admin/session";

export const instant = false;

type Props = { params: Promise<{ orderId: string }> };

export default async function AdminOrderDetailPage({ params }: Props) {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");

  const { orderId } = await params;
  const record = await getOrderById(decodeURIComponent(orderId));
  if (!record) notFound();

  const [vehicles, guides] = await Promise.all([listVehicles(), listGuides()]);

  return (
    <AdminShell title={record.order.orderId}>
      <OrderEditor
        order={record.order}
        lines={record.lines}
        vehicles={vehicles}
        guides={guides}
      />
    </AdminShell>
  );
}