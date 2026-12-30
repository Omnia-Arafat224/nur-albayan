import type { MetadataRoute } from "next";

import { siteUrl } from "@/modules/site/seo";

/**
 * Search engines may read every page; the API and the sign-in's return address hold nothing to list. Private pages say
 * "noindex" themselves, which a search engine can only see if it may open them, so they are not shut out here.
 */
export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/auth/"] },
    sitemap: base && `${base}/sitemap.xml`,
  };
}
