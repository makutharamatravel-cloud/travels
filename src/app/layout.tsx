import type { Metadata } from "next";
import { Suspense } from "react";
import { BrandAtmosphere } from "@/components/decor/BrandAtmosphere";
import { VisitorRuntimeBoot } from "@/components/i18n/VisitorRuntimeBoot";
import { siteOrigin } from "@/lib/site-url";
import { Cormorant_Garamond, Noto_Naskh_Arabic, Noto_Sans_Javanese, Source_Sans_3 } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const sourceSans = Source_Sans_3({
  variable: "--font-source-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const notoJavanese = Noto_Sans_Javanese({
  variable: "--font-javanese",
  subsets: ["javanese", "latin"],
  weight: ["400", "600"],
});

const notoJawi = Noto_Naskh_Arabic({
  variable: "--font-jawi",
  subsets: ["arabic"],
  weight: ["400", "600"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
  title: "The Grand Voyage | Makutharama Jakarta Tours",
  description:
    "Slow, bespoke Jakarta journeys from Makutharama Puppet Studio—heritage, wayang artistry, and unhurried exploration.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${cormorant.variable} ${sourceSans.variable} ${notoJavanese.variable} ${notoJawi.variable} h-full antialiased`}
    >
      <body className="min-h-full overflow-x-hidden font-sans">
        <Suspense fallback={null}>
          <VisitorRuntimeBoot />
        </Suspense>
        <BrandAtmosphere>{children}</BrandAtmosphere>
      </body>
    </html>
  );
}