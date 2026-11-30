import { SectionIntro } from "@/components/layout/SectionIntro";

type Props = {
  eyebrow: string;
  title: string;
  titleScript?: string;
  subtitle?: string;
  className?: string;
  align?: "left" | "center";
  bordered?: boolean;
};

/** Page-level hero copy — same scale as section headers site-wide. */
export function PageIntro({
  eyebrow,
  title,
  titleScript,
  subtitle,
  className = "",
  align = "left",
  bordered = true,
}: Props) {
  return (
    <SectionIntro
      as="h1"
      eyebrow={eyebrow}
      title={title}
      titleScript={titleScript}
      subtitle={subtitle}
      align={align}
      bordered={bordered}
      className={className}
    />
  );
}