import "server-only";

import type { Metadata } from "next";

import { pageText } from "@/modules/i18n/title";

import { cachedLessons, cachedLocales, cachedMessages, cachedPlatformSettings } from "./cached";

/**
 * What search engines and shared links are told. The whole site is kept out of search (the root layout says so) except
 * the pages that ask in with `openMeta`: a private page added later is never listed by mistake.
 */

/** The site's public address (NEXT_PUBLIC_SITE_URL), without a closing slash; nothing on a machine without one. */
export const siteUrl = () => URL.parse(process.env.NEXT_PUBLIC_SITE_URL ?? "")?.origin;

/** The share picture of a language (public/brand/share-*.png); another language takes the Arabic one. */
export const shareImage = (locale: string) => `/brand/share-${locale === "en" ? "en" : "ar"}.png`;

type Open = {
  locale: string;
  /** The page's path after its language: "" for the front page, "/cards/12". */
  path: string;
  title: string;
  description: string;
  /** The title stands alone, without the site's name after it. */
  whole?: boolean;
};

/** The metadata of a page anyone may find: its description, its one address, its twin in each language, its picture. */
export async function openMeta({ locale, path, title, description, whole }: Open): Promise<Metadata> {
  const [locales, messages] = await Promise.all([cachedLocales(), cachedMessages(locale)]);
  const image = { url: shareImage(locale), width: 1200, height: 630, alt: messages.app?.["brand.name"] ?? "" };
  return {
    title: whole ? { absolute: title } : title,
    description,
    robots: { index: true, follow: true },
    alternates: { canonical: `/${locale}${path}`, languages: twins(locales, path) },
    openGraph: {
      type: "website",
      siteName: messages.app?.["brand.name"],
      locale,
      alternateLocale: locales.filter((l) => l.code !== locale).map((l) => l.code),
      url: `/${locale}${path}`,
      title,
      description,
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

/** generateMetadata for an open page with one title and one description. */
export const opened =
  (path: string, titleKey: string, textKey: string) =>
  async ({ params }: { params: Promise<{ locale: string }> }) => {
    const { locale } = await params;
    const [title, description] = await Promise.all([pageText(locale, titleKey), pageText(locale, textKey)]);
    return openMeta({ locale, path, title, description });
  };

/** The same page in every language; "/" picks the visitor's own, so it stands for everybody else. */
function twins(locales: { code: string }[], path: string, base = "") {
  const all = Object.fromEntries(locales.map((l) => [l.code, `${base}/${l.code}${path}`]));
  const main = (locales as { code: string; isDefault?: boolean }[]).find((l) => l.isDefault) ?? locales[0];
  return { ...all, "x-default": path ? all[main.code] : `${base}/` };
}

/**
 * Every address search engines may list. A section the administrator closed to visitors is left out: its pages would
 * only send the search engine to sign in.
 */
export async function openPages(base: string) {
  const [locales, settings] = await Promise.all([cachedLocales(), cachedPlatformSettings()]);
  const closed = (part: string) => settings.find((r) => r.key === `guests.${part}`)?.value === false;
  const main = locales.find((l) => l.isDefault) ?? locales[0];
  const paths = ["", "/cards", "/guide", "/credits"];
  if (!closed("games")) paths.push("/games");
  if (!closed("lessons")) paths.push(...(await cachedLessons(main.code)).map((l) => `/cards/${l.bookPage}`));
  return paths.flatMap((path) =>
    locales.map((l) => ({ url: `${base}/${l.code}${path}`, alternates: { languages: twins(locales, path, base) } })),
  );
}

/** What the site is, in schema.org's words, for the front page. */
export async function siteFacts(locale: string) {
  const [base, name, text] = [
    siteUrl() ?? "",
    await pageText(locale, "brand.name"),
    await pageText(locale, "seo.home.text"),
  ];
  const facts = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": `${base}/#site`, url: `${base}/${locale}`, name, description: text, inLanguage: locale },
      {
        "@type": "WebApplication",
        "@id": `${base}/#app`,
        url: `${base}/${locale}`,
        name,
        description: text,
        applicationCategory: "EducationalApplication",
        operatingSystem: "Web",
        inLanguage: locale,
        image: `${base}${shareImage(locale)}`,
        audience: { "@type": "EducationalAudience", educationalRole: ["student", "teacher", "parent"] },
      },
    ],
  };
  // "<" is escaped, so no text can close the script it stands in.
  return JSON.stringify(facts).replace(/</g, "\\u003c");
}
