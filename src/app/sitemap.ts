import type { MetadataRoute } from "next";

import { connection } from "next/server";

import { openPages, siteUrl } from "@/modules/site/seo";

/** The pages search engines may list, made per request: it follows what the administrator opens to visitors. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const base = siteUrl();
  return base ? openPages(base) : [];
}
