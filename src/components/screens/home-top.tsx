"use client";

import Link from "@/components/app/link";
import { useT } from "@/components/app/app-data";
import { Clay } from "@/components/book/clay";
import { Icon } from "@/components/book/icon";
import { Button } from "@/components/book/ui";
import type { LessonListItem } from "@/modules/content/service";

import { GoToPage, type Home } from "./home-parts";
import { isDone } from "./journey";

/**
 * The page to read now in a big card: the one the learner goes on from (else where the placement test said, else the
 * first), or in a class the page the class is on (`page`, with its own `tag`).
 */
export function HomeHero({ home, page, tag }: { home: Home; page?: LessonListItem; tag?: string }) {
  const t = useT();
  const { me, stages, next, started, lessons } = home;
  const target =
    page ?? next ?? (me?.placement ? lessons.find((l) => l.bookPage === me.placement!.start) : undefined) ?? lessons[0];
  if (!target) return null;
  const targetStage = stages.find((st) => st.units.some((u) => u.pages.includes(target)));
  const stagePages = targetStage?.units.flatMap((u) => u.pages) ?? [];
  const stageDone = stagePages.filter((p) => isDone(me, p.bookPage)).length;
  // The last word of the title in gold, as on the board; a title of one word (or one ending in a sign between
  // brackets) stays white.
  const gap = target.title.trim().endsWith(")") ? -1 : target.title.trim().lastIndexOf(" ");
  return (
    <section className="nb-hero-go nb-anim-rise" aria-labelledby="nb-hero-title">
      <div className="nb-hero-go-text">
        <span className="nb-hero-go-tag">{tag ?? t(started ? "home.goOnTag" : "home.startTag")}</span>
        <h2 id="nb-hero-title" className="nb-hero-go-title nb-book-text" lang="ar">
          {gap < 0 ? (
            target.title
          ) : (
            <>
              {target.title.trim().slice(0, gap)} <em>{target.title.trim().slice(gap + 1)}</em>
            </>
          )}
        </h2>
        <span className="nb-hero-go-where">
          {t("home.where", {
            unit: targetStage?.title ?? "",
            page: t.num(target.bookPage),
          })}
        </span>
        {stagePages.length > 1 && (
          <span
            className="nb-hero-dots"
            role="img"
            aria-label={t("home.stageRead", { done: t.num(stageDone), total: t.num(stagePages.length) })}
          >
            {stagePages.map((p) => (
              <i
                key={p.bookPage}
                data-done={isDone(me, p.bookPage) ? "" : undefined}
                data-here={p.bookPage === target.bookPage ? "" : undefined}
              />
            ))}
          </span>
        )}
        {stagePages.length > 1 && (
          <span className="nb-hero-go-count" aria-hidden="true">
            {t("home.stageRead", { done: t.num(stageDone), total: t.num(stagePages.length) })}
          </span>
        )}
        <span className="nb-row nb-wrap">
          <Button kind="yellow" icon="play" href={t.href(home.pagePath(target.bookPage))} className="nb-w-auto">
            {started ? t("home.goOn") : t("home.start")}
          </Button>
          <Link href={t.href(`/cards/${target.bookPage}?view=page`)} className="nb-btn nb-hero-go-alt nb-w-auto">
            <Icon name="grid-3" size={20} colours={{ fill: "color.action.ink", line: "color.action.ink" }} />
            <span>{t("cards.wholePage")}</span>
          </Link>
        </span>
      </div>
      <span className="nb-hero-art" aria-hidden="true">
        <span className="nb-hero-say">{t("home.heroSay", { page: t.num(target.bookPage) })}</span>
        <Clay name="giraffe" width={220} />
      </span>
    </section>
  );
}

/** A page to open by its number, and what the tiles' colours mean. */
export function GoBar({ home }: { home: Home }) {
  const t = useT();
  return (
    <div className="nb-card nb-go-bar">
      <span className="nb-go-icon" aria-hidden="true">
        <Icon name="book" size={24} />
      </span>
      <GoToPage lessons={home.lessons} wide />
      <ul className="nb-plain nb-legend" aria-label={t("home.legend")}>
        <li>
          <i data-done="" aria-hidden="true" /> {t("home.legendDone")}
        </li>
        <li>
          <i data-here="" aria-hidden="true" /> {t("home.hereNow")}
        </li>
        <li>
          <i aria-hidden="true" /> {t("home.legendNot")}
        </li>
      </ul>
    </div>
  );
}
