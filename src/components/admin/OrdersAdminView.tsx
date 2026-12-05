"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { CapacityOutlook } from "@/components/admin/CapacityOutlook";
import { AdminTableWrap } from "@/components/admin/admin-ui";
import type { OccupancyResult } from "@/lib/booking/occupancy";
import type { OrderLineRecord, OrderRecord } from "@/lib/booking/get-order";
import { xlsxBlob, type SheetCell, type SheetColumn } from "@/lib/export/xlsx";

type PackageOption = { slug: string; name: string };

type PageView = "orders" | "calendar";

const ORDER_EXPORT_HEADERS = [
  "order_id",
  "created_at",
  "status",
  "name",
  "email",
  "phone",
  "transport",
  "package_slugs",
  "tour_dates",
  "line_qty",
  "total",
  "pickup",
  "notes",
  "payment_ref",
];

const ORDER_EXCEL_COLUMNS: SheetColumn[] = [
  { header: "Order ID", minWidth: 16, maxWidth: 22 },
  { header: "Created", type: "datetime", minWidth: 18, maxWidth: 20 },
  { header: "Status", minWidth: 16, maxWidth: 22 },
  { header: "Guest", minWidth: 16, maxWidth: 28 },
  { header: "Email", minWidth: 22, maxWidth: 36 },
  { header: "Phone", minWidth: 16, maxWidth: 20 },
  { header: "Transport", minWidth: 12, maxWidth: 14 },
  { header: "Packages", wrap: true, minWidth: 18, maxWidth: 28 },
  { header: "Tour dates", wrap: true, minWidth: 14, maxWidth: 18 },
  { header: "Lines", wrap: true, minWidth: 22, maxWidth: 36 },
  { header: "Total", type: "number", minWidth: 12, maxWidth: 14 },
  { header: "Pickup", wrap: true, minWidth: 18, maxWidth: 32 },
  { header: "Notes", wrap: true, minWidth: 18, maxWidth: 40 },
  { header: "Payment ref", minWidth: 14, maxWidth: 24 },
];

function csvEscape(value: string): string {
  const s = String(value ?? "");
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function linesByOrderId(lines: OrderLineRecord[]): Map<string, OrderLineRecord[]> {
  const linesByOrder = new Map<string, OrderLineRecord[]>();
  for (const line of lines) {
    const list = linesByOrder.get(line.orderId) ?? [];
    list.push(line);
    linesByOrder.set(line.orderId, list);
  }
  return linesByOrder;
}

function orderExportRows(orders: OrderRecord[], lines: OrderLineRecord[]): string[][] {
  const linesByOrder = linesByOrderId(lines);
  const rows = orders.map((order) => {
    const orderLines = linesByOrder.get(order.orderId) ?? [];
    const tourDates = [...new Set(orderLines.map((l) => l.tourDate).filter(Boolean))].join("; ");
    const lineQty = orderLines.map((l) => `${l.packageSlug}:${l.qty}@${l.tourDate}`).join("; ");
    return [
      order.orderId,
      order.createdAt,
      order.status,
      order.name,
      order.email,
      order.phone,
      order.transport,
      order.packageSlugs,
      tourDates,
      lineQty,
      order.total,
      order.pickup,
      order.notes,
      order.paymentRef,
    ];
  });

  return [ORDER_EXPORT_HEADERS, ...rows];
}

function readableLabel(value: string): string {
  const text = value.replace(/[_|]/g, " ").replace(/\s+/g, " ").trim();
  if (!text) return "";
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Wall-clock in Jakarta, stored so Excel shows that clock without a timezone shift. */
function jakartaWallClock(iso: string): Date | null {
  const date = new Date(iso);
  if (!iso || Number.isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? "0");
  return new Date(Date.UTC(pick("year"), pick("month") - 1, pick("day"), pick("hour") % 24, pick("minute")));
}

function excelTotal(raw: string): number | string {
  const trimmed = String(raw ?? "").trim();
  if (!trimmed) return "";
  const n = Number.parseFloat(trimmed.replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : trimmed;
}

function orderExcelRows(orders: OrderRecord[], lines: OrderLineRecord[]): SheetCell[][] {
  const linesByOrder = linesByOrderId(lines);
  return orders.map((order) => {
    const orderLines = linesByOrder.get(order.orderId) ?? [];
    const tourDates = [...new Set(orderLines.map((line) => line.tourDate).filter(Boolean))].join("\n");
    const lineQty = orderLines
      .map((line) => `${line.packageSlug}  ×${line.qty}  ${line.tourDate}`)
      .join("\n");
    const packages = order.packageSlugs
      .split("|")
      .map((slug) => slug.trim())
      .filter(Boolean)
      .join("\n");
    return [
      order.orderId,
      jakartaWallClock(order.createdAt) ?? order.createdAt,
      readableLabel(order.status),
      order.name,
      order.email,
      order.phone,
      readableLabel(order.transport),
      packages,
      tourDates,
      lineQty,
      excelTotal(order.total),
      order.pickup,
      order.notes,
      order.paymentRef,
    ];
  });
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function exportStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

function downloadOrdersCsv(orders: OrderRecord[], lines: OrderLineRecord[]) {
  const [headers, ...rows] = orderExportRows(orders, lines);
  const bom = "\uFEFF";
  const body = [headers.join(","), ...rows.map((row) => row.map(csvEscape).join(","))].join("\r\n");
  const blob = new Blob([bom + body], { type: "text/csv;charset=utf-8" });
  downloadBlob(blob, `orders-export-${exportStamp()}.csv`);
}

function downloadOrdersXlsx(orders: OrderRecord[], lines: OrderLineRecord[]) {
  const blob = xlsxBlob("Orders", ORDER_EXCEL_COLUMNS, orderExcelRows(orders, lines));
  downloadBlob(blob, `orders-export-${exportStamp()}.xlsx`);
}

function formatOrderTotal(raw: string): string {
  const n = Number.parseFloat(String(raw ?? "").replace(/[^\d.-]/g, ""));
  if (!Number.isFinite(n)) return String(raw ?? "—");
  return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

export function OrdersAdminView({
  orders,
  lines,
  occupancyRows,
  packages,
  dayCount,
  minBookableDate,
  slotDefaults,
  initialMonthRows,
  outlookMonth,
}: {
  orders: OrderRecord[];
  lines: OrderLineRecord[];
  occupancyRows: OccupancyResult[];
  packages: PackageOption[];
  dayCount: number;
  minBookableDate: string;
  slotDefaults: { packageSlug: string; transport: "shared" | "vip" };
  initialMonthRows: OccupancyResult[];
  outlookMonth: string;
}) {
  const router = useRouter();
  const [view, setView] = useState<PageView>("orders");
  const [editMode, setEditMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [deleting, setDeleting] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [localOrders, setLocalOrders] = useState(orders);

  useEffect(() => {
    setLocalOrders(orders);
  }, [orders]);

  const sortedOrders = useMemo(() => [...localOrders].reverse(), [localOrders]);

  const allOrderIds = useMemo(() => sortedOrders.map((o) => o.orderId), [sortedOrders]);
  const allSelected =
    allOrderIds.length > 0 && allOrderIds.every((id) => selected.has(id));
  const someSelected = selected.size > 0;

  function toggleEdit() {
    setEditMode((on) => {
      if (on) setSelected(new Set());
      return !on;
    });
    setActionMessage(null);
  }

  function toggleOne(orderId: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(orderId)) next.delete(orderId);
      else next.add(orderId);
      return next;
    });
  }

  function toggleAll() {
    if (allSelected) setSelected(new Set());
    else setSelected(new Set(allOrderIds));
  }

  async function deleteSelected() {
    const ids = [...selected];
    if (ids.length === 0) return;
    const label = ids.length === 1 ? ids[0] : `${ids.length} pesanan`;
    if (!window.confirm(`Hapus ${label} dari spreadsheet? Tindakan ini tidak bisa dibatalkan.`)) {
      return;
    }
    setDeleting(true);
    setActionMessage(null);
    try {
      const res = await fetch("/api/admin/orders/bulk-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderIds: ids }),
        credentials: "same-origin",
      });
      const raw = await res.text();
      let data: {
        ok?: boolean;
        deleted?: string[];
        failed?: string[];
        error?: string;
      } = {};
      try {
        data = JSON.parse(raw) as typeof data;
      } catch {
        setActionMessage(
          res.ok
            ? "Respons server tidak valid."
            : `Gagal (${res.status}): ${raw.slice(0, 160) || res.statusText}`,
        );
        return;
      }
      const removed = new Set(data.deleted ?? []);

      if (!res.ok || !data.ok) {
        if (removed.size > 0) {
          setLocalOrders((prev) => prev.filter((o) => !removed.has(o.orderId)));
        }
        const partial = removed.size > 0 ? ` Terhapus: ${removed.size}.` : "";
        setActionMessage((data.error ?? "Gagal menghapus.") + partial);
        if (removed.size > 0) router.refresh();
        return;
      }

      setLocalOrders((prev) => prev.filter((o) => !ids.includes(o.orderId)));
      setSelected(new Set());
      setEditMode(false);
      setActionMessage(`Dihapus: ${data.deleted?.length ?? ids.length} pesanan.`);
      router.refresh();
    } catch (error) {
      const hint = error instanceof Error ? error.message : "network error";
      setActionMessage(`Gagal menghapus — ${hint}`);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-lg border border-stone-200/90 bg-white p-0.5 text-sm shadow-sm">
          {(
            [
              ["orders", "Order list"],
              ["calendar", "Slot calendar"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              className={`rounded-md px-3 py-1.5 font-medium ${
                view === id ? "bg-charcoal text-white" : "text-charcoal/65 hover:text-charcoal"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {editMode ? (
            <>
              <button
                type="button"
                onClick={() => void deleteSelected()}
                disabled={!someSelected || deleting}
                className="rounded-md border border-red-300 bg-red-50 px-4 py-2 font-sans text-[10px] font-semibold tracking-[0.16em] text-red-800 uppercase hover:bg-red-100 disabled:opacity-50"
              >
                {deleting ? "Menghapus…" : `Delete selected (${selected.size})`}
              </button>
              <button
                type="button"
                onClick={toggleEdit}
                disabled={deleting}
                className="rounded-md border border-stone-200 bg-white px-4 py-2 font-sans text-[10px] font-semibold tracking-[0.16em] text-charcoal uppercase hover:bg-stone-50"
              >
                Selesai
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={toggleEdit}
              disabled={sortedOrders.length === 0}
              className="rounded-md border border-charcoal/25 bg-white px-4 py-2 font-sans text-[10px] font-semibold tracking-[0.16em] text-charcoal uppercase hover:bg-stone-50 disabled:opacity-50"
            >
              Edit
            </button>
          )}
          <button
            type="button"
            onClick={() => downloadOrdersCsv(sortedOrders, lines)}
            disabled={sortedOrders.length === 0}
            className="rounded-md border border-charcoal/25 bg-white px-4 py-2 font-sans text-[10px] font-semibold tracking-[0.16em] text-charcoal uppercase hover:bg-stone-50 disabled:opacity-50"
          >
            Export data (CSV)
          </button>
          <button
            type="button"
            onClick={() => downloadOrdersXlsx(sortedOrders, lines)}
            disabled={sortedOrders.length === 0}
            className="rounded-md border border-charcoal/25 bg-white px-4 py-2 font-sans text-[10px] font-semibold tracking-[0.16em] text-charcoal uppercase hover:bg-stone-50 disabled:opacity-50"
          >
            Export data (Excel)
          </button>
        </div>
      </div>

      {actionMessage ? (
        <p className="font-sans text-sm text-charcoal/70" role="status">
          {actionMessage}
        </p>
      ) : null}

      <div className={view === "orders" ? undefined : "hidden"} aria-hidden={view !== "orders"}>
        <AdminTableWrap>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-stone-100 bg-stone-50/80 text-left text-xs text-charcoal/55">
                {editMode ? (
                  <th className="w-10 px-3 py-3">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-stone-300"
                      checked={allSelected}
                      aria-label="Select all orders"
                      onChange={toggleAll}
                    />
                  </th>
                ) : null}
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Guest</th>
                <th className="px-4 py-3">Transport</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {sortedOrders.length === 0 ? (
                <tr>
                  <td colSpan={editMode ? 7 : 6} className="px-4 py-8 text-center text-charcoal/55">
                    No orders yet.
                  </td>
                </tr>
              ) : (
                sortedOrders.map((order) => (
                  <tr
                    key={order.orderId}
                    className={`border-b border-stone-100 hover:bg-stone-50/80 ${
                      editMode && selected.has(order.orderId) ? "bg-amber-50/60" : ""
                    }`}
                  >
                    {editMode ? (
                      <td className="px-3 py-3">
                        <input
                          type="checkbox"
                          className="h-4 w-4 rounded border-stone-300"
                          checked={selected.has(order.orderId)}
                          aria-label={`Select ${order.orderId}`}
                          onChange={() => toggleOne(order.orderId)}
                        />
                      </td>
                    ) : null}
                    <td className="px-4 py-3 font-mono text-xs">{order.orderId}</td>
                    <td className="px-4 py-3">
                      <div>{order.name}</div>
                      <div className="text-xs text-charcoal/55">{order.email}</div>
                    </td>
                    <td className="px-4 py-3 text-xs uppercase">{order.transport}</td>
                    <td className="px-4 py-3 tabular-nums">${formatOrderTotal(order.total)}</td>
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
      </div>
      <div className={view === "calendar" ? undefined : "hidden"} aria-hidden={view !== "calendar"}>
        <CapacityOutlook
          rows={occupancyRows}
          packages={packages}
          dayCount={dayCount}
          minBookableDate={minBookableDate}
          overrideKeys={[]}
          readOnly
          heading="Slot calendar"
          description="Terpakai / kapasitas per hari (angka = booked/kapasitas). Pilih Package & Shared/VIP yang sama dengan pesanan di daftar."
          initialPackageSlug={slotDefaults.packageSlug}
          initialTransport={slotDefaults.transport}
          initialMonthRows={initialMonthRows}
          initialViewMonth={outlookMonth}
        />
      </div>
    </div>
  );
}