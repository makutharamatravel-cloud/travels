"use client";

import { SiteNavLink, type SiteNavItem } from "@/components/nav/SiteNavLink";
import { useNavActive } from "@/components/nav/useNavActive";

type Props = {
  nav: readonly SiteNavItem[];
  variant?: "desktop" | "bar";
  tone?: "dark" | "light";
};

export function HeaderNav({ nav, variant = "desktop", tone = "dark" }: Props) {
  const { isActive } = useNavActive(nav);

  return (
    <>
      {nav.map((item) => (
        <SiteNavLink
          key={`${item.href}-${item.label}`}
          item={item}
          active={isActive(item)}
          variant={variant === "bar" ? "bar" : "desktop"}
          tone={tone}
        />
      ))}
    </>
  );
}