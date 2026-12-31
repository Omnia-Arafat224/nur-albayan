"use client";

import { LangSwitch } from "@/components/app/lang-switch";
import { LessonTour } from "@/components/app/tours";
import Link from "@/components/app/link";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { announce } from "@/components/app/announce";
import { useApp, useT } from "@/components/app/app-data";
import {
  CardListen,
  stopCardSound,
  toggleCardSound,
  useCardSoundAllowed,
} from "@/components/app/card-sound";
import { Companion } from "@/components/app/farida";
import { useShortcuts, ReadGrade, SoloGrade } from "@/components/app/keys";
import { useTeachView } from "@/components/app/teach-view";
import { TeachingNote } from "@/components/staff/teaching-note";
import { CardFace } from "@/components/book/card-face";
import { WordPicture } from "@/components/book/clay";
import { Celebrate } from "@/components/book/celebrate";
import { Effect, Shower } from "@/components/book/effect";
import { Dropdown, Seg } from "@/components/book/controls";
import { Icon, ON_YELLOW } from "@/components/book/icon";
import { Meter, Tag } from "@/components/book/parts";
import { RuleSlideView } from "@/components/book/rule-slide";
import { PenArea } from "@/components/book/pen";
import { NurPageView } from "@/components/book/nur";
import { PageNumber, ShareButton } from "@/components/book/page-number";
import { PageScanTile } from "@/components/book/page-scan";
import { NumberNav } from "@/components/book/number-nav";
import { pageScan } from "@/modules/book/page-image";
import { active } from "@/modules/progress/local";
import { useDevice } from "@/modules/progress/store";
import { useTurnBack } from "@/components/book/turn";
import {
  pillVars,
  spoken,
  Word,
  wordName,
} from "@/components/book/word";
import type { RuleSlide } from "@/modules/content/rules";
import type { Lesson } from "@/modules/content/service";
import { effectOf, isStreak } from "@/modules/effects";
import { hasShapes } from "@/modules/shapes/shapes";

import { useCardSession, useLessonSetting } from "./card-session";
import {
  ClassSessionEnd,
  useClassReader, useSoloReader,
} from "./class-reading";
import { NoteText, SectionView } from "./page-view";
import { HomeworkAssign } from "./homework-assign";
import type { HomeworkOf } from "./homework-context";
import { HomeworkHero } from "./homework-frame";
import { Result } from "./result";
import { KindTag } from "./card-kind";
import { useStepHistory, StageBar, useStageFocus } from "./stage";

type Stage = "menu" | "page" | "rules" | "deck";

/**
 * One page in the cards view, in the original interactive pages' order: a menu (rules, the challenge, word
 * games), the page's rules one at a time, then the challenge card by card with a bar for the score, the
 * learner, the page and the card. Grading, breaks and the summary are the book view's own (useCardSession).
 */
/** A card's name in the card list: its text, or the first words of a long passage. */
const cardName = (
  segments: { text: string; cellBreakAfter?: boolean }[],
  kind?: string,
) => {
  const words = wordName(segments, kind).split(/\s+/);
  return words.length > 5
    ? `${words.slice(0, 4).join(" ")} …`
    : words.join(" ");
};

export function CardsLesson({
  lesson,
  slides,
  prev,
  next,
  startOnPage = false,
  startOnCard = false,
  homework,
  cardAudio = {},
}: {
  lesson: Lesson;
  /** Open on the full page instead of the menu (a shared page link). */
  startOnPage?: boolean;
  /** Go straight to the card where the challenge was left, if it was left half read ("go on" links). */
  startOnCard?: boolean;
  /** The original book's rule slides for this page (seed/rules), shown before the page's own rule sections. */
  slides: RuleSlide[];
  prev: number | null;
  next: number | null;
  /** Opened from a homework link: only this page and its challenge, for a learner with no account. */
  homework?: HomeworkOf;
  /** This page's recorded cards: the item's id to the address of its sound (none: no Listen button anywhere). */
  cardAudio?: Record<string, string>;
}) {
  const { catalog, lessons, locale } = useApp();
  const t = useT();
  const router = useRouter();
  const setting = useLessonSetting();
  const teachView = useTeachView();
  // A teacher reading with a class student: the session goes to the student's record, with the teacher's note.
  const reader = useClassReader();
  const withStudent = homework ? null : reader;
  // A learner reading alone: free practice, with "I read it" and "Hard? Bring it back later" in place of a grade.
  const solo = useSoloReader() && !homework;
  const Grade = solo ? SoloGrade : ReadGrade;
  // A page with no words to read (an introduction) opens on the page itself.
  // A homework has no menu: the page itself is its home, with the challenge one button away.
  const home: Stage = homework ? "page" : "menu";
  const [stage, setStage] = useState<Stage>(() =>
    !homework &&
    !startOnPage &&
    lesson.sections.some(
      (x) =>
        x.kind !== "rule_definition" && x.items.some((it) => it.isDrillable),
    )
      ? "menu"
      : "page",
  );
  // Breaks follow the settings (the reader's own, else the class's or its teacher's); they are set there, not here.
  const session = useCardSession(lesson, {
    running: stage === "deck",
    keep: true,
  });
  const {
    cards,
    card,
    i,
    toCard,
    reads,
    result,
    grade,
    timed,
    left,
    cheer,
    answer,
    celebrate,
  } = session;
  // A break first shows how the reading went so far and offers the game; it is played only on "play".
  const [playingAt, setPlayingAt] = useState(-1);
  // A short review of the cards read wrong so far in this challenge; it does not change the challenge's grades.
  const [drill, setDrill] = useState<{ queue: string[]; right: number } | null>(
    null,
  );
  const missedNow = reads
    .filter((r) => r.result !== "correct")
    .map((r) => r.itemId);
  // Every step back (the bar's button, the keyboard's, the browser's) is this one: out of the review, out of the
  // challenge (by its leave rule), or from a section to the menu. Each section is a step in the browser's history.
  const onBrowserBack = useRef<() => void>(() => {});
  const steps = useStepHistory(onBrowserBack);
  const show = (next: Stage) => {
    steps.go(next === home ? 0 : 1, next);
    setDrill(null);
    setStage(next);
  };
  const toMenu = () => {
    session.restart();
    show(home);
  };
  const drillCard = drill?.queue.length
    ? cards.find((c) => c.it.id === drill.queue[0])
    : undefined;
  // The recorded sound of a card, offered only where this reader may hear it and only for a card that has a file.
  const soundOn = useCardSoundAllowed(Boolean(homework));
  const soundOf = (id: string | undefined) =>
    soundOn && id ? cardAudio[id] : undefined;
  const drillGrade = (res: "correct" | "wrong") => {
    if (!drill || !drillCard) return;
    // The last word read wrong comes straight back as the same card, so nothing else stops its sound.
    stopCardSound();
    const [head, ...rest] = drill.queue;
    // A miss goes back to the end of the review, as the old remediation did, until it is read right.
    setDrill(
      res === "correct"
        ? { queue: rest, right: drill.right + 1 }
        : { ...drill, queue: [...rest, head] },
    );
  };
  // The phrase over the card after each answer: praise, three in a row said as such, or a kind word after a miss.
  const phrase =
    answer &&
    (answer.result === "wrong"
      ? t(`cards.${solo ? "kept" : "miss"}.${(answer.n % 3) + 1}`)
      : isStreak(answer.run)
        ? t("cards.inARow", { n: answer.run })
        : cheer);
  const rightSoFar = reads.filter((r) => r.result === "correct").length;
  const share = reads.length ? rightSoFar / reads.length : 0;
  const breakStars = Math.max(1, Math.round(share * 5));
  const breakMood = share >= 0.9 ? "great" : share >= 0.6 ? "good" : "practice";
  const breakMeta = session.breakGames.find(
    (g) => g.key === (session.breakGame ?? session.breakGames[0]?.key),
  );
  const rules: (
    | { kind: "slide"; key: string; slide: RuleSlide }
    | { kind: "section"; key: string; section: Lesson["sections"][number] }
  )[] = [
    ...slides.map((slide, k) => ({
      kind: "slide" as const,
      key: `slide-${k}`,
      slide,
    })),
    ...lesson.sections
      .filter((s) => s.kind === "rule_definition" && s.items.length > 0)
      .map((section) => ({
        kind: "section" as const,
        key: `section-${section.id}`,
        section,
      })),
  ];
  const [rule, setRule] = useState(0);
  const step = rules[rule];
  const ruleBack = useTurnBack(rule);
  const cardBack = useTurnBack(i);

  // The card's kind (golden, speed, danger) and what it is worth, from the scoring profile.
  const kind = card?.it.cardType ?? "normal";
  const worth = catalog.scoring?.cardTypes[kind];
  const noPenalty = setting<boolean>("lesson.noPenalty", false) === true;
  // The speed timer in tenths of a second, in the locale's digits (9.9, ٩٫٩).
  const seconds = new Intl.NumberFormat(
    `${locale.code}-u-nu-${locale.numberingSystem}`,
    {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    },
  ).format(session.tenths / 10);

  // Leaving a challenge half read never asks: it was kept after every card (setting "resume"), or it ends here with
  // the cards read ("finish"; the back button shows its result, any other way out saves it quietly).
  const halfRead = stage === "deck" && reads.length > 0 && !result;
  const away = (go: () => void) => {
    session.finishQuietly();
    go();
  };
  const back = () =>
    halfRead && session.leaveMode === "finish"
      ? session.finishEarly()
      : toMenu();
  const openDrill = (queue: string[]) => {
    steps.go(2, "review");
    setDrill({ queue, right: 0 });
  };
  const closeDrill = () => {
    steps.go(1, "deck");
    setDrill(null);
  };
  const stepBack = () => {
    if (stage === "deck" && drill) closeDrill();
    else if (stage === "deck") back();
    else if (stage !== home) show(home);
  };
  useEffect(() => {
    onBrowserBack.current = stepBack;
  });

  // A homework is done the first time its challenge ends with a result; the teacher sees when.
  const doneSent = useRef(false);
  useEffect(() => {
    if (!homework || !result || doneSent.current) return;
    doneSent.current = true;
    void fetch(`/api/v1/homework/${homework.token}/done`, {
      method: "POST",
    }).catch(() => {
      doneSent.current = false;
    });
  }, [homework, result]);

  // The class timer ran out and the teacher asked for the activity to end: the challenge ends with what was read.
  const timeUp = useRef<() => void>(() => {});
  useEffect(() => {
    timeUp.current = () => {
      if (stage !== "deck" || result) return;
      if (reads.length) session.finishEarly();
      else toMenu();
    };
  });
  useEffect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      timeUp.current();
    };
    window.addEventListener("nb-time-up", on);
    return () => window.removeEventListener("nb-time-up", on);
  }, []);

  // Like the original pages, the lesson is its own screen: the site header steps aside for the stage bar.
  useStageFocus();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [stage, session.onBreak, result]);

  // The card keeps the keyboard focus, so Enter and space grade it instead of pressing the last button clicked.
  // The review of mistakes does the same, as it opens and at each of its words.
  const deck = useRef<HTMLElement>(null);
  // Full screen keeps only the card and its buttons (the card's corner button; Esc leaves).
  const [full, setFull] = useState(false);
  useEffect(() => {
    const on = () =>
      setFull(
        document.fullscreenElement !== null &&
          document.fullscreenElement === deck.current,
      );
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);
  const toggleFull = () => {
    if (document.fullscreenElement)
      void document.exitFullscreen?.().catch(() => {});
    else void deck.current?.requestFullscreen?.().catch(() => {});
  };
  const drillStep =
    drill && `${drill.queue[0]}:${drill.queue.length}:${drill.right}`;
  useEffect(() => {
    if (stage === "deck" && !document.activeElement?.closest(".nb-numnav"))
      deck.current?.focus({ preventScroll: true });
  }, [stage, i, drillStep]);

  // Each new card says its word, and only its word: the card's number, its kind and the score stay on the page for
  // whoever looks for them. A reader's focus stays on the card's region, which is not read again by itself.
  const sayCard = useEffectEvent(() => {
    const it = drill ? drillCard?.it : card?.it;
    if (it) announce(spoken(it.segments));
  });
  const cardId = card?.it.id;
  const drillId = drillCard?.it.id;
  const onBreak = session.onBreak;
  useEffect(() => {
    if (stage === "deck" && !onBreak) sayCard();
  }, [stage, i, cardId, drillId, onBreak]);

  const pages = lessons;
  // A typed page opens that page, or the nearest one there is.
  const openPage = (n: number) => {
    if (!pages.length) return;
    const near = pages.reduce((a, b) =>
      Math.abs(b.bookPage - n) < Math.abs(a.bookPage - n) ? b : a,
    ).bookPage;
    if (near !== lesson.bookPage) router.push(t.href(`/cards/${near}`));
  };
  const start = () => {
    session.restart();
    show("deck");
  };
  // A challenge left half read on this page: go on from its card, or deal a new one.
  const half = session.draft;
  // How much of this page the reader has read: the half-read challenge's place, or all of it once the page is read.
  const record = active(useDevice())?.records[String(lesson.bookPage)];
  const readN = half ? half.n - 1 : record?.completedCount ? cards.length : 0;
  const sample = cards.slice(0, 6);
  // The card on top of the fan: where the reader is, or the first.
  const focusN = Math.min(readN, Math.max(0, cards.length - 1));
  const focus = cards[focusN] as (typeof cards)[number];
  // Three letters (with their marks) of the page's first word, for the memory game's picture.
  const gameLetters = (() => {
    const g = sample[0]
      ? (spoken(sample[0].it.segments)
          .replace(/\s/g, "")
          .match(/[^\u064B-\u065F\u0670][\u064B-\u065F\u0670]*/g) ?? [])
      : [];
    return [g[0] ?? "", g[1] ?? g[0] ?? "", g[2] ?? g[0] ?? ""];
  })();
  const goOn = () => {
    session.takeUp();
    show("deck");
  };
  /** The challenge: from where it was left, or from the start. */
  const read = half ? goOn : start;
  const startName = half ? t("cards.goOnFrom", { n: t.num(half.n) }) : t("cards.start");
  // Once, as soon as the reader's progress is there and before they open anything here themselves.
  const took = useRef(false);
  const takePlace = useEffectEvent(goOn);
  const canTake = Boolean(half);
  useEffect(() => {
    if (!startOnCard || took.current) return;
    if (stage !== "menu") {
      took.current = true;
      return;
    }
    if (!canTake) return;
    const id = setTimeout(() => {
      took.current = true;
      takePlace();
    });
    return () => clearTimeout(id);
  }, [startOnCard, stage, canTake]);
  const startOver = () => {
    session.startOver();
    show("deck");
  };

  type Section = "menu" | "page" | "rules" | "deck" | "games";
  const sections: {
    value: Section;
    label: string;
    icon: string;
    hint?: string;
  }[] = [
    { value: "menu", label: t("cards.menu"), icon: "grid-3" },
    {
      value: "page",
      label: t("cards.fullPage"),
      icon: "book",
      hint: t("cards.fullPageHint"),
    },
    ...(rules.length
      ? [
          {
            value: "rules" as const,
            label: t("cards.rules"),
            icon: "book",
            hint: t("cards.ruleCount", { n: rules.length }),
          },
        ]
      : []),
    ...(cards.length
      ? [
          {
            value: "deck" as const,
            label: t("cards.challenge"),
            icon: "flag",
            hint: t("cards.count", { n: cards.length }),
          },
        ]
      : []),
    ...(cards.length
      ? [
          {
            value: "games" as const,
            label: t("lesson.wordGames"),
            icon: "wheel",
            hint: t("cards.gamesHint"),
          },
        ]
      : []),
  ];
  const inDeck = stage === "deck" && !session.onBreak && cards.length > 0;
  const goSection = (v: Section) => {
    if (v === "games") router.push(t.href(`/games?page=${lesson.bookPage}`));
    else if (v === "menu") toMenu();
    else if (v === "page") {
      session.restart();
      show("page");
    } else if (v === "rules") {
      setRule(0);
      show("rules");
    } else if (stage !== "deck") read();
  };

  // The page's own parts, shown while the printed page is being drawn (or when it has no drawing).
  const printed = (
    <>
      {lesson.subtitle && <p className="nb-sub">{lesson.subtitle}</p>}
      {lesson.sections.map((x) => (
        <SectionView key={x.id} section={x} palette={catalog.palette} />
      ))}
    </>
  );
  // The guidance printed at the foot of the book page, for the teacher and the parents.
  // Folded until opened when the teacher chose so (teacher settings); open for everyone else. Drawn again once that
  // choice is known, so it takes effect as the page opens.
  const guidanceOpen = teachView?.guidanceOpen !== false;
  const guidance = lesson.teacherNote ? (
    <details
      key={String(guidanceOpen)}
      open={guidanceOpen}
      className="nb-card nb-cards-guidance"
      style={pillVars("yellow")}
      aria-label={t("cards.guidance")}
    >
      <summary className="nb-h3 nb-m0">
        <Icon name="bulb" size={22} /> {t("cards.guidance")}
      </summary>
      {locale.code !== "ar" && (
        <p className="nb-muted nb-m0">{t("cards.guidanceArabic")}</p>
      )}
      <div className="nb-note" dir="rtl" lang="ar">
        <NoteText text={lesson.teacherNote} />
      </div>
    </details>
  ) : null;

  useShortcuts(
    result || session.onBreak
      ? {}
      : drill
        ? {
            "cards.right": () => drillGrade("correct"),
            "cards.again": () => drillGrade("wrong"),
            "cards.back": stepBack,
            ...(soundOf(drillCard?.it.id) && {
              "cards.listen": () => toggleCardSound(soundOf(drillCard?.it.id)!),
            }),
          }
        : stage === "deck"
          ? {
              "cards.right": () => grade("correct"),
              "cards.again": () => grade("wrong"),
              "cards.back": stepBack,
              "book.next": () => toCard(i + 1),
              "book.prev": () => toCard(i - 1),
              "book.first": () => toCard(0),
              "book.last": () => toCard(cards.length - 1),
              ...(soundOf(cardId) && {
                "cards.listen": () => toggleCardSound(soundOf(cardId)!),
              }),
            }
          : stage === "page"
            ? {
                "cards.back": stepBack,
                "book.next": () =>
                  next !== null && router.push(t.href(`/cards/${next}`)),
                "book.prev": () =>
                  prev !== null && router.push(t.href(`/cards/${prev}`)),
              }
            : stage === "rules"
              ? {
                  "book.next": () =>
                    rule + 1 < rules.length ? setRule(rule + 1) : read(),
                  "book.prev": () => setRule(Math.max(0, rule - 1)),
                  "cards.back": stepBack,
                }
              : {
                  "book.next": () =>
                    next !== null && router.push(t.href(`/cards/${next}`)),
                  "book.prev": () =>
                    prev !== null && router.push(t.href(`/cards/${prev}`)),
                },
    // One-key shortcuts act only where they belong: on the card while reading (so a screen reader's keys on
    // another control never grade a card), and on the lesson itself elsewhere.
    () => {
      const at = document.activeElement;
      if (stage === "deck") return Boolean(at?.closest(".nb-cards-deck"));
      return !at || at === document.body || Boolean(at.closest("main"));
    },
  );

  if (result)
    return (
      <>
        <Shower />
        <Result
          lesson={lesson}
          data={result}
          next={homework ? null : next}
          onAgain={start}
          base="/cards"
          homework={Boolean(homework)}
          student={withStudent?.name}
          extra={
            withStudent && (
              <ClassSessionEnd
                room={withStudent.room}
                name={withStudent.name}
                bookPage={lesson.bookPage}
                reads={reads}
              />
            )
          }
        />
      </>
    );

  return (
    <main
      className={`nb-page nb-lesson nb-focus nb-cards-lesson${stage === "deck" && !session.onBreak ? " nb-cards-play" : ""}`}
      // The teaching tools keep a drawing for each stage and each card, so one card's notes never sit on the next.
      data-teach-scope={
        stage === "deck"
          ? session.onBreak
            ? "break"
            : `card:${cardId ?? i}`
          : stage === "rules"
            ? `rules:${rule}`
            : stage
      }
    >
      {/* The menu and the full page show the lesson's title as their heading; the other stages name it here. */}
      {stage !== "menu" && stage !== "page" && (
        <h1 className="nb-sr-only" lang="ar">
          {lesson.title}
        </h1>
      )}
      {/* The lesson bar: back to every lesson, score, learner, the page box and (in the challenge) the card box. */}
      {solo && stage === "menu" ? (
        <nav className="nb-lm-bar" aria-label={t("cards.nav")}>
          <Link
            href={t.href("/cards")}
            className="nb-btn nb-btn-soft nb-w-auto nb-lm-all"
          >
            <Icon name="grid-3" size={22} /> {t("cards.allPages")}
          </Link>
          <LangSwitch />
          <NumberNav
            id="nb-cards-page"
            label={t("lesson.navPage")}
            value={lesson.bookPage}
            total={t("lesson.navOf", {
              total: pages.at(-1)?.bookPage ?? lesson.bookPage,
            })}
            onGo={(n) => openPage(n)}
            onPrev={
              prev !== null ? () => router.push(t.href(`/cards/${prev}`)) : null
            }
            onNext={
              next !== null ? () => router.push(t.href(`/cards/${next}`)) : null
            }
            prevLabel={t("lesson.prev")}
            nextLabel={t("lesson.next")}
          />
        </nav>
      ) : solo && stage === "deck" && !session.onBreak && cards.length > 0 ? (
        <SoloBar
          title={lesson.title}
          page={lesson.bookPage}
          done={cards.map((c) => reads.some((r) => r.itemId === c.it.id))}
          at={drill ? -1 : i}
          score={session.points}
          onClose={stepBack}
          closeLabel={
            drill
              ? t("cards.drill.back", { n: t.num(i + 1) })
              : t("cards.backToMenu")
          }
        />
      ) : homework && stage === "page" ? null : ( // the homework's own top says all the bar would
        <StageBar
          homework={Boolean(homework)}
          back={
            stage === "menu"
                ? { label: t("cards.backToAll"), href: t.href("/cards") }
                : {
                    label: drill
                      ? t("cards.drill.back", { n: t.num(i + 1) })
                      : t(
                          homework ? "homework.backToPage" : "cards.backToMenu",
                        ),
                    onClick: stepBack,
                  }
          }
          page={{
            id: "nb-cards-page",
            value: lesson.bookPage,
            last: pages.at(-1)?.bookPage ?? lesson.bookPage,
            onGo: (n) => openPage(n),
            onPrev:
              prev !== null
                ? () => router.push(t.href(`/cards/${prev}`))
                : null,
            onNext:
              next !== null
                ? () => router.push(t.href(`/cards/${next}`))
                : null,
          }}
          menu={
            inDeck && (
              <Dropdown
                label={t("lesson.navCard")}
                className="nb-cards-card-menu"
                title={card ? cardName(card.it.segments, card.kind) : undefined}
                trigger={
                  <b>
                    {t("cards.cardN", { n: t.num(i + 1), word: "\u0000" })
                      .split("\u0000")
                      .flatMap((part, k) =>
                        k
                          ? [
                              <bdi key={k} dir="rtl" lang="ar">
                                {card
                                  ? cardName(card.it.segments, card.kind)
                                  : ""}
                              </bdi>,
                              part,
                            ]
                          : [part],
                      )}
                  </b>
                }
                groups={[
                  ...(missedNow.length
                    ? [
                        {
                          items: [
                            {
                              key: "drill",
                              label: t("cards.drill.menu", {
                                n: t.num(missedNow.length),
                              }),
                              icon: (
                                <Icon name="review" size={22} tone="peach" />
                              ),
                              current: drill !== null,
                              onSelect: () => openDrill(missedNow),
                            },
                          ],
                        },
                      ]
                    : []),
                  {
                    items: cards.map((c, k) => ({
                      key: `card-${k}`,
                      label: cardName(c.it.segments, c.kind),
                      hint: t("cards.cardOnly", { n: t.num(k + 1) }),
                      current: !drill && k === i,
                      onSelect: () => {
                        if (drill) closeDrill();
                        toCard(k);
                      },
                    })),
                  },
                  // The lesson's other sections (its menu, the full page, the games), so the bar keeps one menu.
                  // A homework has only its page and challenge: back returns to the page.
                  ...(homework
                    ? []
                    : [
                        {
                          title: t("cards.section"),
                          items: sections
                            .filter((x) => x.value !== "deck")
                            .map((x) => ({
                              key: `section-${x.value}`,
                              label: x.label,
                              hint: x.hint,
                              icon: <Icon name={x.icon} size={22} />,
                              onSelect: () => away(() => goSection(x.value)),
                            })),
                        },
                      ]),
                ]}
              />
            )
          }
          score={session.points}
          progress={
            stage === "deck" && cards.length > 0
              ? {
                  value: reads.length / cards.length,
                  label: t("cards.readOf", {
                    n: reads.length,
                    total: cards.length,
                  }),
                }
              : undefined
          }
        />
      )}

      {(stage === "menu" || stage === "page") && !homework && <TeachingNote note="teach.note.lesson" />}
      {stage === "menu" && (
        <section
          className="nb-lm nb-anim-rise"
          aria-labelledby="nb-cards-title"
        >
          {/* The page's hero: its unit and lesson, its title, how much is read, one of its words and the companion. */}
          <div className="nb-lm-hero">
            <div className="nb-lm-hero-text">
              <div className="nb-row nb-lm-tags" dir="rtl" lang="ar">
                {lesson.unitTag && (
                  <span className="nb-lm-tag nb-lm-tag-unit">
                    {lesson.unitTag}
                  </span>
                )}
                {lesson.lessonTag && (
                  <span className="nb-lm-tag">{lesson.lessonTag}</span>
                )}
              </div>
              <h1 id="nb-cards-title" className="nb-lm-title" lang="ar">
                {lesson.title}
              </h1>
              {lesson.subtitle && (
                <p className="nb-lm-sub" lang="ar">
                  {lesson.subtitle}
                </p>
              )}
              {cards.length > 0 && (
                <div className="nb-lm-read">
                  <Meter
                    value={readN / cards.length}
                    label={t("cards.readOf", { n: readN, total: cards.length })}
                  />
                  <span aria-hidden="true">
                    {t("cards.readOf", { n: readN, total: cards.length })}
                  </span>
                </div>
              )}
            </div>
            {sample[0] && (
              <div className="nb-lm-sample" aria-hidden="true">
                <small>{t("cards.fromPage")}</small>
                <span className="nb-lm-sample-word">
                  <Word
                    segments={sample[0].it.segments}
                    card={sample[0].it.card}
                    kind={sample[0].kind}
                  />
                </span>
                <small>{t("cards.colourNote")}</small>
              </div>
            )}
            {/* eslint-disable-next-line @next/next/no-img-element -- a small local SVG */}
            <img
              src="/clay/giraffe.svg"
              alt=""
              width={150}
              height={150}
              className="nb-lm-companion"
            />
          </div>

          <h2 className="nb-lm-ask">{t("cards.howTo")}</h2>
          <div className="nb-lm-ways" role="group" aria-label={t("cards.menu")}>
            {cards.length > 0 && (
              // The challenge is the page's main step: the one most fit to start with. Its picture is the card
              // screen itself: a fan of the page's cards, the next one on top, and the giraffe cheering.
              <div className="nb-lm-main" data-tour="lesson-start">
                <div className="nb-lm-main-text">
                  <span className="nb-lm-best">{t("cards.bestStart")}</span>
                  <b className="nb-lm-main-title">{t("cards.byCard")}</b>
                  <small>{t("cards.byCardLead", { n: cards.length })}</small>
                  <span className="nb-lm-dots" aria-hidden="true">
                    {cards.map((c, k) => (
                      <i
                        key={c.it.id}
                        data-done={k < readN ? "" : undefined}
                        data-here={k === readN ? "" : undefined}
                      />
                    ))}
                  </span>
                  <small>
                    {t("cards.readOf", {
                      n: t.num(readN),
                      total: t.num(cards.length),
                    })}
                  </small>
                  <div className="nb-row nb-lm-main-btns">
                    <button
                      type="button"
                      className="nb-btn nb-btn-yellow nb-btn-big nb-w-auto nb-tr-press nb-lm-cta"
                      onClick={read}
                    >
                      <Icon name="play" size={20} colours={ON_YELLOW} />
                      {startName}
                    </button>
                    {half && (
                      <button
                        type="button"
                        className="nb-btn nb-btn-quiet nb-w-auto nb-lm-over"
                        onClick={startOver}
                      >
                        <Icon name="undo" size={20} /> {t("cards.startOver")}
                      </button>
                    )}
                  </div>
                </div>
                <div className="nb-lm-fan" aria-hidden="true">
                  {[2, 1].map((back) => {
                    const c = cards[Math.min(cards.length - 1, focusN + back)];
                    return (
                      <span
                        key={back}
                        className="nb-lm-fan-card"
                        data-back={back}
                      >
                        <small>
                          {t("cards.progress", {
                            n: t.num(Math.min(cards.length, focusN + back + 1)),
                            total: t.num(cards.length),
                          })}
                        </small>
                        <span className="nb-lm-fan-word">
                          <Word
                            segments={c.it.segments}
                            card={c.it.card}
                            kind={c.kind}
                          />
                        </span>
                      </span>
                    );
                  })}
                  <span className="nb-lm-fan-card nb-lm-fan-top">
                    <span className="nb-lm-fan-head">
                      <small>
                        {t("cards.progress", {
                          n: t.num(focusN + 1),
                          total: t.num(cards.length),
                        })}
                      </small>
                      <span className="nb-lm-fan-sound">
                        <Icon name="sound" size={16} />
                      </span>
                    </span>
                    <span className="nb-lm-fan-disc">
                      {focus.it.picture && (
                        <WordPicture name={focus.it.picture} width={62} />
                      )}
                      <Word
                        segments={focus.it.segments}
                        card={focus.it.card}
                        kind={focus.kind}
                      />
                    </span>
                    <span className="nb-lm-fan-btns">
                      <span data-ok="">
                        {t(solo ? "cards.readIt" : "lesson.right")}
                      </span>
                      {!solo && <span>{t("lesson.again")}</span>}
                    </span>
                  </span>
                  <i className="nb-lm-tw" data-n="1" />
                  <i className="nb-lm-tw" data-n="2" />
                  <i className="nb-lm-tw" data-n="3" />
                  <span className="nb-lm-peek">
                    {/* eslint-disable-next-line @next/next/no-img-element -- a small local SVG */}
                    <img
                      src="/clay/giraffe.svg"
                      alt=""
                      width={104}
                      height={104}
                    />
                    <span className="nb-lm-bubble">{t("cards.wellDone")}</span>
                  </span>
                </div>
              </div>
            )}
            <button
              type="button"
              className="nb-lm-way nb-tr-press"
              onClick={() => show("page")}
            >
              {/* The interactive page: the page's words as in the book, one glowing under a tapping hand. */}
              <span
                className="nb-lm-pic nb-lm-pic-page"
                aria-hidden="true"
                dir="rtl"
              >
                <span className="nb-lm-mini-head" lang="ar">
                  {lesson.lessonTag && (
                    <span className="nb-lm-mini-tag">{lesson.lessonTag}</span>
                  )}
                  <b>{lesson.title}</b>
                </span>
                <span className="nb-lm-mini-words">
                  {sample.slice(0, 4).map((c, k) => (
                    <span
                      key={c.it.id}
                      className="nb-lm-chip"
                      data-on={k === 0 ? "" : undefined}
                    >
                      <Word
                        segments={c.it.segments}
                        card={c.it.card}
                        kind={c.kind}
                        readable
                      />
                      {k === 0 && (
                        <>
                          <span className="nb-lm-chip-sound">
                            <Icon
                              name="sound"
                              size={14}
                              colours={{
                                fill: "color.surface",
                                line: "color.surface",
                              }}
                            />
                          </span>
                          <span className="nb-lm-tap">
                            <Icon name="hand" size={30} />
                          </span>
                        </>
                      )}
                    </span>
                  ))}
                </span>
                <span className="nb-lm-pic-badge" data-tone="purple">
                  {t("cards.tapHear")}
                </span>
              </span>
              <b>{t("cards.fullPage")}</b>
              <small>{t("cards.fullPageHint")}</small>
            </button>
            {cards.length > 0 && (
              <Link
                href={t.href(`/games?page=${lesson.bookPage}`)}
                className="nb-lm-way nb-tr-press"
                data-tour="lesson-more"
              >
                {/* The memory game: letters of the page's first word, one card turning over, a matched pair. */}
                <span
                  className="nb-lm-pic nb-lm-pic-games"
                  aria-hidden="true"
                  dir="rtl"
                  lang="ar"
                >
                  <span className="nb-lm-mem" data-tone="a">
                    {gameLetters[0]}
                  </span>
                  <span className="nb-lm-mem nb-lm-mem-flip">
                    <Icon
                      name="star"
                      size={20}
                      colours={{
                        fill: "color.surface",
                        line: "color.pill.pink.line",
                      }}
                    />
                  </span>
                  <span className="nb-lm-mem" data-tone="b">
                    {gameLetters[1]}
                  </span>
                  <span className="nb-lm-mem" data-pair="" data-tone="a">
                    {gameLetters[2]}
                  </span>
                  <span className="nb-lm-mem" data-pair="" data-tone="a">
                    {gameLetters[2]}
                  </span>
                  <span className="nb-lm-mem nb-lm-mem-back" />
                </span>
                <b>{t("lesson.wordGames")}</b>
                <small>{t("cards.gamesHint")}</small>
              </Link>
            )}
            {cards.length > 0 && (
              <Link
                href={t.href(`/cards/${lesson.bookPage}/worksheet`)}
                className="nb-lm-way nb-tr-press"
              >
                {/* The worksheet: a printed sheet with the page's words and a line to write each, the last to trace. */}
                <span className="nb-lm-pic nb-lm-pic-sheet" aria-hidden="true">
                  <span className="nb-lm-sheet" dir="rtl">
                    <span className="nb-lm-sheet-head">
                      <b>
                        {t("cards.sheetOf", { page: t.num(lesson.bookPage) })}
                      </b>
                      <span>{t("cards.sheetName")}</span>
                    </span>
                    {sample.slice(1, 4).map((c, k) => (
                      <span
                        key={c.it.id}
                        className="nb-lm-sheet-row"
                        data-trace={k === 2 ? "" : undefined}
                      >
                        <Word
                          segments={c.it.segments}
                          card={c.it.card}
                          kind={c.kind}
                          readable
                        />
                        <i />
                      </span>
                    ))}
                  </span>
                </span>
                <b>{t("sheet.title")}</b>
                <small>{t("sheet.hint")}</small>
              </Link>
            )}
            {pageScan(lesson.bookPage) && (
              <PageScanTile page={lesson.bookPage} look="way" />
            )}
            {rules.length > 0 && (
              <button
                type="button"
                className="nb-lm-way nb-tr-press"
                onClick={() => {
                  setRule(0);
                  show("rules");
                }}
              >
                <span className="nb-lm-pic nb-lm-pic-icon" aria-hidden="true">
                  <Icon name="book" size={44} />
                </span>
                <b>{t("cards.rules")}</b>
                <small>{t("cards.ruleCount", { n: rules.length })}</small>
              </button>
            )}
            {hasShapes(lesson.bookPage) && (
              <Link
                href={t.href(`/cards/${lesson.bookPage}/shapes`)}
                className="nb-lm-way nb-tr-press"
              >
                <span className="nb-lm-pic nb-lm-pic-icon" aria-hidden="true">
                  <Icon name="text" size={44} />
                </span>
                <b>{t("shapes.title")}</b>
                <small>{t("shapes.hint")}</small>
              </Link>
            )}
            <HomeworkAssign
              bookPage={lesson.bookPage}
              hasCardSound={Object.keys(cardAudio).length > 0}
            />
          </div>
          {guidance}
          {/* The first time a teacher opens a lesson: its menu, games, homework and teaching tools. */}
          {!homework && <LessonTour />}
        </section>
      )}

      {stage === "page" && (
        <section
          className="nb-cards-page nb-anim-rise"
          aria-label={t("lesson.pageTag", { page: lesson.bookPage })}
        >
          <div className="nb-card">
            {homework && (
              <HomeworkHero
                homework={homework}
                page={lesson.bookPage}
                title={lesson.title}
                text={t("homework.howTo")}
              >
                {cards.length > 0 && (
                  <button
                    type="button"
                    className="nb-btn nb-btn-yellow nb-w-auto"
                    onClick={read}
                  >
                    <Icon
                      name="flag"
                      size={22}
                      colours={{ fill: "color.highlight.ink", line: "color.highlight.ink" }}
                    />
                    {t("homework.start")}
                  </button>
                )}
              </HomeworkHero>
            )}
            {/* The dedication stays on the page's menu above; here the page itself comes first. */}
            <div className="nb-spread">
              <PageNumber page={lesson.bookPage} />
              {!homework && <ShareButton page={lesson.bookPage} />}
            </div>
            {/* The printed page reads right to left whatever the app's language. */}
            <PenArea key={lesson.bookPage} page={String(lesson.bookPage)}>
              <div className="nb-book" dir="rtl" lang="ar">
                {lesson.nurPage ? (
                  <>
                    <h1 className="nb-sr-only">{lesson.title}</h1>
                    <NurPageView page={lesson.nurPage}>{printed}</NurPageView>
                  </>
                ) : (
                  <>
                    <h1 className="nb-h1">{lesson.title}</h1>
                    {printed}
                  </>
                )}
              </div>
            </PenArea>
          </div>
          {!lesson.nurPage && guidance}
        </section>
      )}

      {stage === "rules" && step && (
        <section
          className="nb-cards-rules nb-anim-rise"
          aria-label={t("cards.rules")}
        >
          <Tag palette="lavender">
            <span aria-live="polite">
              {t("cards.ruleOf", { n: rule + 1, total: rules.length })}
            </span>
          </Tag>
          <div className="nb-cards-dots" aria-hidden="true">
            {rules.map((r, k) => (
              <span key={r.key} data-on={k <= rule ? "" : undefined} />
            ))}
          </div>
          {step.kind === "slide" ? (
            <div
              key={step.key}
              className="nb-card nb-cards-rule nb-anim-turn"
              data-back={ruleBack ? "" : undefined}
              style={pillVars("peach")}
            >
              <RuleSlideView slide={step.slide} />
            </div>
          ) : (
            <div
              key={step.key}
              className="nb-card nb-cards-rule nb-anim-turn"
              data-back={ruleBack ? "" : undefined}
              dir="rtl"
              lang="ar"
            >
              <SectionView section={step.section} palette={catalog.palette} />
            </div>
          )}
          <div className="nb-focus-btns nb-cards-rule-btns">
            {rule > 0 ? (
              <button
                type="button"
                className="nb-btn nb-btn-soft nb-btn-big"
                onClick={() => setRule(rule - 1)}
              >
                <Icon name="back" size={22} tone="lavender" />{" "}
                {t("cards.rulePrev")}
              </button>
            ) : null}
            {rule + 1 < rules.length ? (
              <button
                type="button"
                className="nb-btn nb-btn-ok nb-btn-big"
                onClick={() => setRule(rule + 1)}
              >
                {t("cards.ruleNext")} <Icon name="forward" size={22} />
              </button>
            ) : (
              <button
                type="button"
                className="nb-btn nb-btn-ok nb-btn-big nb-anim-shine nb-cta"
                onClick={read}
              >
                {startName} <Icon name="forward" size={22} />
              </button>
            )}
          </div>
        </section>
      )}

      {stage === "deck" && session.onBreak && playingAt !== reads.length && (
        <section
          className="nb-card nb-break-intro nb-anim-pop"
          aria-label={t("lesson.breakTitle")}
          style={pillVars("lime")}
        >
          {celebrate && <Celebrate burst={reads.length + 1000} big />}
          <Companion size={88} />
          <span
            className="nb-break-stars"
            role="img"
            aria-label={t("result.stars", { n: t.num(breakStars) })}
          >
            {Array.from({ length: 5 }, (_, k) => (
              <Icon
                key={k}
                name="star"
                size={30}
                tone={k < breakStars ? undefined : "gray"}
              />
            ))}
          </span>
          <h2 className="nb-break-title">{t(`break.mood.${breakMood}`)}</h2>
          <p className="nb-m0">{t("break.intro")}</p>
          {breakMeta && (
            <p className="nb-break-game">
              <Icon name={breakMeta.iconKey ?? "grid-3"} size={30} />{" "}
              <b>{breakMeta.name}</b>
            </p>
          )}
          <div className="nb-row nb-row-btns nb-center">
            <button
              type="button"
              className="nb-btn nb-btn-ok nb-btn-big"
              onClick={() => setPlayingAt(reads.length)}
            >
              <Icon
                name={breakMeta?.iconKey ?? "grid-3"}
                size={24}
                colours={{ fill: "color.surface", line: "color.surface" }}
              />{" "}
              {t("break.play")}
            </button>
            <button
              type="button"
              className="nb-btn nb-btn-soft nb-btn-big"
              onClick={session.resume}
            >
              {t("lesson.continue")} <Icon name="forward" size={22} />
            </button>
          </div>
        </section>
      )}

      {stage === "deck" && session.onBreak && playingAt === reads.length && (
        <section
          className="nb-card nb-anim-rise nb-break-embed"
          aria-label={t("lesson.breakTitle")}
        >
          <div className="nb-spread">
            <div>
              <h2 className="nb-h2">{t("lesson.breakTitle")}</h2>
              <p className="nb-muted nb-m0">{t("lesson.breakText")}</p>
            </div>
            <button
              type="button"
              className="nb-btn nb-btn-ok"
              onClick={session.resume}
            >
              {t("lesson.continue")} <Icon name="forward" size={22} />
            </button>
          </div>
          <Seg
            label={t("games.breaks")}
            value={session.breakGame ?? session.breakGames[0]?.key ?? ""}
            onChange={session.setBreakGame}
            options={session.breakGames.map((g) => ({
              value: g.key,
              label: g.name,
            }))}
          />
          {session.BreakGame && (
            <session.BreakGame
              key={session.breakGame}
              from={String(lesson.bookPage)}
              embedded
            />
          )}
        </section>
      )}

      {stage === "deck" && !session.onBreak && drill && (
        <section
          ref={deck}
          tabIndex={-1}
          className="nb-cards nb-cards-focus nb-cards-deck nb-cards-drill nb-anim-rise"
          data-solo={solo ? "" : undefined}
          aria-label={t("cards.drill.title")}
        >
          {drillCard ? (
            <>
              <div
                key={`${drillCard.it.id}:${drill.queue.length}:${drill.right}`}
                className="nb-bigcard nb-anim-turn"
                style={{
                  ...pillVars("peach"),
                  fontFamily:
                    drillCard.it.script === "uthmani"
                      ? "var(--nb-font-quran)"
                      : undefined,
                }}
              >
                <span className="nb-bigcard-corner nb-bigcard-count">
                  {t("cards.drill.title")}
                </span>
                <span className="nb-bigcard-corner nb-bigcard-kind">
                  <Tag palette="peach">
                    <Icon name="review" size={18} tone="peach" />{" "}
                    {t("cards.drill.left", { n: t.num(drill.queue.length) })}
                  </Tag>
                </span>
                <CardFace item={drillCard.it} kind={drillCard.kind} />
                {soundOf(drillCard.it.id) && (
                  <CardListen url={soundOf(drillCard.it.id)!} solid={solo} />
                )}
              </div>
              <Grade onGrade={drillGrade} />
            </>
          ) : (
            <div
              className="nb-band nb-center nb-anim-pop"
              role="status"
              style={pillVars("lime")}
            >
              {celebrate && <Celebrate burst={drill.right + 2000} />}
              <Icon name="crown" size={40} />
              <b>{t("cards.drill.done", { n: t.num(drill.right) })}</b>
            </div>
          )}
          {/* While reviewing, the way back is the bar's; once the review is done, this goes on with the challenge. */}
          {!drillCard && (
            <button
              type="button"
              className="nb-btn nb-btn-soft nb-drill-back"
              onClick={closeDrill}
            >
              {t("cards.drill.back", { n: t.num(i + 1) })}{" "}
              <Icon name="forward" size={24} tone="lavender" />
            </button>
          )}
        </section>
      )}

      {stage === "deck" && !session.onBreak && !drill && card && (
        <section
          ref={deck}
          tabIndex={-1}
          className="nb-cards nb-cards-focus nb-cards-deck nb-anim-rise"
          data-solo={solo ? "" : undefined}
          aria-label={t("lesson.cards")}
        >
          {/* The card fills the screen between the bar and the buttons. Its corners carry where the child is in
              the deck and what kind of card this is (with the speed countdown), so nothing above it moves the card;
              the arrows to the previous and next example sit over its sides. */}
          <div className="nb-bigcard-row">
            <button
              type="button"
              className="nb-bigcard-arrow nb-bigcard-prev nb-tr-press"
              aria-label={t("lesson.prevCard")}
              title={t("lesson.prevCard")}
              disabled={i === 0}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => toCard(i - 1)}
            >
              <Icon name="back" size={30} tone="lavender" />
            </button>
            <div
              key={card.it.id}
              className="nb-bigcard nb-anim-turn"
              data-back={cardBack ? "" : undefined}
              data-kind={kind === "normal" ? undefined : kind}
              style={{
                ...pillVars(card.palette),
                fontFamily:
                  card.it.script === "uthmani"
                    ? "var(--nb-font-quran)"
                    : undefined,
              }}
            >
              {!solo && (
                <span className="nb-bigcard-corner nb-bigcard-count">
                  {t("cards.progress", { n: i + 1, total: cards.length })}
                </span>
              )}
              <span className="nb-bigcard-corner nb-bigcard-kind">
                {!solo && (
                  <KindTag kind={kind} worth={worth} noPenalty={noPenalty} />
                )}
                {session.timed && !solo && (
                  <span
                    className="nb-cards-timer"
                    role="timer"
                    data-late={session.left > 0 ? undefined : ""}
                    aria-label={
                      session.left > 0
                        ? t("lesson.timeLeft", { n: session.left })
                        : t("lesson.late")
                    }
                  >
                    <Icon name="timer" size={18} />
                    {/* Once the time is up the badge keeps its colour; the strip at the card's foot says so. */}
                    {session.left > 0 && (
                      <b>{t("cards.seconds", { s: seconds })}</b>
                    )}
                  </span>
                )}
              </span>
              <CardFace
                item={card.it}
                kind={card.kind}
                mood={!answer?.here ? "wait" : answer.result === "correct" ? "ok" : "bad"}
              />
              {soundOf(card.it.id) && (
                <CardListen url={soundOf(card.it.id)!} solid={solo} />
              )}
              <FullButton on={full} onClick={toggleFull} />
              {timed && !solo && left <= 0 && (
                <p className="nb-late-note nb-anim-pop" role="status">
                  <Icon name="timer" size={20} tone="salmon" />{" "}
                  {t("cards.lateNote", {
                    n: worth?.lateCorrect ?? worth?.correct ?? 0,
                  })}
                </p>
              )}
            </div>
            <button
              type="button"
              className="nb-bigcard-arrow nb-bigcard-next nb-tr-press"
              aria-label={t("lesson.nextCard")}
              title={t("lesson.nextCard")}
              disabled={i + 1 >= cards.length}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => toCard(i + 1)}
            >
              <Icon name="forward" size={30} tone="lavender" />
            </button>
            {/* The last praise: a pill over the card's top edge that stays until the next answer. */}
            <span className="nb-bigcard-praise" role="status">
              {phrase && answer && (
                <span
                  key={answer.n}
                  className="nb-praise-pill nb-anim-pop"
                  data-miss={answer.result === "wrong" ? "" : undefined}
                >
                  {answer.result === "correct" && <Icon name="star" size={24} />} {phrase}
                </span>
              )}
            </span>
            {/* A learner alone is never told "wrong": the word is kept for later, so there is no cloud. */}
            {celebrate && answer && (answer.result === "correct" || !solo) && (
              <Effect
                at={answer.n}
                tint={lesson.stageTagToken}
                kind={
                  answer.result === "correct"
                    ? effectOf({ unit: lesson.stagePosition, picture: answer.picture, run: answer.run })
                    : "rain"
                }
              />
            )}
          </div>
          <Grade onGrade={grade} />
        </section>
      )}
    </main>
  );
}

/** The card's corner button for full screen: only the card and its buttons stay (Esc leaves). */
function FullButton({ on, onClick }: { on: boolean; onClick: () => void }) {
  const t = useT();
  const label = t(on ? "cards.fullscreenExit" : "cards.fullscreen");
  return (
    <button
      type="button"
      className="nb-bigcard-full nb-tr-press"
      aria-label={label}
      title={label}
      aria-pressed={on}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      <Icon name="fullscreen" size={22} />
    </button>
  );
}

/**
 * The bar over a learner's free practice (Card board): close, the lesson and its page with «تدريب حر», a dot per card
 * (read, here, still to read), where the reader is, and the score. Replaces the lesson bar only for a learner alone.
 */
function SoloBar({
  title,
  page,
  done,
  at,
  score,
  onClose,
  closeLabel,
}: {
  title: string;
  page: number;
  done: boolean[];
  at: number;
  score: number;
  onClose: () => void;
  closeLabel: string;
}) {
  const t = useT();
  const read = done.filter(Boolean).length;
  return (
    <header className="nb-solo-bar">
      <button
        type="button"
        className="nb-solo-close nb-tr-press"
        aria-label={closeLabel}
        title={closeLabel}
        onClick={onClose}
      >
        <Icon name="close" size={22} />
      </button>
      <div className="nb-solo-bar-mid">
        <p className="nb-solo-bar-title">
          <b lang="ar">{title}</b>
          <span aria-hidden="true"> · </span>
          <span>{t("lesson.pageTag", { page: t.num(page) })}</span>
          <Tag palette="lime">{t("cards.free")}</Tag>
        </p>
        <span
          className="nb-solo-dots"
          role="img"
          aria-label={t("cards.readOf", { n: read, total: done.length })}
        >
          {done.map((d, k) => (
            <i
              key={k}
              data-done={d ? "" : undefined}
              data-here={k === at ? "" : undefined}
            />
          ))}
        </span>
      </div>
      <span className="nb-solo-count">
        {at >= 0
          ? t("cards.progress", { n: at + 1, total: done.length })
          : t("cards.drill.title")}
      </span>
      <span className="nb-solo-score">
        <Icon name="star" size={20} />
        <span>{t("cards.score")}</span>
        <b>{t.num(score)}</b>
      </span>
    </header>
  );
}
