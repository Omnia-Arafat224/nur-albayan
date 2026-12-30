"use client";

import { GamesTour } from "@/components/app/tours";
import Link from "@/components/app/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useApp, useT } from "@/components/app/app-data";
import { useGames } from "@/components/app/games";
import { startTour } from "@/components/app/tour";
import { Select, Tabs } from "@/components/book/controls";
import { GameScene, hasScene, SceneDefs } from "@/components/book/game-scene";
import { Icon } from "@/components/book/icon";
import { Clay } from "@/components/book/clay";
import { PageHead } from "@/components/book/parts";
import { pillVars } from "@/components/book/word";
import { useParentViewer, useStaffViewer, useTeacherViewer } from "@/components/staff/reader-chip";
import { GAME_TABS, gamePlay, gameTab, PLAYABLE, type GameTab } from "@/modules/games/screens";
import { active, openMistakes } from "@/modules/progress/local";
import { useDevice } from "@/modules/progress/store";

import { currentPage } from "./journey";
import { StageBar, useStageFocus } from "./stage";

export function Games({ page }: { page: number | null }) {
  const { lessons, locale } = useApp();
  const games = useGames();
  const staff = useStaffViewer();
  // A race belongs to a class, so it is offered to teachers only.
  const teaches = useTeacherViewer();
  const parent = useParentViewer();
  const t = useT();
  const router = useRouter();
  const me = active(useDevice());
  // Only pages with words to read aloud can feed a game (an intro page has none), so the picker
  // lists those and starts on the asked-for page, then the learner's place, then the first such page.
  const playable = lessons.filter((l) => l.drillable > 0);
  const has = (n?: number) => (n !== undefined && playable.some((l) => l.bookPage === n) ? n : undefined);
  const here = currentPage(lessons, me)?.bookPage;
  const start =
    has(page ?? undefined) ??
    has(here) ??
    playable.find((l) => here !== undefined && l.bookPage > here)?.bookPage ??
    playable[0]?.bookPage;
  const bank = me ? openMistakes(me).length : 0;
  const [source, setSource] = useState(start !== undefined ? String(start) : bank ? "bank" : "");
  // Opened from a lesson (its menu's games): the lesson's bar, whose back goes to the chosen page's menu.
  const fromLesson = page !== null;
  useStageFocus(fromLesson);
  const lessonPage = /^\d+$/.test(source) ? source : String(page ?? "");
  const options = [
    ...playable.map((l) => ({
      value: String(l.bookPage),
      label: t("games.sourcePage", { page: l.bookPage, title: l.title }),
    })),
    ...(bank ? [{ value: "bank", label: t("games.sourceBank", { n: bank }) }] : []),
  ];
  const [tab, setTab] = useState<GameTab>("word");
  // Each part in the site's order, with a game borrowed from the breaks (Word Search) after the part's own.
  const inTab = (v: GameTab) =>
    games
      .filter((g) => gameTab(g) === v)
      .sort((a, b) => Number(v === "word" && a.kind === "break") - Number(v === "word" && b.kind === "break"));
  const tabs = GAME_TABS.filter((v) => inTab(v).length > 0);
  const shown = tabs.includes(tab) ? tab : (tabs[0] ?? "word");
  // A class is a teacher's word: a parent plays these with the family.
  const play = (p: string) => (p === "read" && parent ? "games.play.family" : `games.play.${p}`);
  const card = (g: (typeof games)[number], i: number) => {
    const pal = g.fillTokenKey.split(".")[2];
    const ready = PLAYABLE.has(g.key) && (g.kind === "break" || source !== "");
    const body = (
      <>
        <span className="nb-game-pic">
          {hasScene(g.key) ? <GameScene game={g.key} locale={locale.code} /> : <Icon name={g.iconKey} size={56} tone={pal} />}
        </span>
        <span className="nb-game-words">
          <b>{g.name}</b>
          <span>{t(ready ? play(gamePlay(g.key)) : "games.soon")}</span>
        </span>
      </>
    );
    const look = {
      className: "nb-game-card nb-anim-rise nb-tr-press",
      style: { ...pillVars(pal), animationDelay: `${i * 35}ms` },
    };
    return ready ? (
      <Link key={g.key} href={t.href(`/games/${g.key}?from=${source}`)} {...look}>
        {body}
      </Link>
    ) : (
      <div key={g.key} aria-disabled="true" {...look}>
        {body}
      </div>
    );
  };
  return (
    <main className={fromLesson ? "nb-page nb-focus nb-games-stage" : "nb-page"}>
      <SceneDefs />
      {fromLesson && lessonPage && (
        <StageBar back={{ label: t("cards.backToMenu"), href: t.href(`/cards/${lessonPage}`) }} />
      )}
      {teaches && lessonPage && (
        <section className="nb-stack nb-no-print" aria-labelledby="nb-challenges">
          <h2 className="nb-h2 nb-m0" id="nb-challenges">
            {t("games.challenges")}
          </h2>
          <Link href={t.href(`/live?page=${lessonPage}&race=1`)} className="nb-race-card nb-tr-press">
            <span className="nb-race-card-pic">
              <Clay name="rocket" width={70} height={70} />
            </span>
            <span className="nb-race-card-text">
              <b>{t("games.race")}</b>
              <span>{t("games.raceText")}</span>
            </span>
            <span className="nb-btn nb-btn-red nb-w-auto">{t("live.race.setup")}</span>
          </Link>
        </section>
      )}
      <PageHead
        bare
        title={t(`games.tab.${shown}`)}
        intro={t({ word: "games.intro", break: "games.breaksAbout", move: "games.moveAbout" }[shown])}
        side={
          <div className="nb-games-source" data-tour="games-source">
            <Select
              label={t("games.source")}
              value={source}
              onChange={(v) => {
                setSource(v);
                if (v !== "bank") router.replace(t.href(`/games?page=${v}`), { scroll: false });
              }}
              options={options}
            />
          </div>
        }
      />
      <Tabs
        label={t("games.tabs")}
        tabs={[...tabs]}
        value={shown}
        onChange={setTab}
        panel="nb-games-panel"
        name={(v) => (
          <>
            {t(`games.tab.${v}`)} <span className="nb-tab-n">{t.num(inTab(v).length)}</span>
          </>
        )}
      />
      <div
        className="nb-game-cards"
        role="tabpanel"
        id="nb-games-panel"
        aria-labelledby={`nb-tab-${shown}`}
        data-tour="games-list"
      >
        {inTab(shown).map(card)}
      </div>
      {staff && (
        <section className="nb-card nb-games-tour nb-no-print">
          <Icon name="question" size={40} tone="pink" />
          <div className="nb-grow">
            <h2 className="nb-h3 nb-m0">{t("games.tourTitle")}</h2>
            <p className="nb-muted nb-m0">{t(parent ? "games.tourTextHome" : "games.tourText", { n: t.num(4) })}</p>
          </div>
          <button type="button" className="nb-btn nb-btn-soft nb-w-auto" onClick={() => startTour("games")}>
            {t("games.tourStart")}
          </button>
        </section>
      )}
      <GamesTour />
    </main>
  );
}
