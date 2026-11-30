"use client";

import type { Dictionary } from "@/i18n/messages/en";
import { useState } from "react";

export function ContactForm({ copy }: { copy: Dictionary["contactPage"]["form"] }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "ok" | "error">("idle");
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setStatus("idle");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, message }),
      });
      setStatus(res.ok ? "ok" : "error");
      if (res.ok) {
        setName("");
        setEmail("");
        setPhone("");
        setMessage("");
      }
    } catch {
      setStatus("error");
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    "mt-1 w-full border border-stone-300 bg-white px-3 py-2 font-sans text-sm text-charcoal outline-none focus:border-gold";
  const labelClass =
    "font-sans text-[10px] font-semibold tracking-[0.2em] text-charcoal/60 uppercase";

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <label className="block">
        <span className={labelClass}>{copy.name}</span>
        <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} required />
      </label>
      <label className="block">
        <span className={labelClass}>{copy.email}</span>
        <input
          type="email"
          className={inputClass}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </label>
      <label className="block">
        <span className={labelClass}>{copy.phone}</span>
        <input className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} />
      </label>
      <label className="block">
        <span className={labelClass}>{copy.message}</span>
        <textarea
          className={`${inputClass} resize-none`}
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          required
          minLength={10}
        />
      </label>
      {status === "ok" ? <p className="font-sans text-sm text-gold">{copy.success}</p> : null}
      {status === "error" ? <p className="font-sans text-sm text-red-800">{copy.error}</p> : null}
      <button
        type="submit"
        disabled={submitting}
        className="w-full bg-charcoal py-3 font-sans text-[11px] font-semibold tracking-[0.2em] text-parchment uppercase disabled:opacity-60"
      >
        {copy.submit}
      </button>
    </form>
  );
}