"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BrandLogo } from "@/components/brand/BrandLogo";

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ password }),
    });
    const data = (await res.json()) as { ok: boolean; error?: string };
    if (!res.ok || !data.ok) {
      setError(
        data.error ??
          (res.status === 503
            ? "ADMIN_PASSWORD belum di-set di environment (Vercel / .env.local)."
            : "Login failed."),
      );
      return;
    }
    router.refresh();
    window.location.assign("/admin");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-charcoal px-6">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-sm border border-parchment/20 bg-charcoal p-8 text-parchment"
      >
        <BrandLogo variant="full" className="h-12 w-auto max-w-full" />
        <h1 className="mt-4 font-display text-2xl">Studio admin</h1>
        <p className="mt-2 font-sans text-sm text-parchment/65">
          Orders from Google Sheets. Use{" "}
          <span className="text-parchment/90">https://</span> on this domain so sign-in cookies work.
        </p>
        <label className="mt-6 block">
          <span className="font-sans text-[10px] tracking-[0.2em] text-gold uppercase">Password</span>
          <input
            type="password"
            className="mt-1 w-full border border-parchment/30 bg-charcoal px-3 py-2 font-sans text-sm text-parchment"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error ? <p className="mt-3 font-sans text-sm text-red-300">{error}</p> : null}
        <button
          type="submit"
          className="mt-6 w-full bg-gold py-2 font-sans text-[10px] font-semibold tracking-[0.2em] text-charcoal uppercase"
        >
          Sign in
        </button>
      </form>
    </div>
  );
}