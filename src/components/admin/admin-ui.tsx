import Link from "next/link";
import type { ReactNode } from "react";

export function AdminSection({
  title,
  action,
  children,
  className = "",
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="font-sans text-sm font-semibold text-charcoal">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function AdminCard({
  children,
  className = "",
  href,
}: {
  children: ReactNode;
  className?: string;
  href?: string;
}) {
  const shell = (
    <div
      className={`rounded-lg border border-stone-200/90 bg-white p-4 shadow-sm ${href ? "transition hover:border-stone-300 hover:shadow" : ""} ${className}`}
    >
      {children}
    </div>
  );
  if (href) {
    return (
      <Link href={href} className="block">
        {shell}
      </Link>
    );
  }
  return shell;
}

export function AdminKpi({
  label,
  value,
  sub,
  emphasis,
}: {
  label: string;
  value: string;
  sub?: string;
  emphasis?: "default" | "warn";
}) {
  return (
    <div className="rounded-lg border border-stone-200/90 bg-white px-4 py-3 shadow-sm">
      <p className="text-xs text-charcoal/60">{label}</p>
      <p
        className={`mt-0.5 font-sans text-2xl font-semibold tabular-nums tracking-tight ${
          emphasis === "warn" ? "text-red-700" : "text-charcoal"
        }`}
      >
        {value}
      </p>
      {sub ? <p className="mt-1 text-xs leading-snug text-charcoal/50">{sub}</p> : null}
    </div>
  );
}

export function AdminTableWrap({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-stone-200/90 bg-white shadow-sm">{children}</div>
  );
}