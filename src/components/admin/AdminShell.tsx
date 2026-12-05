import { AdminSidebar } from "@/components/admin/AdminNav";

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
      <AdminSidebar />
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