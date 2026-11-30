import { GununganSilhouette } from "@/components/decor/GununganSilhouette";
import type { ReactNode } from "react";

type Props = {
  eyebrow: string;
  title?: string;
  titleScript?: string;
  subtitle?: string;
  aside?: ReactNode;
  as?: "h1" | "h2";
  align?: "left" | "center";
  bordered?: boolean;
  subtitleClamp?: boolean;
  className?: string;
};

/** Matches Popular Tours section header — shared across homepage blocks. */
export function SectionIntro({
  eyebrow,
  title,
  titleScript,
  subtitle,
  aside,
  as: TitleTag = "h2",
  align = "left",
  bordered = true,
  subtitleClamp = false,
  className = "",
}: Props) {
  const centered = align === "center";

  const shell = bordered
    ? centered
      ? "mx-auto max-w-xl border-l-0 pl-0 text-center"
      : "flex flex-wrap items-end justify-between gap-3 border-l-2 border-gold/75 pl-3 sm:pl-4"
    : centered
      ? "mx-auto max-w-xl text-center"
      : "max-w-xl";

  const eyebrowRow = centered ? "flex items-center justify-center gap-1.5" : "flex items-center gap-1.5";

  return (
    <header className={`${shell} ${className}`.trim()}>
      <div className={`min-w-0 ${aside ? "max-w-xl" : ""}`}>
        <div className={eyebrowRow}>
          <GununganSilhouette animate={false} className="h-5 w-4 shrink-0 text-gold/70" />
          <p className="laora-section-eyebrow">{eyebrow}</p>
        </div>
        {title ? (
          <TitleTag className="laora-section-title">
            {titleScript ? (
              <span className="laora-section-title-script" lang="jv">
                {titleScript}
              </span>
            ) : null}
            {titleScript ? " " : null}
            {title}
          </TitleTag>
        ) : null}
        {subtitle ? (
          <p className={`laora-section-subtitle${subtitleClamp ? " line-clamp-2" : ""}`}>{subtitle}</p>
        ) : null}
      </div>
      {aside ? <div className="shrink-0">{aside}</div> : null}
    </header>
  );
}