"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { resolveSiteSearchHref } from "@/lib/search/resolve-site-search";
import { TourSearchBar } from "@/components/tours/TourSearchBar";

type TourSearchLabels = React.ComponentProps<typeof TourSearchBar>["labels"];

type Props = {
  open: boolean;
  onClose: () => void;
  placeholder: string;
  closeLabel: string;
  advancedLabel: string;
  browseJourneysLabel: string;
  tourSearchLabels: TourSearchLabels;
  utilities?: ReactNode;
};

export function SiteSearchOverlay({
  open,
  onClose,
  placeholder,
  closeLabel,
  advancedLabel,
  browseJourneysLabel,
  tourSearchLabels,
  utilities,
}: Props) {
  const router = useRouter();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [advanced, setAdvanced] = useState(false);

  useEffect(() => {
    if (!open) {
      setAdvanced(false);
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    const t = window.setTimeout(() => inputRef.current?.focus(), 80);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      window.clearTimeout(t);
    };
  }, [open, onClose]);

  function submitQuery(event: React.FormEvent) {
    event.preventDefault();
    const href = resolveSiteSearchHref(query);
    onClose();
    router.push(href);
  }

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[200]" role="presentation">
      <button
        type="button"
        className="absolute inset-0 bg-[#1a1512]/78 backdrop-blur-md transition-opacity"
        aria-label={closeLabel}
        onClick={onClose}
      />

      <div className="pointer-events-none absolute inset-x-0 top-[var(--site-header-offset,5.75rem)] z-[1] flex justify-center px-4 pt-2 sm:px-6 sm:pt-4">
        <div
          className="pointer-events-auto w-full max-w-3xl animate-[search-drop_0.22s_ease-out]"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${inputId}-label`}
          onClick={(e) => e.stopPropagation()}
        >
          <p id={`${inputId}-label`} className="sr-only">
            {placeholder}
          </p>

          <form onSubmit={submitQuery} className="laora-search-pill flex items-center gap-2 sm:gap-3">
            <span className="pl-1 font-sans text-xl text-charcoal/70 sm:pl-2" aria-hidden>
              ⌕
            </span>
            <input
              ref={inputRef}
              id={inputId}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={placeholder}
              autoComplete="off"
              className="min-w-0 flex-1 border-0 bg-transparent py-4 font-sans text-base text-charcoal outline-none placeholder:text-charcoal/55 sm:text-lg"
            />
            <button
              type="button"
              onClick={onClose}
              className="mr-1.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-stone-200 bg-white font-sans text-2xl leading-none text-charcoal shadow-sm transition-colors hover:border-charcoal/30 hover:bg-stone-50"
              aria-label={closeLabel}
            >
              ×
            </button>
          </form>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/20 bg-white/12 px-3 py-2.5 backdrop-blur-sm sm:px-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <button
                type="button"
                onClick={() => setAdvanced((v) => !v)}
                className="font-sans text-[10px] font-semibold tracking-[0.15em] text-white uppercase underline decoration-white/50 underline-offset-4 hover:text-parchment"
              >
                {advancedLabel}
              </button>
              <Link
                href="/journeys"
                onClick={onClose}
                className="font-sans text-[10px] font-semibold tracking-[0.15em] text-white/85 uppercase hover:text-white"
              >
                {browseJourneysLabel}
              </Link>
            </div>
            {utilities ? (
              <div className="flex items-center gap-2 overflow-visible">{utilities}</div>
            ) : null}
          </div>

          {advanced ? (
            <div className="mt-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xl sm:p-5">
              <TourSearchBar labels={tourSearchLabels} onSubmitted={onClose} className="text-left" />
            </div>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}