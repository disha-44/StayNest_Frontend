import type { MetadataRoute } from "next";
import { toAbsoluteUrl } from "@/lib/config/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/portal", "/staff", "/platform-admin", "/login"],
      },
    ],
    sitemap: toAbsoluteUrl("/sitemap.xml"),
  };
}
