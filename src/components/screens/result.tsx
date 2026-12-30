"use client";

import Link from "@/components/app/link";
import { useEffect, useEffectEvent, useRef } from "react";

import { announce } from "@/components/app/announce";
import { useApp, useT } from "@/components/app/app-data";
import { cheerFarida } from "@/components/app/farida";
import { useSkillLevel } from "@/components/app/skill-level";
import { useHideScores } from "@/components/app/sound";
import { Icon, ON_YELLOW } from "@/components/book/icon";
import { Kpis, Meter, Tag } from "@/components/book/parts";
import { HomeworkArrived } from "@/components/screens/homework-frame";
import { Pill, pillVars } from "@/components/book/word";
import { SessionRecap, useSessionCheer } from "@/components/app/records";
import { cheerKey, sessionCompare } from "@/modules/progress/records";
import { BadgeNotice, Moments } from "@/components/screens/moments";
import type { Lesson } from "@/modules/content/service";
import {
  type CardRead,
  type LocalProfile,
  scriptOfMistake,
} from "@/modules/progress/local";
import type { SessionSummary } from "@/modules/scoring/engine";

export type ResultData = {
  summary: SessionSummary;
  missed: CardRead[];
  newBadges: string[];
  profile: LocalProfile;
  total: number;
  /** A short session of a page not yet covered: cards read so far, of all its cards. */
  pass?: { covered: number; total: number };
};

export function Result({
  lesson,
  data,
  next,
  onAgain,
  base = "/cards",
  homework = false,
  student,
  extra,
}: {
  lesson: Lesson;
  data: ResultData;
  next: number | null;
  onAgain: () => void;
  /** Where the next page opens. */
  base?: string;
  /** Ended from a homework link: it was recorded as done, and nothing links away from the page. */
  homework?: boolean;
  /** The class student who read with the teacher: a new badge is then a small notice, not a window over the page. */
  student?: string;
  /** Shown under the result (a class student's session: its saving and the teacher's note). */
  extra?: React.ReactNode;
}) {
  const { catalog } = useApp();
  const t = useT();
  const { summary, missed, profile } = data;
  const max = Math.max(
    ...(catalog.scoring?.stars ?? []).map((s) => s.stars),
    3,
  );
  // The skill level (the furthest unit finished). This page reached it if it was the unit's last page read.
  const { current, next: nextLevel, left } = useSkillLevel(profile);
  const reached =
    current.unit?.pages.includes(lesson.bookPage) === true &&
    profile.records[String(lesson.bookPage)]?.completedCount === 1;
  const badge = catalog.badges.find((b) => data.newBadges.includes(b.key));
  const hideScores = useHideScores();
  const said = useSessionCheer(profile.log, hideScores);
  // Each figure beside the session before, only when it is better: a learner never reads a step back here.
  const prev = said?.prev;
  const acc = (e: { right: number; wrong: number }) =>
    e.right + e.wrong ? e.right / (e.right + e.wrong) : 0;
  const wrong = said?.entry.wrong ?? missed.length;
  const up = (text: string) => <span className="nb-sum-up">{text}</span>;
  const figures = [
    ...(hideScores
      ? []
      : [
          {
            icon: "star",
            pal: "yellow",
            label: t("summary.colPoints"),
            value: t.num(summary.score),
            sub:
              prev && summary.score > prev.points
                ? up(
                    t("summary.upBy", {
                      n: t.num(summary.score - prev.points),
                    }),
                  )
                : undefined,
          },
        ]),
    {
      icon: "check",
      pal: "green",
      label: t("summary.colRight"),
      value: t.num(summary.correct),
      sub:
        prev && summary.correct > prev.right
          ? up(t("summary.upBy", { n: t.num(summary.correct - prev.right) }))
          : undefined,
    },
    {
      icon: "book",
      pal: "sky",
      label: t("summary.colAccuracy"),
      value: t.pct(summary.accuracy),
      sub:
        prev && summary.accuracy > acc(prev)
          ? up(t("summary.sharper"))
          : undefined,
    },
    {
      icon: "cross",
      pal: "pink",
      label: t("summary.colWrong"),
      value: t.num(wrong),
      sub:
        prev && wrong < prev.wrong
          ? up(t("summary.fewerBy", { n: t.num(prev.wrong - wrong) }))
          : undefined,
    },
  ];

  // The lesson is over: focus goes to the title (read first), then the result is said once, as one line.
  const title = useRef<HTMLHeadingElement>(null);
  const sayResult = useEffectEvent(() => {
    title.current?.focus();
    const said = t(hideScores ? "result.sayCalm" : "result.say", {
      stars: t("result.stars", { n: summary.stars }),
      points: t.num(summary.score),
      correct: t.num(summary.correct),
      total: t.num(data.total),
    });
    const pass =
      data.pass &&
      t("result.pass", {
        covered: t.num(data.pass.covered),
        total: t.num(data.pass.total),
      });
    // The session summary's line (better than last time, a new best...), said with the result.
    const entry = profile.log.at(-1);
    const measure = hideScores ? "right" : "points";
    const c =
      entry &&
      cheerKey(entry, sessionCompare(profile.log, entry, measure), measure);
    const cheer = c && t(c.key, { n: c.n ?? 0 });
    announce(
      [
        said,
        reached && t("level.reached", { name: t(current.key) }),
        pass,
        cheer,
      ]
        .filter(Boolean)
        .join(" "),
    );
  });
  useEffect(() => sayResult(), []);

  return (
    <main className="nb-page nb-sum">
      <section className="nb-sum-hero nb-anim-rise">
        <span className="nb-sum-cup" aria-hidden="true">
          <Icon
            name="trophy"
            size={46}
            colours={{ fill: "color.highlight", line: "color.purple.deep" }}
          />
        </span>
        <div className="nb-sum-head">
          <p className="nb-sum-eyebrow nb-m0">
            {t("summary.title")} · <span lang="ar">{lesson.title}</span>
          </p>
          <h1 ref={title} tabIndex={-1} className="nb-sum-title nb-m0">
            {said?.text ??
              t(summary.stars >= 2 ? "result.title" : "result.titleLow", {
                page: lesson.bookPage,
              })}
          </h1>
          <div
            className="nb-sum-stars"
            role="img"
            aria-label={t("result.stars", { n: summary.stars })}
          >
            {Array.from({ length: max }, (_, k) => (
              <span
                key={k}
                className="nb-anim-pop nb-flex"
                style={{ animationDelay: `${200 + k * 150}ms` }}
              >
                <Icon
                  name="star"
                  size={30}
                  tone={k < summary.stars ? undefined : "gray"}
                />
              </span>
            ))}
          </div>
        </div>
        {next !== null && (
          <Link
            href={t.href(`${base}/${next}`)}
            className="nb-btn nb-btn-yellow nb-w-auto nb-sum-next"
            aria-label={t("result.next", { page: next })}
            onClick={() => cheerFarida("next", { page: next })}
          >
            {t("summary.next")} <Icon name="forward" size={22} colours={ON_YELLOW} />
          </Link>
        )}
      </section>

      <Kpis layout="four" look="card" items={figures} />

      <SessionRecap log={profile.log} hideScores={hideScores} />

      {(reached || data.pass || nextLevel?.unit) && (
        <section
          className="nb-card nb-anim-rise nb-stack-sm"
          style={{ animationDelay: "200ms" }}
        >
          {reached && (
            <p
              className="nb-band nb-center nb-anim-pop nb-m0"
              style={pillVars("yellow")}
            >
              <Icon name="level" size={28} tone="yellow" />{" "}
              <b>{t("level.reached", { name: t(current.key) })}</b>
            </p>
          )}
          {data.pass && (
            <p className="nb-band nb-center nb-m0" style={pillVars("lavender")}>
              {t("result.pass", {
                covered: t.num(data.pass.covered),
                total: t.num(data.pass.total),
              })}
            </p>
          )}
          {nextLevel?.unit && (
            <div className="nb-meter-row">
              <span className="nb-level" aria-hidden="true">
                {t.num(current.position)}
              </span>
              <Meter
                value={nextLevel.unit.done / nextLevel.unit.pages.length}
                label={t("level.meter", { unit: nextLevel.unit.title })}
              />
              <span className="nb-muted">
                {t("level.toNext", { n: left, name: t(nextLevel.key) })}
              </span>
            </div>
          )}
        </section>
      )}

      <section
        className="nb-card nb-anim-rise"
        style={{ animationDelay: "120ms" }}
      >
        <div className="nb-spread">
          <h2 className="nb-h2">{t("result.review")}</h2>
          {missed.length > 0 && (
            <Tag palette="salmon">
              <Icon name="box" size={18} tone="salmon" />{" "}
              {t("result.addedToBank")}
            </Tag>
          )}
        </div>
        {missed.length ? (
          <div
            className="nb-grid"
            style={{ "--min": "150px" } as React.CSSProperties}
          >
            {missed.map((m) => (
              <Pill
                key={m.itemId}
                segments={m.segments}
                script={scriptOfMistake(m)}
                card={m.card}
                palette="pink"
                size={28}
              />
            ))}
          </div>
        ) : (
          <p className="nb-muted">{t("result.noMistakes")}</p>
        )}
      </section>

      {badge && (
        <section
          className="nb-band nb-anim-pop"
          style={pillVars(badge.fillTokenKey.split(".")[2])}
        >
          <div className="nb-row">
            <Icon
              name={badge.iconKey}
              size={44}
              tone={badge.fillTokenKey.split(".")[2]}
            />
            <div>
              <b className="nb-h3">
                {t("result.newBadge", { name: badge.name })}
              </b>
              <div className="nb-muted">{badge.description}</div>
            </div>
          </div>
        </section>
      )}

      {homework && (
        <HomeworkArrived title={t("homework.arrived")} text={t("homework.doneNote")} />
      )}
      <div className="nb-row nb-row-btns nb-center">
        {missed.length > 0 && !homework && (
          <Link href={t.href("/words?part=practice")} className="nb-btn nb-btn-soft">
            <Icon name="box" size={24} /> {t("result.reviewWords")}
          </Link>
        )}
        <button type="button" className="nb-btn nb-btn-soft" onClick={onAgain}>
          <Icon name="review" size={24} /> {t("result.again")}
        </button>
        {!homework &&
          lesson.sections.some((x) => x.items.some((i) => i.isDrillable)) && (
            <Link
              href={t.href(`/games?page=${lesson.bookPage}`)}
              className="nb-btn nb-btn-quiet"
            >
              <Icon name="cards" size={24} /> {t("result.break")}
            </Link>
          )}
      </div>
      {extra}
      {!homework &&
        (student ? (
          badge && <BadgeNotice badge={badge.key} name={student} />
        ) : (
          <Moments me={profile} unit={reached ? current.unit : null} badge={badge?.key ?? null} />
        ))}
    </main>
  );
}
