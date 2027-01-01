"use client";

import type { ReactNode } from "react";

import { useApp, useT } from "@/components/app/app-data";
import { useSkillLevel } from "@/components/app/skill-level";
import { useHideScores } from "@/components/app/sound";
import { Clay, type ClayName } from "@/components/book/clay";
import { Icon } from "@/components/book/icon";
import { pillVars } from "@/components/book/word";
import { dueWords, type LocalProfile, streakOf, totalStars } from "@/modules/progress/local";

/** What the achievements are drawn with, on the reader's page and on the badges page: the level panel and the medals. */

const RING = 415;

/**
 * The level panel, as on the Profile board: the ring that fills up to the next level around the star count, the
 * level's name, what is left to the next, and three figures. A learner with scores hidden sees the level's number
 * in the star instead of the count.
 */
export function LevelPanel({ me }: { me: LocalProfile | null }) {
  const t = useT();
  const { current, next, left } = useSkillLevel(me);
  const hideScores = useHideScores();
  const stars = me ? totalStars(me) : 0;
  const done = next?.unit ? next.unit.done / next.unit.pages.length : 1;
  const figures: { pic: ClayName; pal: string; n: number; label: string }[] = [
    {
      pic: "pencil",
      pal: "mint",
      n: Object.values(me?.records ?? {}).filter((r) => r.completedCount > 0).length,
      label: "level.figPages",
    },
    { pic: "candle", pal: "yellow", n: me ? streakOf(me) : 0, label: "level.figDays" },
    { pic: "letter", pal: "pink", n: me ? dueWords(me).length : 0, label: "level.figDue" },
  ];
  return (
    <section className="nb-level-panel nb-anim-rise" aria-labelledby="nb-level-name">
      <span
        className="nb-level-ring"
        role="img"
        aria-label={
          (next?.unit ? `${t("level.meter", { unit: next.unit.title })}: ${t.pct(done)}` : t("level.top")) +
          (hideScores ? "" : ` · ${t("nav.starsN", { n: stars })}`)
        }
      >
        <svg viewBox="0 0 150 150" aria-hidden="true">
          <circle cx="75" cy="75" r="66" />
          <circle className="on" cx="75" cy="75" r="66" strokeDasharray={`${Math.round(RING * done)} ${RING}`} />
        </svg>
        <Clay name="star" width={96} />
        <b aria-hidden="true">{t.num(hideScores ? current.position : stars)}</b>
      </span>
      <div className="nb-level-text">
        <span className="nb-level-soft">{t("profile.levelN", { n: t.num(current.position) })}</span>
        <h2 id="nb-level-name">{t(current.key)}</h2>
        <span className="nb-level-soft">{next ? t("level.toNext", { n: left, name: t(next.key) }) : t("level.top")}</span>
        <ul className="nb-level-figs nb-plain">
          {figures.map((f) => (
            <li key={f.pic} style={pillVars(f.pal)}>
              <Clay name={f.pic} />
              <span>
                <b>{t.num(f.n)}</b>
                <span>{t(f.label, { n: f.n })}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <Clay name="giraffe" width={180} className="nb-level-giraffe" />
    </section>
  );
}

/** One badge drawn as a medal on its ribbon, in the badge's colour once it is earned. */
export function MedalPic({ badge, on }: { badge: { iconKey: string; fillTokenKey: string }; on: boolean }) {
  return (
    <span
      className="nb-medal-pic"
      data-on={on || undefined}
      style={pillVars(badge.fillTokenKey.split(".")[2])}
      aria-hidden="true"
    >
      <svg viewBox="0 0 86 96">
        <path className="ribbon" d="M26 4 L38 40 L28 44 L16 8Z M60 4 L48 40 L58 44 L70 8Z" />
        <circle className="disc" cx="43" cy="58" r="30" />
        <circle className="rim" cx="43" cy="58" r="22" />
      </svg>
      <Icon name={on ? badge.iconKey : "lock"} size={26} colours={{ fill: "color.surface", line: "color.surface" }} />
    </span>
  );
}

/** The badges as medals: coloured once earned, grey with a lock until then; the state is written too. */
export function Medals({ me, title, side }: { me: LocalProfile | null; title: ReactNode; side?: ReactNode }) {
  const t = useT();
  const { catalog } = useApp();
  const earned = new Set(me?.badges ?? []);
  return (
    <section className="nb-medals" aria-labelledby="nb-medals-title">
      <div className="nb-spread">
        <h2 className="nb-h2 nb-m0" id="nb-medals-title">
          {title}
        </h2>
        {side}
      </div>
      <ul className="nb-medal-list nb-plain">
        {catalog.badges.map((b) => {
          const on = earned.has(b.key);
          return (
            <li key={b.key} className="nb-medal" data-on={on || undefined} style={pillVars(b.fillTokenKey.split(".")[2])}>
              <MedalPic badge={b} on={on} />
              <b>{b.name}</b>
              <span className="nb-medal-what">{b.description}</span>
              <span className="nb-medal-state">{t(on ? "badges.earned" : "badges.locked")}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
