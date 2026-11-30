type GlyphId = "tag" | "people" | "area" | "plane" | "pin" | "clock";

const GLYPHS: GlyphId[] = ["tag", "people", "area", "plane", "pin", "clock"];

export function CityFactGlyph({ index, className = "" }: { index: number; className?: string }) {
  const id = GLYPHS[index % GLYPHS.length] ?? "tag";
  return (
    <svg
      className={className}
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      {id === "tag" && (
        <path
          d="M4 4h7l9 9-7 7-9-9V4z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      )}
      {id === "people" && (
        <>
          <circle cx="9" cy="8" r="3" stroke="currentColor" strokeWidth="1.6" />
          <path
            d="M3 20c0-4 2.7-6 6-6s6 2 6 6"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M16 7.5a2.5 2.5 0 1 1 0 5"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path d="M19 20c0-2.8-1.5-4.5-3.5-5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </>
      )}
      {id === "area" && (
        <path
          d="M4 6.5 12 3l8 3.5v11L12 21 4 17.5v-11z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      )}
      {id === "plane" && (
        <path
          d="M3 12h5l2.5-7 2 14 2.5-5H21"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {id === "pin" && (
        <>
          <path
            d="M12 21s7-4.5 7-11a7 7 0 1 0-14 0c0 6.5 7 11 7 11z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="10" r="2.2" fill="currentColor" />
        </>
      )}
      {id === "clock" && (
        <>
          <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.6" />
          <path d="M12 7.5V12l3.5 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}