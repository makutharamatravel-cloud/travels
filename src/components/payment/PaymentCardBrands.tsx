const brands = [
  {
    id: "visa",
    label: "Visa",
    className: "bg-[#1a1f71] text-white",
    text: "VISA",
  },
  {
    id: "mastercard",
    label: "Mastercard",
    className: "bg-charcoal text-white",
    text: "MC",
  },
  {
    id: "amex",
    label: "American Express",
    className: "bg-[#006fcf] text-white",
    text: "AMEX",
  },
] as const;

export function PaymentCardBrands({ compact }: { compact?: boolean }) {
  return (
    <ul
      className={`flex flex-wrap items-center gap-2 ${compact ? "" : "mt-1"}`}
      aria-label="Accepted cards: Visa, Mastercard, American Express"
    >
      {brands.map((b) => (
        <li key={b.id}>
          <span
            className={`inline-flex items-center justify-center rounded font-sans font-bold tracking-wider ${
              compact ? "h-7 min-w-[3.25rem] px-2 text-[9px]" : "h-9 min-w-[3.75rem] px-2.5 text-[10px]"
            } ${b.className}`}
          >
            {b.text}
          </span>
        </li>
      ))}
    </ul>
  );
}