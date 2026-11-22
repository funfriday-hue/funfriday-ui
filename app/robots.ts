import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/review", "/audit", "/create", "/room"],
    },
    sitemap: "https://funfriday.co.in/sitemap.xml",
  };
}
