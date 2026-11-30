"use client";

import { useEffect } from "react";

/** Updates `<html lang>` after visitor locale is resolved (root layout stays prerender-safe). */
export function HtmlLangSync({ lang }: { lang: string }) {
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return null;
}