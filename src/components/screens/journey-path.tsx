"use client";

import { useState } from "react";

import Link from "@/components/app/link";
import { useT } from "@/components/app/app-data";
import { Clay } from "@/components/book/clay";
import { tokenVar } from "@/components/book/word";
import type { LessonListItem } from "@/modules/content/service";

import { stageMark, type Home } from "./home-parts";
import { isDone } from "./journey";

/** A stage's short name for its station: what follows "Unit 1:", else the whole title. */
const shortName = (title: string) => title.split(/[:：]/).pop()!.trim() || title;

/** On a narrow screen the path scrolls sideways: it opens on the reader's own station, without moving the page. */
const showStation = (station: HTMLElement | null) => {
  const box = station?.closest(".nb-stations");
  if (!station || !box) return;
  const [a, b] = [station.getBoundingClientRect(), box.getBoundingClientRect()];
  box.scrollLeft += a.left + a.width / 2 - (b.left + b.width / 2);
};

/** The pages of letters with pictures, each with one of its own. */
const PICTURES: Record<number, "camel" | "giraffe" | "butterfly"> = { 3: "camel", 4: "giraffe", 5: "butterfly" };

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
              {PICTURES[p.bookPage] && <Clay name={PICTURES[p.bookPage]} width={40} />}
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
      <div className="nb-stations">
        <div className="nb-stations-in">
        <svg className="nb-stations-path" viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 30 C60 0 100 60 160 30 S260 0 320 30 S420 60 480 30 S580 0 640 30 S740 60 800 30 S900 0 1000 30" />
        </svg>
      <ol className="nb-plain">
        {stages.map((st) => {
          const mark = stageMark(stages, st.position);
          const pages = st.units.flatMap((u) => u.pages);
          const done = pages.filter((p) => isDone(me, p.bookPage)).length;
          const here = st.position === currentStage?.position;
          return (
            <li
              key={st.position}
              style={{ "--unit": tokenVar(mark.colour), "--read": `${pages.length ? (done / pages.length) * 100 : 0}%` } as React.CSSProperties}
            >
              <button
                type="button"
                ref={here ? showStation : undefined}
                className="nb-station nb-tr-press"
                aria-pressed={station?.position === st.position}
                aria-label={`${st.title}: ${t("home.doneOf", { done: t.num(done), total: t.num(pages.length) })}`}
                data-here={here ? "" : undefined}
                onClick={() => setPicked(st.position)}
              >
                <span className="nb-station-dot" aria-hidden="true">
                  <b>{mark.unit === null ? shortName(st.title).replace(/^the /i, "").charAt(0).toUpperCase() : t.num(mark.unit)}</b>
                  {here && <Clay name="giraffe" width={40} />}
                </span>
                <span className="nb-station-name" aria-hidden="true">
                  {shortName(st.title)}
                </span>
                <span className="nb-station-count" aria-hidden="true">
                  {t("home.doneOf", { done: t.num(done), total: t.num(pages.length) })}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
        </div>
      </div>
      {station && (
        <div
          className="nb-card nb-station-pages"
          aria-live="polite"
          style={{ "--unit": tokenVar(stageMark(stages, station.position).colour) } as React.CSSProperties}
        >
          <h3 className="nb-h3 nb-m0">{station.title}</h3>
          <PageTiles home={home} pages={station.units.flatMap((u) => u.pages)} />
        </div>
      )}
    </section>
  );
}
