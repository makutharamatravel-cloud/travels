import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin | Makutharama",
  robots: { index: false, follow: false },
};

/** Admin uses cookies/session — avoid static prerender blocking. */
export const instant = false;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}