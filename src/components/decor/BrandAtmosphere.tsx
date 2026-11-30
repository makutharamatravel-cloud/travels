"use client";

import { Suspense } from "react";
import { SplashScreen } from "@/components/decor/SplashScreen";

export function BrandAtmosphere({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>
        <SplashScreen />
      </Suspense>
      <div className="relative z-[1]">{children}</div>
    </>
  );
}