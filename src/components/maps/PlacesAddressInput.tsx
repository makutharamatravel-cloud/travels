"use client";

import { useEffect, useId, useRef, useState } from "react";

type Suggestion = { id: string; label: string };

export function PlacesAddressInput({
  searchEnabled,
  value,
  onChange,
  placeholder,
  required,
  disabled,
  inputClassName,
  id,
  autocompleteHint,
}: {
  searchEnabled: boolean;
  value: string;
  onChange: (next: string) => void;
  placeholder: string;
  required?: boolean;
  disabled?: boolean;
  inputClassName: string;
  id?: string;
  autocompleteHint?: string;
}) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const skipQuery = useRef(value);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    if (!searchEnabled || disabled) return;
    const query = value.trim();
    if (query === skipQuery.current || query.length < 3) {
      setSuggestions([]);
      setOpen(false);
      return;
    }

    const ctrl = new AbortController();
    const timer = window.setTimeout(() => {
      void fetch(`/api/places/autocomplete?q=${encodeURIComponent(query)}`, { signal: ctrl.signal })
        .then(async (res) => {
          if (!res.ok) return { suggestions: [] as Suggestion[] };
          return (await res.json()) as { suggestions?: Suggestion[] };
        })
        .then((data) => {
          const next = data.suggestions ?? [];
          setSuggestions(next);
          setActive(next.length > 0 ? 0 : -1);
          setOpen(next.length > 0);
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === "AbortError") return;
          setSuggestions([]);
          setOpen(false);
        });
    }, 400);

    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [value, searchEnabled, disabled]);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  function pick(label: string) {
    skipQuery.current = label;
    onChange(label);
    setOpen(false);
    setSuggestions([]);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || suggestions.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => (index + 1) % suggestions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => (index - 1 + suggestions.length) % suggestions.length);
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      pick(suggestions[active].label);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <input
        id={id}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        className={inputClassName}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={() => {
          if (suggestions.length > 0) setOpen(true);
        }}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        autoComplete="off"
      />
      {open && suggestions.length > 0 ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-md border border-stone-200 bg-white py-1 shadow-lg"
        >
          {suggestions.map((item, index) => (
            <li key={item.id} role="option" aria-selected={index === active}>
              <button
                type="button"
                className={`block w-full px-3 py-2 text-left font-sans text-sm text-charcoal ${
                  index === active ? "bg-gold/10" : "hover:bg-stone-50"
                }`}
                onMouseEnter={() => setActive(index)}
                onClick={() => pick(item.label)}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {autocompleteHint ? (
        <p className="mt-1 font-sans text-[10px] text-charcoal/45">{autocompleteHint}</p>
      ) : null}
      {searchEnabled ? (
        <p className="mt-1 font-sans text-[10px] text-charcoal/40">
          Powered by{" "}
          <a
            href="https://www.geoapify.com/"
            target="_blank"
            rel="noopener"
            className="underline decoration-stone-300 underline-offset-2 hover:text-charcoal"
          >
            Geoapify
          </a>
        </p>
      ) : null}
    </div>
  );
}
