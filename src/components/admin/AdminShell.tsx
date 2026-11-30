import Link from "next/link";
import { AdminNav } from "@/components/admin/AdminNav";
import { BrandLogo } from "@/components/brand/BrandLogo";

export function AdminShell({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-stone-200/35 text-charcoal lg:flex">
      <aside className="border-b border-stone-800/30 bg-charcoal text-parchment lg:w-52 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="px-4 py-5">
          <BrandLogo variant="full" className="h-11 w-auto max-w-full" />
          <p className="mt-2 font-sans text-xs text-stone-400">Ops dashboard</p>
        </div>
        <AdminNav />
        <div className="border-t border-white/10 px-4 py-4">
          <Link href="/" className="font-sans text-xs text-stone-400 hover:text-white">
            ← Public site
          </Link>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="border-b border-stone-200/80 bg-stone-100/80 px-5 py-4 backdrop-blur-sm">
          <h1 className="font-sans text-lg font-semibold text-charcoal">{title}</h1>
          {description ? <p className="mt-0.5 max-w-2xl text-sm text-charcoal/55">{description}</p> : null}
        </header>
        <main className="mx-auto max-w-6xl px-5 py-6">{children}</main>
      </div>
    </div>
  );
}