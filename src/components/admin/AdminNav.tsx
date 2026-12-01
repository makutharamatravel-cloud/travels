"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/inquiries", label: "Inquiries" },
  { href: "/admin/feedback", label: "Reviews" },
  { href: "/admin/availability", label: "Capacity" },
  { href: "/admin/content/packages", label: "Packages" },
  { href: "/admin/pricing", label: "Prices" },
  { href: "/admin/content/destinations", label: "Destinations" },
  { href: "/admin/content/characters", label: "Wayang" },
  { href: "/admin/fleet", label: "Fleet & guides" },
  { href: "/admin/languages", label: "Languages" },
  { href: "/admin/currencies", label: "Currencies" },
  { href: "/admin/hero-videos", label: "Landing video" },
  { href: "/admin/settings", label: "Settings" },
];

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href || pathname === `${href}/`;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-wrap gap-0.5 px-2 pb-4 lg:flex-col">
      {links.map((link) => {
        const active = isActive(pathname, link.href, link.exact);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`rounded-md px-3 py-2 font-sans text-sm ${
              active
                ? "bg-white/12 font-medium text-white"
                : "text-stone-300 hover:bg-white/8 hover:text-white"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}