"use client";

import { WelcomeTour } from "@/components/app/tours";
import { Avatar } from "@/components/app/header";
import { useT } from "@/components/app/app-data";
import { SiteFooter } from "@/components/app/site-footer";
import { Icon } from "@/components/book/icon";
import { Tag } from "@/components/book/parts";
import { Button } from "@/components/book/ui";

import { useParentViewer } from "@/components/staff/reader-chip";

import { BookLists, GoToPage, ReviewBand, type Home } from "./home-parts";

/**
 * A teacher's home (the TeachHome board), and a parent's with their child (PHome): kept calm. One row says who they read with and where that student goes on,
 * then the whole book as folding units of page tiles, as the old site had. With no student picked, the row says to
 * pick one in the header (the one place a teacher picks a student).
 */
export function TeacherHome({ home, rulePages }: { home: Home; rulePages: number[] }) {
  const t = useT();
  const { me, of, next, nextCard, lessons } = home;
  const page = (next ?? lessons[0])?.bookPage ?? 1;
  const child = useParentViewer() ? "Child" : "";
  return (
    <main className="nb-page nb-cards-home nb-home">
      <section className="nb-card nb-with-row nb-anim-rise" aria-label={t(`home.withLabel${child}`)}>
        {me && of ? (
          <>
            <Avatar profile={me} />
            <span className="nb-with-text">
              <b className="nb-with-name">{t("home.readingWith", { name: of })}</b>
              <span className="nb-muted nb-small">
                {next
                  ? t(nextCard ? "home.halfPage" : "home.nextPage", { page: t.num(next.bookPage), title: next.title })
                  : t("home.notStarted")}
              </span>
            </span>
            <Button
              kind="yellow"
              icon="forward"
              href={t.href(home.pagePath(page))}
              className="nb-w-auto"
            >
              {nextCard
                ? t("home.goOnCard", { page: t.num(page), n: t.num(nextCard) })
                : t("home.goOnAt", { page: t.num(page) })}
            </Button>
            {/* A student who has not read yet can take the placement test first, as before. */}
            {!home.started && (
              <Button kind="soft" icon="flag" href={t.href("/placement")} className="nb-w-auto">
                {me.placement ? t("placement.retake") : t("placement.forName", { name: of })}
              </Button>
            )}
          </>
        ) : (
          <>
            <span className="nb-with-icon" aria-hidden="true">
              <Icon name="profile" size={28} tone="sky" />
            </span>
            <span className="nb-with-text">
              <b className="nb-with-name">{t(`home.pickTitle${child}`)}</b>
              <span className="nb-muted nb-small">{t(`home.pickText${child}`)}</span>
            </span>
          </>
        )}
      </section>

      <div className="nb-home-head">
        <h1 className="nb-h2 nb-m0">{t("cards.title")}</h1>
        <Tag palette="lavender">
          <Icon name="cards" size={18} /> {t("cards.pages", { n: lessons.length })}
        </Tag>
        <span className="nb-home-head-end">
          <GoToPage lessons={lessons} />
        </span>
      </div>

      <ReviewBand home={home} />
      <BookLists home={home} rulePages={rulePages} />
      {/* The dedication and our contacts, once at the foot of the book's index rather than on every page. */}
      <SiteFooter />
      {/* A teacher's first visit: who to read with, the book, a lesson, the games and the dashboard. */}
      <WelcomeTour />
    </main>
  );
}
