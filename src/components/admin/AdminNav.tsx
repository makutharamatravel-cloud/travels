"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { BrandLogo } from "@/components/brand/BrandLogo";

type NavLink = {
  href: string;
  label: string;
  exact?: boolean;
  icon: ReactNode;
};

const sections: { title: string; links: NavLink[] }[] = [
  {
    title: "Operations",
    links: [
      { href: "/admin", label: "Overview", exact: true, icon: <GridIcon /> },
      { href: "/admin/orders", label: "Orders", icon: <ClipboardIcon /> },
      { href: "/admin/inquiries", label: "Inquiries", icon: <MailIcon /> },
      { href: "/admin/feedback", label: "Reviews", icon: <StarIcon /> },
      { href: "/admin/availability", label: "Availability", icon: <CalendarIcon /> },
    ],
  },
  {
    title: "Catalog",
    links: [
      { href: "/admin/content/packages", label: "Packages", icon: <BoxIcon /> },
      { href: "/admin/pricing", label: "Prices", icon: <TagIcon /> },
      { href: "/admin/car-rental", label: "Sewa mobil", icon: <CarIcon /> },
      { href: "/admin/content/destinations", label: "Destinations", icon: <PinIcon /> },
      { href: "/admin/content/characters", label: "Wayang", icon: <MaskIcon /> },
      { href: "/admin/inspiration", label: "Inspiration", icon: <BookIcon /> },
      { href: "/admin/about", label: "About us", icon: <AboutIcon /> },
    ],
  },
  {
    title: "Site",
    links: [
      { href: "/admin/languages", label: "Languages", icon: <GlobeIcon /> },
      { href: "/admin/currencies", label: "Currencies", icon: <CoinIcon /> },
      { href: "/admin/hero-videos", label: "Landing video", icon: <PlayIcon /> },
      { href: "/admin/settings", label: "Settings", icon: <GearIcon /> },
    ],
  },
];

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href || pathname === `${href}/`;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminSidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    setCollapsed(window.localStorage.getItem("admin-sidebar-collapsed") === "1");
  }, []);

  function toggleCollapsed() {
    setCollapsed((on) => {
      const next = !on;
      window.localStorage.setItem("admin-sidebar-collapsed", next ? "1" : "0");
      return next;
    });
  }

  return (
    <aside
      className={`border-b border-stone-800/30 bg-charcoal text-parchment lg:sticky lg:top-0 lg:flex lg:h-screen lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r ${
        collapsed ? "lg:w-[4.5rem]" : "lg:w-60"
      }`}
    >
      <div className={`flex items-center gap-2 px-3 py-4 ${collapsed ? "lg:flex-col lg:px-2" : "justify-between"}`}>
        <Link href="/admin" className="min-w-0" title="Overview">
          {collapsed ? (
            <BrandLogo variant="mark" className="mx-auto hidden h-8 w-8 lg:block" />
          ) : null}
          <BrandLogo variant="full" className={`h-11 w-auto max-w-full ${collapsed ? "lg:hidden" : ""}`} />
        </Link>
        <button
          type="button"
          onClick={toggleCollapsed}
          className="inline-flex rounded-md p-1.5 text-stone-400 hover:bg-white/10 hover:text-white"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand" : "Collapse"}
        >
          <ChevronIcon collapsed={collapsed} />
        </button>
      </div>
      {!collapsed ? <p className="px-4 pb-2 font-sans text-[11px] text-stone-500 lg:hidden">Ops dashboard</p> : null}

      <nav
        className={`admin-sidebar-scroll px-2 pb-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto ${
          collapsed ? "hidden lg:block" : ""
        }`}
      >
        {sections.map((section) => (
          <div key={section.title} className="mb-2">
            <p
              className={`px-3 pt-2 pb-1 font-sans text-[10px] font-semibold tracking-[0.16em] text-stone-500 uppercase ${
                collapsed ? "lg:sr-only" : ""
              }`}
            >
              {section.title}
            </p>
            <div className="flex flex-col gap-0.5">
              {section.links.map((link) => {
                const active = isActive(pathname, link.href, link.exact);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    title={link.label}
                    className={`flex items-center gap-2.5 rounded-md px-3 py-2 font-sans text-sm ${
                      collapsed ? "lg:justify-center lg:px-2" : ""
                    } ${
                      active
                        ? "bg-white/12 font-medium text-white"
                        : "text-stone-300 hover:bg-white/8 hover:text-white"
                    }`}
                  >
                    {link.icon}
                    <span className={collapsed ? "lg:sr-only" : ""}>{link.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 px-3 py-3">
        <Link
          href="/"
          title="Public site"
          className={`flex items-center gap-2 font-sans text-xs text-stone-400 hover:text-white ${
            collapsed ? "lg:justify-center" : ""
          }`}
        >
          <ArrowLeftIcon />
          <span className={collapsed ? "lg:sr-only" : ""}>Public site</span>
        </Link>
      </div>
    </aside>
  );
}

function Svg({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {children}
    </svg>
  );
}

function GridIcon() {
  return (
    <Svg>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.2" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.2" />
    </Svg>
  );
}

function ClipboardIcon() {
  return (
    <Svg>
      <rect x="6" y="4.5" width="12" height="16" rx="1.6" />
      <path d="M9 4.5h6v2.2H9z" />
      <path d="M9 11h6M9 14.5h4" />
    </Svg>
  );
}

function MailIcon() {
  return (
    <Svg>
      <rect x="3.5" y="5.5" width="17" height="13" rx="1.6" />
      <path d="m4.5 7 7.5 6L19.5 7" />
    </Svg>
  );
}

function StarIcon() {
  return (
    <Svg>
      <path d="m12 3.8 2.1 4.3 4.7.7-3.4 3.3.8 4.7L12 14.6 7.8 16.8l.8-4.7L5.2 8.8l4.7-.7z" />
    </Svg>
  );
}

function CalendarIcon() {
  return (
    <Svg>
      <rect x="3.5" y="5" width="17" height="15" rx="1.6" />
      <path d="M8 3.5v3M16 3.5v3M3.5 9.5h17" />
    </Svg>
  );
}

function BoxIcon() {
  return (
    <Svg>
      <path d="m12 3.5 7.5 4v9L12 20.5 4.5 16.5v-9z" />
      <path d="M12 12.2 4.7 8.2M12 12.2l7.3-4M12 12.2v8.2" />
    </Svg>
  );
}

function TagIcon() {
  return (
    <Svg>
      <path d="M4 12.2 11.8 4.5h6.7v6.7L11.2 19.5z" />
      <path d="M15.6 8.2h.01" />
    </Svg>
  );
}

function PinIcon() {
  return (
    <Svg>
      <path d="M12 21s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10z" />
      <circle cx="12" cy="11" r="1.7" />
    </Svg>
  );
}

function MaskIcon() {
  return (
    <Svg>
      <path d="M4.5 8.5c2.2-3 5-4 7.5-4s5.3 1 7.5 4c.4 3.6-1.2 7.2-3.4 8.6-1.2-1.6-2.6-2.4-4.1-2.4s-2.9.8-4.1 2.4C5.7 15.7 4.1 12.1 4.5 8.5z" />
      <path d="M9 11.2h.01M15 11.2h.01" />
    </Svg>
  );
}

function CarIcon() {
  return (
    <Svg>
      <path d="M4 15.5h16l-1.2-4.2a2 2 0 0 0-1.9-1.4H7.1a2 2 0 0 0-1.9 1.4z" />
      <path d="M6.5 15.5v1.8M17.5 15.5v1.8M7.2 12.2h9.6" />
      <circle cx="7.5" cy="15.6" r="0.8" />
      <circle cx="16.5" cy="15.6" r="0.8" />
    </Svg>
  );
}

function GlobeIcon() {
  return (
    <Svg>
      <circle cx="12" cy="12" r="8" />
      <path d="M4 12h16M12 4c2.2 2.4 3.2 5.1 3.2 8S14.2 17.6 12 20c-2.2-2.4-3.2-5.1-3.2-8S9.8 6.4 12 4z" />
    </Svg>
  );
}

function CoinIcon() {
  return (
    <Svg>
      <ellipse cx="12" cy="7" rx="6.5" ry="2.6" />
      <path d="M5.5 7v5c0 1.4 2.9 2.6 6.5 2.6s6.5-1.2 6.5-2.6V7" />
      <path d="M5.5 12v5c0 1.4 2.9 2.6 6.5 2.6s6.5-1.2 6.5-2.6v-5" />
    </Svg>
  );
}

function PlayIcon() {
  return (
    <Svg>
      <rect x="3.5" y="5" width="17" height="14" rx="1.8" />
      <path d="m10 9 5 3-5 3z" />
    </Svg>
  );
}

function BookIcon() {
  return (
    <Svg>
      <path d="M6 4.5h9.5A2.5 2.5 0 0 1 18 7v12.5H8.2A2.2 2.2 0 0 0 6 21.5z" />
      <path d="M6 4.5v17" />
      <path d="M9 8.5h6M9 12h6" />
    </Svg>
  );
}

function AboutIcon() {
  return (
    <Svg>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 11v5M12 8h.01" />
    </Svg>
  );
}

function GearIcon() {
  return (
    <Svg>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.8v2.1M12 18.1v2.1M3.8 12h2.1M18.1 12h2.1M6.2 6.2l1.5 1.5M16.3 16.3l1.5 1.5M17.8 6.2l-1.5 1.5M7.7 16.3l-1.5 1.5" />
    </Svg>
  );
}

function ArrowLeftIcon() {
  return (
    <Svg>
      <path d="M15 6.5 9.5 12 15 17.5" />
      <path d="M10 12h8.5" />
    </Svg>
  );
}

function ChevronIcon({ collapsed }: { collapsed: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`h-4 w-4 ${collapsed ? "rotate-180" : ""}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="m14.5 6-6 6 6 6" />
    </svg>
  );
}
