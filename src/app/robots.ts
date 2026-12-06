import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", "/book", "/booking", "/orders", "/login", "/payment-proofs"],
    },
    sitemap: `${siteOrigin()}/sitemap.xml`,
  };
}
