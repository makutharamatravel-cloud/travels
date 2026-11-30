import { getSheetRows } from "@/lib/sheets/rows";

export type Vehicle = { id: string; name: string; type: string; capacity: string; active: boolean };
export type Guide = { id: string; name: string; phone: string; active: boolean };

export async function listVehicles(): Promise<Vehicle[]> {
  const rows = await getSheetRows("vehicles");
  return rows
    .filter((r) => r.active?.toLowerCase() !== "false")
    .map((r) => ({
      id: r.id || "",
      name: r.name || "",
      type: r.type || "",
      capacity: r.capacity || "",
      active: r.active?.toLowerCase() !== "false",
    }))
    .filter((v) => v.id);
}

export async function listGuides(): Promise<Guide[]> {
  const rows = await getSheetRows("guides");
  return rows
    .filter((r) => r.active?.toLowerCase() !== "false")
    .map((r) => ({
      id: r.id || "",
      name: r.name || "",
      phone: r.phone || "",
      active: r.active?.toLowerCase() !== "false",
    }))
    .filter((g) => g.id);
}