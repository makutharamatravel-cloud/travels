"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[admin]", error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-200/40 px-6">
      <div className="max-w-md rounded-lg border border-stone-200 bg-white p-6 shadow-sm">
        <h1 className="font-sans text-lg font-semibold text-charcoal">Admin could not load</h1>
        <p className="mt-2 text-sm leading-relaxed text-charcoal/70">
          Biasanya karena Google Sheets di production: set{" "}
          <code className="text-xs">GOOGLE_SERVICE_ACCOUNT_JSON</code> +{" "}
          <code className="text-xs">GOOGLE_SHEETS_ID</code> di Vercel, lalu redeploy.
        </p>
        <p className="mt-3 font-mono text-[11px] text-charcoal/45">{error.message || error.digest}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={reset}
            className="rounded-md border border-charcoal bg-charcoal px-4 py-2 text-[10px] font-semibold tracking-widest text-parchment uppercase"
          >
            Try again
          </button>
          <Link
            href="/api/health/sheets"
            className="rounded-md border border-stone-300 px-4 py-2 text-[10px] font-semibold tracking-widest text-charcoal uppercase"
          >
            Health check
          </Link>
          <Link
            href="/admin/login"
            className="rounded-md border border-stone-300 px-4 py-2 text-[10px] font-semibold tracking-widest text-charcoal uppercase"
          >
            Login
          </Link>
        </div>
      </div>
    </div>
  );
}