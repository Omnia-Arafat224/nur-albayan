import { notFound } from "next/navigation";

import { CardsLesson } from "@/components/screens/cards-lesson";
import { pageParam } from "@/lib/api";
import { cardAudioFor } from "@/modules/content/card-audio";
import { ruleSlides } from "@/modules/content/rules";
import { pageText, pageTitle } from "@/modules/i18n/title";
import { cachedFirstWords, cachedLesson, cachedLessons } from "@/modules/site/cached";
import { learnUnits, plainTitle } from "@/modules/site/learn";
import { openMeta, trail } from "@/modules/site/seo";

export async function generateMetadata(props: PageProps<"/[locale]/cards/[page]">) {
  const { locale, page } = await props.params;
  const n = pageParam.safeParse(page);
  const lesson = n.success ? (await cachedLessons(locale)).find((l) => l.bookPage === n.data) : undefined;
  if (!lesson) return pageTitle(locale, "lesson.pageTag", { page });
  // The part of the unit names the page better than its printed title: many pages are only called "Revision".
  const part = [lesson.unitTitle ?? lesson.title, locale === "ar" ? lesson.lessonTag : null];
  // Short words only: a lone letter says nothing here, and a verse is never cut to fit a description.
  const words = (await cachedFirstWords([lesson.bookPage], 12))
    .filter((w) => !w.segments.some((x) => x.cellBreakAfter))
    .map((w) => w.segments.map((x) => x.text).join("").trim())
    .filter((x) => plainTitle(x).length > 1 && plainTitle(x).length < 16)
    .slice(0, 5);
  const said = {
    page: lesson.bookPage,
    title: part.flatMap((x) => (x ? [plainTitle(x)] : [])).join(" · "),
    words: words.join(" · "),
  };
  return openMeta({
    locale,
    path: `/cards/${lesson.bookPage}`,
    title: await pageText(locale, "seo.page.title", said),
    description: await pageText(locale, words.length ? "seo.page.words" : "seo.page.text", said),
    whole: true,
  });
}

/** One page of the book: its menu, the full page, its rules and the challenge card by card. */
export default async function Page(props: PageProps<"/[locale]/cards/[page]">) {
  const { locale, page } = await props.params;
  const { view } = await props.searchParams;
  const n = pageParam.safeParse(page);
  if (!n.success) notFound();
  const [lesson, list] = await Promise.all([cachedLesson(n.data, locale), cachedLessons(locale)]);
  if (!lesson) notFound();
  const pages = list.map((l) => l.bookPage);
  const at = pages.indexOf(lesson.bookPage);
  const unit = learnUnits(locale).find((u) => u.stage === lesson.stagePosition);
  const path = trail(locale, [
    { name: await pageText(locale, "brand.name"), path: "" },
    ...(unit ? [{ name: unit.name, path: `/learn/${unit.slug}` }] : []),
    { name: await pageText(locale, "learn.page", { page: lesson.bookPage }), path: `/cards/${lesson.bookPage}` },
  ]);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: path }} />
      <CardsLesson
        key={lesson.bookPage}
        lesson={lesson}
        slides={ruleSlides(lesson.bookPage, locale)}
        startOnPage={view === "page"}
        startOnCard={view === "card"}
        cardAudio={cardAudioFor(lesson)}
        prev={at > 0 ? pages[at - 1] : null}
        next={at >= 0 ? (pages[at + 1] ?? null) : null}
      />
    </>
  );
}
