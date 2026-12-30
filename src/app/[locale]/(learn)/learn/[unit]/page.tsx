import { notFound } from "next/navigation";

import { LearnUnitPage, type LearnPart } from "@/components/screens/learn";
import { ruleSlides } from "@/modules/content/rules";
import { pageText } from "@/modules/i18n/title";
import { cachedFirstWords, cachedLessons, cachedPlatformSettings } from "@/modules/site/cached";
import { learnUnits, plainTitle } from "@/modules/site/learn";
import { openMeta, trail } from "@/modules/site/seo";

type Props = PageProps<"/[locale]/learn/[unit]">;

/** Words shown from each page, and at most in each part. */
const EACH = 4;
const MOST = 16;

const find = (locale: string, slug: string) => learnUnits(locale).find((u) => u.slug === slug);

export async function generateMetadata(props: Props) {
  const { locale, unit } = await props.params;
  const u = find(locale, unit);
  return u ? openMeta({ locale, path: `/learn/${u.slug}`, title: u.title, description: u.text }) : {};
}

export default async function Page(props: Props) {
  const { locale, unit } = await props.params;
  const u = find(locale, unit);
  if (!u) notFound();
  const lessons = (await cachedLessons(locale)).filter((l) => l.stagePosition === u.stage);
  const [words, settings, home, link] = await Promise.all([
    cachedFirstWords(
      lessons.map((l) => l.bookPage),
      EACH,
    ),
    cachedPlatformSettings(),
    pageText(locale, "brand.name"),
    pageText(locale, "learn.link"),
  ]);
  const parts = new Map<number, LearnPart>();
  for (const l of lessons) {
    const part = parts.get(l.unitPosition) ?? {
      title: plainTitle(l.unitTitle ?? l.title),
      rules: [],
      words: [],
      pages: [],
    };
    part.rules.push(...ruleSlides(l.bookPage, locale).map((x) => x.text));
    // A letter's forms are printed in cells beside their picture; only whole words are shown here.
    part.words.push(...words.filter((w) => w.bookPage === l.bookPage && !w.segments.some((x) => x.cellBreakAfter)));
    // The lesson's number is written in the book's Arabic only.
    part.pages.push({ page: l.bookPage, tag: locale === "ar" ? l.lessonTag : null });
    parts.set(l.unitPosition, part);
  }
  const path = trail(locale, [
    { name: home, path: "" },
    { name: link, path: "/learn" },
    { name: u.name, path: `/learn/${u.slug}` },
  ]);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: path }} />
      <LearnUnitPage
        unit={u}
        parts={[...parts.values()].map((p) => ({ ...p, words: p.words.slice(0, MOST) }))}
        others={learnUnits(locale).filter((x) => x.slug !== u.slug)}
        games={settings.find((r) => r.key === "guests.games")?.value !== false}
      />
    </>
  );
}
