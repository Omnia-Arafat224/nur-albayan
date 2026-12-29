"use client";

import type { ReactNode } from "react";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { announce } from "@/components/app/announce";
import { useApp, useT } from "@/components/app/app-data";
import { ReadGrade, SoloGrade, useShortcuts } from "@/components/app/keys";
import { useScoring } from "@/components/app/sound";
import { Icon, ON_YELLOW } from "@/components/book/icon";
import { Num } from "@/components/book/parts";
import { BigWord, Pill, pillVars, spoken } from "@/components/book/word";
import { active, dayKey, dueOn, dueWords, earnedBadges, gameRead, nextDue } from "@/modules/progress/local";
import { updateProfile, useDevice } from "@/modules/progress/store";

import { useSoloReader } from "./class-reading";
import { PracticeBand, useAlbumWords } from "./practice-parts";
import { RoundEnd, StageBar, useStageFocus } from "./stage";

/**
 * «تحتاج مراجعة»: the learned words due for review today (spaced review, REVIEW_DAYS in progress/local), as on the
 * Review board: a band with their count and «راجع الكلمات», then the words. A review reads each once: right, it
 * comes back later next time; wrong, it goes to the practice box and comes back tomorrow.
 */
export function DueReview({ top }: { top?: ReactNode }) {
  const { catalog, locale } = useApp();
  const t = useT();
  const rules = useScoring();
  const Grade = useSoloReader() ? SoloGrade : ReadGrade;
  const me = active(useDevice());
  const due = me ? dueWords(me) : [];
  const words = useAlbumWords(due.map((w) => w.itemId));
  const shown = due.filter((w) => words.has(w.itemId));
  const need = rules?.mastery.consecutiveCorrect ?? 3;
  const [queue, setQueue] = useState<string[] | null>(null);
  const [tally, setTally] = useState({ kept: 0, again: 0 });
  const run = useRef<HTMLElement>(null);
  const done = useRef<HTMLHeadingElement>(null);
  const reviewing = queue !== null;
  const currentId = queue?.[0];
  const current = currentId ? words.get(currentId) : undefined;
  useStageFocus(reviewing);

  const begin = () => {
    setTally({ kept: 0, again: 0 });
    setQueue(shown.map((w) => w.itemId));
  };
  const grade = (result: "correct" | "wrong") => {
    if (!queue?.length || !me || !rules) return;
    const [id, ...rest] = queue;
    const w = words.get(id);
    const page = me.album[id]?.page;
    if (!w || page === undefined) return setQueue(rest);
    updateProfile(me.id, (p) => {
      const next = gameRead(
        p,
        rules,
        {
          itemId: id,
          bookPage: page,
          segments: w.segments,
          script: w.script,
          card: w.card ?? undefined,
          result,
        },
        0,
      );
      return {
        ...next,
        badges: [...new Set([...p.badges, ...earnedBadges(next, catalog.badges)])],
      };
    });
    setTally((n) => (result === "correct" ? { ...n, kept: n.kept + 1 } : { ...n, again: n.again + 1 }));
    setQueue(rest);
  };
  useShortcuts(
    current
      ? {
          "cards.right": () => grade("correct"),
          "cards.again": () => grade("wrong"),
          "cards.back": () => setQueue(null),
        }
      : {},
    () => Boolean(document.activeElement?.closest(".nb-due-run")),
  );
  const sayWord = useEffectEvent(() => {
    if (current) announce(spoken(current.segments));
    else done.current?.focus();
  });
  useEffect(() => {
    if (reviewing) run.current?.focus({ preventScroll: true });
  }, [reviewing]);
  useEffect(() => {
    if (reviewing) sayWord();
  }, [reviewing, currentId]);

  if (queue) {
    const total = tally.kept + tally.again + queue.length;
    const finished = tally.kept + tally.again;
    return (
      <main className={`nb-page nb-lesson nb-focus nb-cards-lesson${current ? " nb-cards-play" : ""}`}>
        <StageBar
          back={{ label: t("mistakes.exit"), onClick: () => setQueue(null) }}
          progress={
            current
              ? {
                  value: total ? finished / total : 0,
                  label: t("due.progress", { n: finished, total }),
                }
              : undefined
          }
        />
        {current ? (
          <section
            ref={run}
            tabIndex={-1}
            aria-label={t("words.tabDue")}
            className="nb-cards nb-cards-focus nb-cards-deck nb-anim-rise nb-due-run"
          >
            <h1 className="nb-sr-only">{t("words.tabDue")}</h1>
            <div className="nb-bigcard-row">
              <div
                key={current.id}
                className="nb-bigcard nb-anim-turn"
                style={{
                  ...pillVars("yellow"),
                  fontFamily: current.script === "uthmani" ? "var(--nb-font-quran)" : undefined,
                }}
              >
                <span className="nb-bigcard-corner nb-bigcard-count">
                  {t("due.progress", {
                    n: t.num(finished),
                    total: t.num(total),
                  })}
                </span>
                <BigWord segments={current.segments} card={current.card ?? undefined} />
              </div>
            </div>
            <Grade onGrade={grade} />
          </section>
        ) : (
          <>
            <h1 className="nb-sr-only">{t("words.tabDue")}</h1>
            <RoundEnd
              icon="trophy"
              tone="lime"
              title={t("mistakes.done")}
              headingRef={done}
              stats={[
                {
                  icon: "check",
                  tone: "lime",
                  value: <Num n={tally.kept} />,
                  label: t("due.statKept"),
                },
                {
                  icon: "review",
                  tone: "salmon",
                  value: <Num n={tally.again} />,
                  label: t("due.statAgain"),
                },
              ]}
              actions={
                <button type="button" className="nb-btn nb-btn-ok nb-w-auto" onClick={() => setQueue(null)}>
                  {t("due.back")}
                </button>
              }
            />
          </>
        )}
      </main>
    );
  }

  const next = me ? nextDue(me) : null;
  const date = new Intl.DateTimeFormat(`${locale.code}-u-nu-${locale.numberingSystem}`, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const today = dayKey(new Date());
  return (
    <main className="nb-page nb-practice">
      {top}
      <PracticeBand
        tone="gold"
        title={due.length ? t("due.title", { n: t.num(due.length) }) : t("due.none")}
        lead={
          due.length
            ? t("due.lead")
            : next
              ? t("due.nextOn", { date: date.format(new Date(`${next}T12:00:00`)) })
              : t("due.empty")
        }
      >
        {shown.length > 0 && (
          <button type="button" className="nb-btn nb-btn-yellow nb-w-auto nb-due-go" onClick={begin}>
            <Icon name="play" size={20} colours={ON_YELLOW} /> {t("due.start")}
          </button>
        )}
      </PracticeBand>
      {shown.length > 0 && (
        <ul className="nb-plain nb-due-grid">
          {shown.map((w, i) => {
            const word = words.get(w.itemId)!;
            return (
              <li
                key={w.itemId}
                className="nb-due-card nb-anim-rise"
                style={{ animationDelay: `${60 + Math.min(i, 8) * 50}ms` }}
              >
                <span className="nb-due-page">{t("review.page", { page: t.num(w.page) })}</span>
                <Pill
                  segments={word.segments}
                  script={word.script}
                  card={word.card ?? undefined}
                  palette="yellow"
                  size={34}
                />
                <span className="nb-due-tag">{dueOn(w) < today ? t("due.late") : t("due.tag")}</span>
              </li>
            );
          })}
        </ul>
      )}
      <p className="nb-muted nb-small nb-center nb-m0">{t("due.note", { n: t.num(need) })}</p>
    </main>
  );
}
