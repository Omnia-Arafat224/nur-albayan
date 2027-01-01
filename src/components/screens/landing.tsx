"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { useApp, useT } from "@/components/app/app-data";
import { useMe, useNewcomer } from "@/components/app/account";
import { Entry, type EntryProps, type EntryStep } from "@/components/app/entry";
import { SEASON_PIC, useGreeting, useSeason } from "@/components/app/season";
import { Header } from "@/components/app/header";
import { staffArea } from "@/components/app/staff-area";
import { VisitHead } from "@/components/app/visit-head";
import Link from "@/components/app/link";
import { Clay, type ClayName } from "@/components/book/clay";
import { SiteFooter } from "@/components/app/site-footer";
import { TryGame } from "@/components/try-game/try-game";
import { Button } from "@/components/book/ui";
import { tokenVar } from "@/components/book/word";
import { active } from "@/modules/progress/local";
import { readDevice } from "@/modules/progress/store";
import { VERSE_FONT, VERSES } from "@/modules/site/verses";

/**
 * The front page (the Landing board): a verse, what the site is, and the way in. "Start here" opens the window
 * that asks who is here, for a new account, and "Sign in" the one for whoever has an account; everything after that happens in windows over this page (see `Entry`).
 */
export function Landing({
  open = null,
  stay,
  known,
  verse,
  greeter: visitor,
  ...entry
}: EntryProps & {
  /** The window open when the page arrives (the sign-in address). */
  open?: EntryStep | null;
  /** Stay here even when this device has a reader: they came to sign in, or by the logo. */
  stay?: boolean;
  /** Someone signed in, as the server knows: they go on reading, with no way in to pick. */
  known?: Known | null;
  /** This visit's verse, by its place in the list. */
  verse: number;
  greeter: ClayName;
}) {
  const { locale, lessons } = useApp();
  const t = useT();
  const router = useRouter();
  const { me } = useMe();
  const fresh = useNewcomer();
  // Where an account is needed, a reader kept on this device signs in like anyone new.
  const newcomer = entry.guests ? fresh && !known : !known && !me?.viewer && !me?.student;
  const signedIn = !!known || !!me?.student;
  const season = useSeason();
  const greeting = useGreeting(season);
  const greeter = (season && SEASON_PIC[season]) || visitor;
  const [step, setStep] = useState<EntryStep | null>(open);
  // The windows are drawn over the document, so one that is open from the start waits for the browser.
  const here = useSyncExternalStore(noChange, () => true, () => false);
  const opener = useRef<HTMLElement | null>(null);
  const start = (to: EntryStep, e: React.MouseEvent<HTMLElement>) => {
    opener.current = e.currentTarget;
    setStep(to);
  };
  // The windows follow one another, so the page itself gives the focus back to the button that opened the first.
  const go = (to: EntryStep | null) => {
    setStep(to);
    if (!to) requestAnimationFrame(() => opener.current?.focus());
  };
  // A move here inside the site (the page's own script only runs on a full load).
  useEffect(() => {
    if (!stay && active(readDevice())) router.replace(`/${locale.code}/cards`);
    // Only as the page opens: a reader made in the windows goes on by themselves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="nb-visit">
      {VERSE_FONT.url && <link rel="stylesheet" href={VERSE_FONT.url} precedence="default" />}
      {signedIn ? (
        // Someone signed in keeps the header of every other screen: their pages, dashboard and account are one press away.
        <Header viewer={known?.staff ? { displayName: known.name, roleKey: known.roleKey, avatar: known.avatar } : undefined} />
      ) : (
        <VisitHead
          start={
            <>
              <a href="#try" className="nb-visit-link">
                {t("try.link")}
              </a>
              <Link href={t.href("/guide")} className="nb-visit-link nb-visit-guide">
                {t("entry.guide")}
              </Link>
            </>
          }
        >
          <Button kind="primary" className="nb-visit-in" onClick={(e) => start("login", e)}>
            {t("signIn.title")}
          </Button>
        </VisitHead>
      )}
      <main className="nb-page nb-land">
        <VerseBand at={verse} />
        <section className="nb-land-hero" aria-labelledby="nb-land-title">
          <div className="nb-land-text">
            <span className="nb-land-tag">{t("landing.tag", { n: t.num(lessons.at(-1)?.bookPage ?? lessons.length) })}</span>
            <h1 id="nb-land-title" className="nb-land-title">
              <span className="nb-land-book">{t("landing.book")}</span>
              <span>{known ? t("entry.welcome", { name: known.name }) : t("landing.title")}</span>
            </h1>
            <p className="nb-m0">{t(known ? (known.staff ? "landing.staffText" : "landing.learnerText") : "landing.text")}</p>
            <div className={`nb-land-do${known ? " nb-land-own" : ""}`}>
              {known ? (
                <OwnPlaces known={known} />
              ) : newcomer ? (
                <>
                  <Button kind="yellow" icon="play" onClick={(e) => start("who", e)}>
                    {t("landing.start")}
                  </Button>
                  {/* The test needs an account while the lessons are closed to visitors. */}
                  {entry.guests && (
                    <Button kind="soft" onClick={(e) => start("level", e)}>
                      {t("placement.title")}
                    </Button>
                  )}
                </>
              ) : (
                <Button kind="yellow" icon="play" href={t.href("/cards")}>
                  {t("home.goOn")}
                </Button>
              )}
            </div>
          </div>
          <div className="nb-land-art" aria-hidden="true">
            <i className="nb-land-sun" />
            <i className="nb-land-card" />
            <i className="nb-land-card" />
            <div className="nb-land-card nb-land-front">
              <span className="nb-land-page">{t("landing.cardPage", { page: t.num(12) })}</span>
              <span className="nb-land-word" lang="ar" dir="rtl">
                {t("landing.word")
                  .split("|")
                  .map((letter, i) => (
                    <span key={i} style={{ color: tokenVar(["color.red", "color.blue", "color.teal"][i % 3]) }}>
                      {letter}
                    </span>
                  ))}
              </span>
              <span className="nb-land-grade">
                <b>{t("landing.right")}</b>
                <b>{t("landing.again")}</b>
              </span>
            </div>
            {(["dates", "fish", "butterfly", "star"] as const)
              .filter((n) => n !== greeter)
              .map((n) => (
                <span key={n} className={`nb-land-bit nb-land-${n}`}>
                  <Clay name={n} width={70} />
                </span>
              ))}
            <span className="nb-land-greeter">
              <span className="nb-land-hello" {...greeting?.mark}>
                {greeting?.hello ?? t("landing.hello")}
              </span>
              <Clay name={greeter} width={170} />
            </span>
          </div>
        </section>
        {!signedIn && (
          <TryGame
            join={
              <Button kind="yellow" className="nb-try-join" onClick={(e) => start("who", e)}>
                {t("try.join")}
              </Button>
            }
          />
        )}
      </main>
      <SiteFooter visitor={!signedIn} />
      {here && step && <Entry {...entry} step={step} go={go} />}
    </div>
  );
}

const noChange = () => () => {};

/** Whoever is signed in, as the server knows them. */
export type Known = { name: string; roleKey: string; avatar: string | null; staff: boolean };

/** Where someone signed in goes from here: a grown-up's dashboard first, a learner's reading first. */
function OwnPlaces({ known }: { known: Known }) {
  const t = useT();
  const area = staffArea(known.roleKey);
  return known.staff ? (
    <>
      <Button kind="yellow" icon="grid-3" href={t.href(area.path)}>
        {t(area.label)}
      </Button>
      <Button kind="soft" icon="book" href={t.href("/cards")}>
        {t(area.open)}
      </Button>
      <Button kind="soft" icon="cards" href={t.href("/games")}>
        {t("nav.games")}
      </Button>
    </>
  ) : (
    <>
      <Button kind="yellow" icon="play" href={t.href("/cards")}>
        {t("home.goOn")}
      </Button>
      <Button kind="soft" icon="cards" href={t.href("/games")}>
        {t("nav.games")}
      </Button>
      <Button kind="soft" icon="crown" href={t.href("/profile")}>
        {t("nav.profile")}
      </Button>
    </>
  );
}

/** One verse, big and centred: picked anew each time the page is loaded, and still while it is read. */
function VerseBand({ at }: { at: number }) {
  const { locale } = useApp();
  const t = useT();
  const v = VERSES[at];
  return (
    <figure
      className="nb-verse"
      aria-label={t("landing.verse")}
      style={
        { "--glow": tokenVar(`color.pill.${v.tone}.fill`), "--verse": `"${VERSE_FONT.family}"` } as React.CSSProperties
      }
    >
      <blockquote lang="ar" dir="rtl" data-long={v.text.length > 45 ? "" : undefined}>
        {`\uFD3F${v.text}\uFD3E`}
      </blockquote>
      <figcaption>{v.ref[locale.code] ?? v.ref.ar}</figcaption>
    </figure>
  );
}
