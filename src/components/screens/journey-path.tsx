"use client";

import { useState } from "react";

import Link from "@/components/app/link";
import { useT } from "@/components/app/app-data";
import { Icon } from "@/components/book/icon";
import type { LessonListItem } from "@/modules/content/service";

import type { Home } from "./home-parts";
import { isDone } from "./journey";

/** A stage's short name for its station: what follows "Unit 1:", else the whole title. */
const shortName = (title: string) => title.split(/[:：]/).pop()!.trim() || title;

/** Pages as numbered tiles: read, the one to go on from, and (in a class) the one the class is on. */
export function PageTiles({ home, pages, classPage }: { home: Home; pages: LessonListItem[]; classPage?: number | null }) {
  const t = useT();
  return (
    <ol className="nb-plain nb-num-grid">
      {pages.map((p) => {
        const done = isDone(home.me, p.bookPage);
        const room = classPage === p.bookPage;
        const here = room || (classPage === undefined && home.next?.bookPage === p.bookPage);
        const say = room ? t("home.classHere") : done ? t("home.legendDone") : here ? t("home.hereNow") : null;
        return (
          <li key={p.bookPage}>
            <Link
              href={t.href(`/cards/${p.bookPage}`)}
              className="nb-num-tile nb-tr-press"
              data-done={done && !room ? "" : undefined}
              data-here={here ? "" : undefined}
              aria-current={here ? "step" : undefined}
              aria-label={`${t("cards.pageName", { page: t.num(p.bookPage) })}: ${p.title}${say ? ` · ${say}` : ""}`}
            >
              <b aria-hidden="true">{t.num(p.bookPage)}</b>
              {say && (
                <span className="nb-small" aria-hidden="true">
                  {say}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

/** The book as a journey of stations, one per stage; a station shows its pages under the path. */
export function Journey({ home }: { home: Home }) {
  const t = useT();
  const { me, stages, lessons, currentStage } = home;
  const [picked, setPicked] = useState<number | null>(null);
  const station = stages.find((st) => st.position === (picked ?? currentStage?.position)) ?? stages[0];
  return (
    <section className="nb-journey" aria-labelledby="nb-journey-title">
      <div className="nb-home-head">
        <h2 id="nb-journey-title" className="nb-h2 nb-m0">
          {t("home.journey")}
        </h2>
        <span className="nb-muted">
          {t("home.journeyHint", { pages: t("cards.pages", { n: lessons.length }), n: t.num(stages.length) })}
        </span>
      </div>
      <ol className="nb-plain nb-stations">
        {stages.map((st, i) => {
          const pages = st.units.flatMap((u) => u.pages);
          const done = pages.filter((p) => isDone(me, p.bookPage)).length;
          const all = done === pages.length && pages.length > 0;
          const here = st.position === currentStage?.position;
          return (
            <li key={st.position}>
              <button
                type="button"
                className="nb-station nb-tr-press"
                aria-pressed={station?.position === st.position}
                aria-label={`${st.title}: ${t("home.doneOf", { done: t.num(done), total: t.num(pages.length) })}`}
                data-done={all ? "" : undefined}
                data-here={here ? "" : undefined}
                onClick={() => setPicked(st.position)}
              >
                <span className="nb-station-dot" aria-hidden="true">
                  {all ? <Icon name="check" size={22} colours={{ fill: "color.success", line: "color.surface" }} /> : t.num(i + 1)}
                </span>
                <span className="nb-station-name" aria-hidden="true">
                  {shortName(st.title)}
                </span>
                <span className="nb-station-count" aria-hidden="true">
                  {t("home.doneOf", { done: t.num(done), total: t.num(pages.length) })}
                </span>
                {here && (
                  <span className="nb-station-here" aria-hidden="true">
                    {t("home.hereNow")}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
      {station && (
        <div className="nb-card nb-station-pages" aria-live="polite">
          <h3 className="nb-h3 nb-m0">{station.title}</h3>
          <PageTiles home={home} pages={station.units.flatMap((u) => u.pages)} />
        </div>
      )}
    </section>
  );
}
