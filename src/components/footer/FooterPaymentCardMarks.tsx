type CardMarkProps = {
  className?: string;
};

function VisaMark({ className = "" }: CardMarkProps) {
  return (
    <svg viewBox="0 0 48 32" className={className} role="img" aria-label="Visa">
      <rect width="48" height="32" rx="4" fill="#fff" />
      <text
        x="24"
        y="21"
        textAnchor="middle"
        fontFamily="ui-sans-serif, system-ui, sans-serif"
        fontSize="13"
        fontWeight="700"
        fontStyle="italic"
        fill="#1434CB"
      >
        VISA
      </text>
    </svg>
  );
}

function MastercardMark({ className = "" }: CardMarkProps) {
  return (
    <svg viewBox="0 0 48 32" className={className} role="img" aria-label="Mastercard">
      <rect width="48" height="32" rx="4" fill="#fff" />
      <circle cx="20" cy="16" r="8" fill="#EB001B" />
      <circle cx="28" cy="16" r="8" fill="#F79E1B" />
      <path fill="#FF5F00" d="M24 9.3a7.7 7.7 0 0 1 0 13.4 7.7 7.7 0 0 1 0-13.4Z" />
    </svg>
  );
}

function AmexMark({ className = "" }: CardMarkProps) {
  return (
    <svg viewBox="0 0 48 32" className={className} role="img" aria-label="American Express">
      <rect width="48" height="32" rx="4" fill="#016FD0" />
      <text
        x="24"
        y="20"
        textAnchor="middle"
        fontFamily="ui-sans-serif, system-ui, sans-serif"
        fontSize="9.5"
        fontWeight="700"
        fill="#fff"
        letterSpacing="0.04em"
      >
        AMEX
      </text>
    </svg>
  );
}

const marks = [
  { id: "visa", Mark: VisaMark },
  { id: "mastercard", Mark: MastercardMark },
  { id: "amex", Mark: AmexMark },
] as const;

export function FooterPaymentCardMarks({ className = "" }: { className?: string }) {
  return (
    <ul className={`flex flex-wrap items-center gap-2 ${className}`} aria-label="Kartu pembayaran">
      {marks.map(({ id, Mark }) => (
        <li key={id}>
          <Mark className="h-8 w-12 rounded border border-parchment/15 shadow-sm" />
        </li>
      ))}
    </ul>
  );
}