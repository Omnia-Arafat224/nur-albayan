"use client";

import Link from "@/components/app/link";
import { useState } from "react";

import { useT } from "@/components/app/app-data";
import { Select } from "@/components/book/controls";
import { Dua } from "@/components/book/dua";
import { Icon } from "@/components/book/icon";
import { Button } from "@/components/book/ui";
import { pageScan } from "@/modules/book/page-image";
import { useDevice, writeDevice } from "@/modules/progress/store";

import { GoToPage, ReviewBand, type Home } from "./home-parts";
import { isDone } from "./journey";

/** A stage's short name for its station: what follows "Unit 1:", else the whole title. */
const shortName = (title: string) => title.split(/[:：]/).pop()!.trim() || title;

/**
 * A learner's home (the Main board): the page to go on from in a big card, help to start (the placement test) and to
 * keep the progress (an account), a page to open by its number, and the book as a journey of stations, one per
 * stage; a station shows its pages under the path.
 */
export function LearnerHome({ home }: { home: Home }) {
  const t = useT();
  const device = useDevice();
  const { me, stages, next, started, lessons, currentStage, signedIn } = home;
  const [picked, setPicked] = useState<number | null>(null);
  const station = stages.find((st) => st.position === (picked ?? currentStage?.position)) ?? stages[0];
  const target = next ?? (me?.placement ? lessons.find((l) => l.bookPage === me.placement!.start) : undefined) ?? lessons[0];
  const targetStage = target && stages.find((st) => st.units.some((u) => u.pages.includes(target)));
  const stagePages = targetStage?.units.flatMap((u) => u.pages) ?? [];
  const stageDone = stagePages.filter((p) => isDone(me, p.bookPage)).length;
  const scan = target ? pageScan(target.bookPage, true) : null;
  // The readers on this device, to switch between.
  const readers = device.profiles.map((p) => ({ value: p.id, label: p.name }));

  return (
    <main className="nb-page nb-cards-home nb-home">
      <h1 className="nb-sr-only">{t("cards.title")}</h1>
      <div className="nb-home-top">
        {target && (
          <section className="nb-hero-go nb-anim-rise" aria-labelledby="nb-hero-title">
            <div className="nb-hero-go-text">
              <span className="nb-hero-go-tag">{started ? t("home.goOnTag") : t("home.startTag")}</span>
              <h2 id="nb-hero-title" className="nb-hero-go-title nb-book-text" lang="ar">
                {target.title}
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
                <Button kind="yellow" icon="forward" href={t.href(`/cards/${target.bookPage}`)} className="nb-w-auto">
                  {started ? t("home.goOn") : t("home.start")}
                </Button>
                <Link href={t.href(`/cards/${target.bookPage}?view=page`)} className="nb-btn nb-hero-go-alt nb-w-auto">
                  <Icon name="grid-3" size={20} colours={{ fill: "color.action.ink", line: "color.action.ink" }} />
                  <span>{t("cards.wholePage")}</span>
                </Link>
              </span>
            </div>
            <span className="nb-hero-go-pic" aria-hidden="true">
              {scan ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={scan} alt="" />
              ) : (
                <Icon name="book" size={72} />
              )}
            </span>
          </section>
        )}

        <div className="nb-home-side">
          {!started && (
            <section className="nb-card nb-side-card" aria-labelledby="nb-side-place">
              <span className="nb-side-icon" aria-hidden="true">
                <Icon name="flag" size={36} />
              </span>
              <span className="nb-side-text">
                <h2 id="nb-side-place" className="nb-h3 nb-m0">
                  {me?.placement ? t("placement.suggest", { page: me.placement.start }) : t("home.placeTitle")}
                </h2>
                <span className="nb-muted nb-small">{me?.placement ? t("placement.only") : t("home.placeText")}</span>
                <Link href={t.href("/placement")} className="nb-btn nb-btn-soft nb-w-auto">
                  {me?.placement ? t("placement.retake") : t("placement.take")}
                </Link>
              </span>
            </section>
          )}
          {!signedIn && (
            <section className="nb-card nb-side-card" aria-labelledby="nb-side-save">
              <span className="nb-side-icon nb-side-icon-pink" aria-hidden="true">
                <Icon name="heart" size={36} />
              </span>
              <span className="nb-side-text">
                <h2 id="nb-side-save" className="nb-h3 nb-m0">
                  {t("home.saveTitle")}
                </h2>
                <span className="nb-muted nb-small">{t("home.saveText")}</span>
                <Link href={t.href("/sign-in")} className="nb-btn nb-btn-soft nb-w-auto">
                  {t("home.save")}
                </Link>
              </span>
            </section>
          )}
          {readers.length > 1 && me && (
            <section className="nb-card nb-side-card">
              <Select
                label={t("cards.reader")}
                value={me.id}
                options={readers}
                onChange={(id) => writeDevice({ ...device, activeId: id })}
              />
            </section>
          )}
        </div>
      </div>

      <div className="nb-card nb-go-bar">
        <GoToPage lessons={lessons} wide />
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

      <ReviewBand home={home} />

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
            <ol className="nb-plain nb-num-grid">
              {station.units
                .flatMap((u) => u.pages)
                .map((p) => {
                  const done = isDone(me, p.bookPage);
                  const here = next?.bookPage === p.bookPage;
                  return (
                    <li key={p.bookPage}>
                      <Link
                        href={t.href(`/cards/${p.bookPage}`)}
                        className="nb-num-tile nb-tr-press"
                        data-done={done ? "" : undefined}
                        data-here={here ? "" : undefined}
                        aria-current={here ? "step" : undefined}
                        aria-label={`${t("cards.pageName", { page: t.num(p.bookPage) })}: ${p.title}${done ? ` · ${t("home.legendDone")}` : ""}`}
                      >
                        <b aria-hidden="true">{t.num(p.bookPage)}</b>
                        {(done || here) && (
                          <span className="nb-small" aria-hidden="true">
                            {done ? t("home.legendDone") : t("home.hereNow")}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
            </ol>
          </div>
        )}
      </section>
      <Dua />
    </main>
  );
}
