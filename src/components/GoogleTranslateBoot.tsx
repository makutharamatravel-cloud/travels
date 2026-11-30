"use client";

import { useEffect, useRef } from "react";
import { GOOGTRANS_COOKIE } from "@/i18n/config";
import type { LanguageDefinition } from "@/lib/i18n/languages";
import { getLanguageDefinition, googleTranslateTarget, isNativeLanguage } from "@/lib/i18n/languages";
import {
  desiredGoogTransValue,
  googTransSatisfies,
  readGoogTransCookie,
} from "@/lib/i18n/googtrans-cookie";

declare global {
  interface Window {
    googleTranslateElementInit?: () => void;
    google?: {
      translate: {
        TranslateElement: new (
          options: {
            pageLanguage: string;
            includedLanguages?: string;
            autoDisplay?: boolean;
            layout?: number;
          },
          elementId: string,
        ) => void;
      };
    };
  }
}

type Props = {
  visitorLang: string;
  googleIncludedCsv: string;
  contentBase: "en" | "id";
};

const SCRIPT_ID = "google-translate-script";
const ELEMENT_ID = "google_translate_element";

export function GoogleTranslateBoot({ visitorLang, googleIncludedCsv, contentBase }: Props) {
  const booted = useRef(false);

  useEffect(() => {
    if (isNativeLanguage(visitorLang)) {
      if (typeof document !== "undefined") {
        if (readGoogTransCookie()) {
          document.cookie = `${GOOGTRANS_COOKIE}=;path=/;max-age=0`;
        }
        document.documentElement.classList.remove("gt-active");
        document.documentElement.removeAttribute("translate");
      }
      return;
    }

    document.documentElement.classList.add("gt-active");
    document.documentElement.setAttribute("lang", visitorLang);

    const from = contentBase;
    const to = googleTranslateTarget(visitorLang) ?? getLanguageDefinition(visitorLang)?.googleCode;
    if (!to) return;
    const googTrans = desiredGoogTransValue(contentBase, visitorLang);
    if (!googTrans) return;

    const existing = readGoogTransCookie();
    if (!googTransSatisfies(existing, contentBase, visitorLang)) {
      const syncKey = `googtrans-sync:${visitorLang}:${contentBase}`;
      if (!existing && !sessionStorage.getItem(syncKey)) {
        sessionStorage.setItem(syncKey, "1");
        document.cookie = `${GOOGTRANS_COOKIE}=${googTrans};path=/;max-age=${60 * 60 * 24 * 365};samesite=lax`;
        window.location.reload();
        return;
      }
    }

    if (booted.current) return;
    booted.current = true;

    window.googleTranslateElementInit = () => {
      const host = document.getElementById(ELEMENT_ID);
      if (!host || !window.google?.translate?.TranslateElement) return;
      host.innerHTML = "";
      new window.google.translate.TranslateElement(
        {
          pageLanguage: from,
          includedLanguages: googleIncludedCsv || undefined,
          autoDisplay: false,
        },
        ELEMENT_ID,
      );
    };

    if (document.getElementById(SCRIPT_ID)) {
      window.googleTranslateElementInit?.();
      return;
    }

    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
    script.async = true;
    document.body.appendChild(script);
  }, [visitorLang, googleIncludedCsv, contentBase]);

  return <div id={ELEMENT_ID} className="sr-only" aria-hidden />;
}