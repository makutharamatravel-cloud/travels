type Props = {
  /** ꦩꦏꦸꦛꦫꦩ (Makutharama) or ꦤꦸꦱꦤ꧀ꦠꦫ (Nusantara) */
  script?: "makutharama" | "nusantara";
  className?: string;
  /** Jawi companion line */
  jawi?: boolean;
};

const JAVA = {
  makutharama: "ꦩꦏꦸꦛꦫꦩ",
  nusantara: "ꦤꦸꦱꦤ꧀ꦠꦫ",
} as const;

export function JavaneseWatermark({
  script = "nusantara",
  className = "",
  jawi = true,
}: Props) {
  return (
    <div
      className={`pointer-events-none select-none ${className}`}
      aria-hidden
    >
      <p className="font-javanese text-[clamp(4rem,22vw,11rem)] leading-none text-gold/[0.07]">
        {JAVA[script]}
      </p>
      {jawi && (
        <p className="font-jawi mt-2 text-[clamp(1.25rem,4vw,2.25rem)] tracking-wide text-gold/[0.06]">
          ماكوتاراما
        </p>
      )}
    </div>
  );
}