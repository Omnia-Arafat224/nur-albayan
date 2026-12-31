"use client";

import Link from "@/components/app/link";
import { useRouter } from "next/navigation";
import { useId, useState, useSyncExternalStore } from "react";

import { announce } from "@/components/app/announce";
import { useApp, useT } from "@/components/app/app-data";
import { useMe } from "@/components/app/account";
import { useStaffReaderName, useStaffViewer } from "@/components/staff/reader-chip";
import { typedNumber } from "@/components/book/number-nav";
import { Icon } from "@/components/book/icon";
import { pillVars, tokenVar } from "@/components/book/word";
import { pageScan } from "@/modules/book/page-image";
import type { LessonListItem } from "@/modules/content/service";
import { active, leftOff, openMistakes } from "@/modules/progress/local";
import { useDevice } from "@/modules/progress/store";

import { bookMap, isDone } from "./journey";

/**
 * What every home of the book (the learner's, the teacher's, a class student's) works from: the stages, the page to
 * go on from, the pages to read again and the words to practise, for the reader on this device.
 */
export function useHome() {
  const { lessons, catalog } = useApp();
  const me = active(useDevice());
  const of = useStaffReaderName();
  const { me: viewer, ready } = useMe();
  // While the account is asked, a teacher seen on this visit keeps the teacher's home, so it does not flash.
  const staff = useStaffViewer();
  const stages = bookMap(lessons);
  // A page left half read is where to go on, at the card they stopped at.
  const place = leftOff(me);
  const half = lessons.find((l) => l.bookPage === place?.page);
  const started = Boolean(half) || Object.values(me?.records ?? {}).some((r) => r.completedCount > 0);
  // Else the first page not done after the last one done (else the first page not done at all).
  const all = stages.flatMap((st) => st.units.flatMap((u) => u.pages));
  const lastDone = all.findLastIndex((p) => isDone(me, p.bookPage));
  const next = half ?? (started
    ? (all.slice(lastDone + 1).find((p) => !isDone(me, p.bookPage)) ?? all.find((p) => !isDone(me, p.bookPage)))
    : undefined);
  // What to read again: the pages read with fewer stars than the most (weakest first), and the words to practise.
  const most = Math.max(0, ...(catalog.scoring?.stars ?? []).map((s) => s.stars));
  const weak = lessons
    .map((l) => ({ l, r: me?.records[String(l.bookPage)] }))
    .filter((x) => x.r && x.r.completedCount > 0 && x.r.stars < most)
    .sort((a, b) => a.r!.stars - b.r!.stars || a.l.bookPage - b.l.bookPage)
    .slice(0, 3);
  const practice = me ? openMistakes(me).length : 0;
  // The reader's current stage: the one holding the page to go on from, else the first.
  const currentStage = (next && stages.find((st) => st.units.some((u) => u.pages.includes(next)))) ?? stages[0];
  return {
    lessons,
    catalog,
    me,
    of,
    stages,
    all,
    started,
    next,
    /** The card to go on from, when `next` was left half read. */
    nextCard: half && place ? place.card : null,
    /** A page's address; the page left half read opens on its card. */
    pagePath: (page: number) => `/cards/${page}${page === half?.bookPage ? "?view=card" : ""}`,
    most,
    weak,
    practice,
    currentStage,
    staff,
    /** The account is known (or a teacher was seen on this visit): which home to draw is settled. */
    settled: ready || staff,
    /** The signed-in student of a class; a learner with an account and no class is not one. */
    studentId: viewer?.className ? (viewer.student?.id ?? null) : null,
    signedIn: Boolean(viewer?.viewer || viewer?.student),
  };
}
export type Home = ReturnType<typeof useHome>;

/** Open a page by its number, typed in the book's digits or Latin ones; an unknown number says so. */
export function GoToPage({ lessons, wide }: { lessons: LessonListItem[]; wide?: boolean }) {
  const t = useT();
  const router = useRouter();
  const id = useId();
  const [goTo, setGoTo] = useState("");
  const [error, setError] = useState(false);
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const n = typedNumber(goTo);
    if (!lessons.some((l) => l.bookPage === n)) {
      setError(true);
      announce(t("cards.goMissing"));
      return;
    }
    router.push(t.href(`/cards/${n}`));
  };
  return (
    <form className={`nb-cards-go${wide ? " nb-cards-go-wide" : ""}`} onSubmit={go}>
      <label className="nb-label" htmlFor={id}>
        {t("home.goTo")}
      </label>
      <span className="nb-cards-go-row">
        <input
          id={id}
          className="nb-input"
          inputMode="numeric"
          autoComplete="off"
          enterKeyHint="go"
          size={4}
          placeholder={t("home.goRange", { first: t.num(lessons[0]?.bookPage ?? 1), last: t.num(lessons.at(-1)?.bookPage ?? 1) })}
          value={goTo}
          aria-invalid={error || undefined}
          aria-describedby={error ? `${id}-err` : undefined}
          onChange={(e) => {
            setGoTo(e.target.value);
            setError(false);
          }}
        />
        <button type="submit" className="nb-btn nb-btn-primary nb-w-auto">
          {t("cards.goOpen")}
        </button>
      </span>
      {error && (
        <span id={`${id}-err`} className="nb-error nb-small">
          {t("cards.goMissing")}
        </span>
      )}
    </form>
  );
}

/** The pages read with fewer stars than the most, and the words waiting in the practice box. */
export function ReviewBand({ home }: { home: Home }) {
  const t = useT();
  const { weak, practice, most, of } = home;
  if (weak.length === 0 && practice === 0) return null;
  return (
    <section className="nb-card nb-review-band nb-anim-rise" aria-labelledby="nb-review-title">
      <h2 className="nb-h3 nb-m0" id="nb-review-title">
        {t("review.title")}
      </h2>
      {weak.length > 0 && (
        <ul className="nb-plain nb-review-list">
          {weak.map(({ l, r }) => (
            <li key={l.slug}>
              <Link href={t.href(`/cards/${l.bookPage}`)} className="nb-review-row nb-tr-press">
                {/* Seen at a glance; a screen reader hears the page number once, in the line under the title. */}
                <span className="nb-review-page" aria-hidden="true" style={pillVars("peach")}>
                  {t.num(l.bookPage)}
                </span>
                <span className="nb-review-text">
                  <b className="nb-book-text" lang="ar">
                    {l.title}
                  </b>
                  <span className="nb-muted nb-small">
                    {t("review.page", { page: t.num(l.bookPage) })} ·{" "}
                    {t("review.times", { n: t.num(r!.completedCount) })}
                  </span>
                </span>
                <span
                  className="nb-review-stars"
                  role="img"
                  aria-label={t("review.stars", { n: t.num(r!.stars), total: t.num(most) })}
                >
                  {Array.from({ length: most }, (_, i) => (
                    <Icon key={i} name="star" size={20} tone={i < r!.stars ? undefined : "yellow"} />
                  ))}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {practice > 0 && (
        <p className="nb-row nb-wrap nb-center-y nb-m0">
          <span className="nb-muted">{t("review.bankText", { n: t.num(practice) })}</span>
          <Link href={t.href("/words?part=practice")} className="nb-btn nb-btn-soft nb-w-auto">
            <Icon name="box" size={22} /> {of ? t("review.toBankOf", { name: of }) : t("review.toBank")}
          </Link>
        </p>
      )}
    </section>
  );
}

/**
 * One page of the book as a tile: its printed picture (so a teacher knows it at a glance), "Page N", its title, the
 * card count and stars. A page read gets a big check seal and "Read"; the page to go on from says "Here now".
 */
export function PageTile({
  page,
  home,
  rules,
  index = 0,
}: {
  page: LessonListItem;
  home: Home;
  rules: boolean;
  index?: number;
}) {
  const t = useT();
  const record = home.me?.records[String(page.bookPage)];
  const done = isDone(home.me, page.bookPage);
  const here = home.next?.bookPage === page.bookPage;
  const scan = pageScan(page.bookPage, true);
  return (
    <Link
      href={t.href(`/cards/${page.bookPage}`)}
      className="nb-page-tile nb-tr-press nb-anim-rise"
      style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
      data-done={done ? "" : undefined}
      data-here={here ? "" : undefined}
      aria-current={here ? "step" : undefined}
    >
      <span className="nb-page-tile-pic" aria-hidden="true">
        {scan ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={scan} alt="" loading="lazy" />
        ) : (
          <Icon name="book" size={30} />
        )}
      </span>
      {done && (
        <span className="nb-page-tile-seal" aria-hidden="true">
          <Icon name="check" size={22} colours={{ fill: "color.success", line: "color.success", accent: "color.surface" }} />
        </span>
      )}
      <span className="nb-page-tile-text">
        <span className="nb-page-tile-top">
          <b className="nb-page-tile-name">{t("cards.pageName", { page: t.num(page.bookPage) })}</b>
          {done && <span className="nb-page-tile-badge">{t("home.read")}</span>}
          {here && <span className="nb-page-tile-badge nb-page-tile-here">{t("home.hereNow")}</span>}
        </span>
        <span className="nb-page-tile-title" lang="ar">
          {page.title}
        </span>
        <span className="nb-page-tile-foot">
          <span>{page.drillable > 0 ? t("cards.count", { n: page.drillable }) : t("cards.wholePage")}</span>
          {rules && <span className="nb-page-tile-rule">{t("cards.rulesTag")}</span>}
          {record && record.stars > 0 && (
            <span className="nb-page-tile-stars" role="img" aria-label={t("cards.stars", { n: record.stars })}>
              {[0, 1, 2].map((i) => (
                <Icon key={i} name="star" size={16} tone={i < record.stars ? undefined : "gray"} />
              ))}
            </span>
          )}
        </span>
      </span>
    </Link>
  );
}

// The stages this browser has folded away, by position (a JSON list). On a first visit (nothing stored) every
// stage is folded but the reader's current one.
const FOLDED = "nur-albayan.cards.folded";
const listeners = new Set<() => void>();
const readFolded = () => {
  try {
    return window.localStorage.getItem(FOLDED) ?? "";
  } catch {
    return "";
  }
};
const writeFolded = (positions: number[]) => {
  try {
    window.localStorage.setItem(FOLDED, JSON.stringify(positions));
  } catch {
    // Private mode: the units open again on the next visit, which is harmless.
  }
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const parseFolded = (raw: string): number[] | null => {
  if (!raw) return null;
  try {
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x): x is number => typeof x === "number") : [];
  } catch {
    return [];
  }
};

/** The units' colours in the book's order (the TeachHome board), for a unit whose data names none. */
const UNIT_COLOURS = ["blue", "magenta", "teal", "purple", "red", "gold", "olive"].map((c) => `color.${c}`);

/** A stage's place in the book: units are numbered and coloured among themselves; a stage of one page has its initial. */
export function stageMark(stages: Home["stages"], position: number): { colour: string; unit: number | null } {
  const units = stages.filter((st) => st.units.flatMap((u) => u.pages).length > 1);
  const n = units.findIndex((st) => st.position === position);
  const own = stages.find((st) => st.position === position)?.tagToken;
  const alone = stages.findIndex((st) => st.position === position) % 2 ? "color.red" : "color.purple";
  return { colour: own ?? (n < 0 ? alone : UNIT_COLOURS[n % UNIT_COLOURS.length]), unit: n < 0 ? null : n + 1 };
}

/**
 * The whole book as folding stage panels of page tiles: the teacher's home and a class student's. A stage of one
 * page (the introduction, the alphabet) is a tile on its own, with no panel to fold.
 */
export function BookLists({ home, rulePages }: { home: Home; rulePages: number[] }) {
  const t = useT();
  const withRules = new Set(rulePages);
  const foldedRaw = useSyncExternalStore(subscribe, readFolded, () => "");
  const folded = new Set(
    parseFolded(foldedRaw) ??
      home.stages.map((st) => st.position).filter((pos) => pos !== home.currentStage?.position),
  );
  const toggle = (position: number) => {
    const n = new Set(folded);
    if (n.has(position)) n.delete(position);
    else n.add(position);
    writeFolded([...n]);
  };
  const singles = home.stages.filter((st) => st.units.flatMap((u) => u.pages).length === 1);
  return (
    <>
      <div className="nb-row nb-wrap nb-book-tools">
        <button type="button" className="nb-btn nb-btn-quiet nb-w-auto" onClick={() => writeFolded([])}>
          {t("cards.expandAll")}
        </button>
        <button
          type="button"
          className="nb-btn nb-btn-quiet nb-w-auto"
          onClick={() => writeFolded(home.stages.map((st) => st.position))}
        >
          {t("cards.collapseAll")}
        </button>
      </div>
      {singles.length > 0 && (
        <ol className="nb-page-grid nb-plain">
          {singles.map((st) => (
            <li key={st.position}>
              <PageTile page={st.units[0]!.pages[0]!} home={home} rules={withRules.has(st.units[0]!.pages[0]!.bookPage)} />
            </li>
          ))}
        </ol>
      )}
      {home.stages
        .filter((st) => !singles.includes(st))
        .map((st, i) => {
          const pages = st.units.flatMap((u) => u.pages);
          const done = pages.filter((p) => isDone(home.me, p.bookPage)).length;
          const open = !folded.has(st.position);
          const list = `nb-cards-list-${st.position}`;
          return (
            <section
              key={st.position}
              className="nb-unit-panel"
              data-open={open ? "" : undefined}
              style={{ "--unit": tokenVar(st.tagToken ?? UNIT_COLOURS[i % UNIT_COLOURS.length]) } as React.CSSProperties}
              aria-labelledby={`nb-cards-stage-${st.position}`}
            >
              {/* Each stage folds away behind its heading's button, which says whether it is open. */}
              <h2 id={`nb-cards-stage-${st.position}`} className="nb-unit-head">
                <button
                  type="button"
                  className="nb-unit-fold"
                  aria-expanded={open}
                  aria-controls={list}
                  onClick={() => toggle(st.position)}
                >
                  <span className="nb-unit-mark" aria-hidden="true" />
                  <span className="nb-unit-title">{st.title}</span>
                  <span className="nb-unit-progress">
                    <span className="nb-unit-bar" aria-hidden="true">
                      <span style={{ width: `${pages.length ? (done / pages.length) * 100 : 0}%` }} />
                    </span>
                    <span className="nb-small">{t("home.doneOf", { done: t.num(done), total: t.num(pages.length) })}</span>
                  </span>
                  <span className="nb-unit-chev" aria-hidden="true">
                    <span className="nb-fold-chev" />
                  </span>
                </button>
              </h2>
              <ol className="nb-page-grid nb-plain" id={list} hidden={!open}>
                {pages.map((p, n) => (
                  <li key={p.bookPage}>
                    <PageTile page={p} home={home} rules={withRules.has(p.bookPage)} index={n} />
                  </li>
                ))}
              </ol>
            </section>
          );
        })}
    </>
  );
}
