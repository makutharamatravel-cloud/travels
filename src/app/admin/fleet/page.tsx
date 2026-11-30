import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { FleetEditor } from "@/components/admin/FleetEditor";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { getSheetRows } from "@/lib/sheets/rows";

export const instant = false;

export default async function AdminFleetPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");

  const vehicleRows = await getSheetRows("vehicles");
  const guideRows = await getSheetRows("guides");
  const vehicles = vehicleRows.map((r) => ({
    id: r.id ?? "",
    name: r.name ?? "",
    type: r.type ?? "",
    capacity: r.capacity ?? "",
    active: r.active ?? "true",
  }));
  const guides = guideRows.map((r) => ({
    id: r.id ?? "",
    name: r.name ?? "",
    phone: r.phone ?? "",
    active: r.active ?? "true",
  }));

  return (
    <AdminShell title="Fleet & guides" description="Assign on order detail; edit list here — writes to Sheet.">
      <FleetEditor vehicles={vehicles} guides={guides} />
    </AdminShell>
  );
}