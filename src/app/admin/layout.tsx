import type { Metadata } from "next";
import { AdminVercelSheetsBanner } from "@/components/admin/AdminVercelSheetsBanner";

export const metadata: Metadata = {
  title: "Admin | Makutharama",
  robots: { index: false, follow: false },
};

/** Admin uses cookies/session — avoid static prerender blocking. */
export const instant = false;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AdminVercelSheetsBanner />
      {children}
    </>
  );
}