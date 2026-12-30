"use client";

import { useEffect, useState } from "react";

import { useApp, useT } from "@/components/app/app-data";
import Link from "@/components/app/link";
import { Clay } from "@/components/book/clay";
import { Dialog } from "@/components/book/dialog";
import { Icon } from "@/components/book/icon";
import { Meter } from "@/components/book/parts";
import { pillVars } from "@/components/book/word";
import { badgeProgress, type LocalProfile } from "@/modules/progress/local";
import { type Unit, unitDone, unitsOf } from "@/modules/progress/skill";

import { MedalPic } from "./achievements";

/**
 * The big moments of a learner (Moments board): a whole unit finished, a new badge. The ribbons fall once behind the
 * window, which then stays until the reader chooses. Both at once: the unit first, then the badge.
 */
export function Moments({ me, unit, badge }: { me: LocalProfile; unit: Unit | null; badge: string | null }) {
  const [shown, setShown] = useState<("unit" | "badge")[]>(() => [
    ...(unit ? (["unit"] as const) : []),
    ...(badge ? (["badge"] as const) : []),
  ]);
  const next = () => setShown((s) => s.slice(1));
  if (shown[0] === "unit" && unit) return <UnitMoment me={me} unit={unit} onClose={next} />;
  if (shown[0] === "badge" && badge) return <BadgeMoment me={me} badge={badge} onClose={next} />;
  return null;
}

/** The unit's name without its number: "The vowels" of "Unit 1: The vowels". */
const shortName = (title: string) => title.split(/[:：]/).at(-1)!.trim();

function UnitMoment({ me, unit, onClose }: { me: LocalProfile; unit: Unit; onClose: () => void }) {
  const t = useT();
  const { lessons } = useApp();
  const units = unitsOf(lessons, me);
  // The book's seven units; the alphabet before them has no number.
  const path = units.filter((u) => u.position > 1);
  const next = units.find((u) => u.position > unit.position) ?? null;
  const cards = lessons.filter((l) => unit.pages.includes(l.bookPage)).reduce((n, l) => n + l.drillable, 0);
  const figures = [
    { pal: "lavender", n: unit.pages.length, label: t("moment.pages") },
    { pal: "sky", n: cards, label: t("moment.cards") },
    { pal: "yellow", n: unit.stars, label: t("moment.stars") },
  ];
  return (
    <Dialog
      wide
      onClose={onClose}
      title={unit.title}
      art={
        <span className="nb-moment-art">
          <span className="nb-moment-rays nb-anim-rays" aria-hidden="true" />
          <span className="nb-moment-disc" aria-hidden="true">
            {unit.position > 1 ? t.num(unit.position - 1) : <Clay name="star" width={64} />}
          </span>
          <Clay name="giraffe" width={78} className="nb-moment-giraffe" />
          <span className="nb-moment-tag" data-tone="ok">
            {t("moment.unitTag")}
          </span>
        </span>
      }
      actions={
        <span className="nb-moment-btns">
          {next && (
            <Link href={t.href(`/cards/${next.pages[0]}`)} className="nb-btn nb-btn-primary nb-btn-big">
              {t("moment.nextUnit")}
            </Link>
          )}
          <Link href={t.href(`/badges/certificate/${unit.position}`)} className="nb-btn nb-btn-soft nb-btn-big">
            {t("moment.certificate")}
          </Link>
        </span>
      }
    >
      <p className="nb-m0 nb-moment-text">
        {next ? t("moment.unitText", { next: shortName(next.title) }) : t("level.top")}
      </p>
      <ul className="nb-moment-figs nb-plain">
        {figures.map((f) => (
          <li key={f.pal} style={pillVars(f.pal)}>
            <b>{t.num(f.n)}</b>
            <span>{f.label}</span>
          </li>
        ))}
      </ul>
      <ol className="nb-moment-path nb-plain" aria-label={t("moment.path")}>
        {path.map((u) => (
          <li key={u.position} data-state={unitDone(u) ? "done" : u.position === next?.position ? "next" : undefined}>
            <span aria-hidden="true">
              {unitDone(u) ? <Icon name="check" size={20} colours={WHITE} /> : t.num(u.position - 1)}
            </span>
            <b>{shortName(u.title)}</b>
            {unitDone(u) && <span className="nb-sr-only">{t("badges.levelDone")}</span>}
          </li>
        ))}
      </ol>
    </Dialog>
  );
}

const WHITE = { fill: "color.surface", line: "color.surface" };

function BadgeMoment({ me, badge: key, onClose }: { me: LocalProfile; badge: string; onClose: () => void }) {
  const t = useT();
  const { catalog } = useApp();
  const badge = catalog.badges.find((b) => b.key === key);
  if (!badge) return null;
  const got = catalog.badges.filter((b) => me.badges.includes(b.key));
  const next = catalog.badges.find((b) => !me.badges.includes(b.key));
  const way = next && badgeProgress(me, next);
  return (
    <Dialog
      wide
      onClose={onClose}
      title={badge.name}
      art={
        <span className="nb-moment-art">
          <span className="nb-moment-rays nb-anim-rays" data-gold="" aria-hidden="true" />
          <span className="nb-moment-medal nb-anim-pop">
            <MedalPic badge={badge} on />
          </span>
          <span className="nb-moment-tag" data-tone="gold">
            {t("moment.badgeTag")}
          </span>
        </span>
      }
      actions={
        <span className="nb-moment-btns">
          <button type="button" className="nb-btn nb-btn-primary nb-btn-big" onClick={onClose}>
            {t("moment.goOn")}
          </button>
          <Link href={t.href("/badges")} className="nb-btn nb-btn-soft nb-btn-big">
            {t("moment.myBadges")}
          </Link>
        </span>
      }
    >
      <p className="nb-m0 nb-moment-text">{badge.description}</p>
      <div className="nb-moment-way">
        <b>{t("moment.count", { n: t.num(got.length), total: t.num(catalog.badges.length) })}</b>
        {next && way && (
          <>
            <span>{t("moment.nextBadge", { name: next.name })}</span>
            <Meter value={way.have / way.need} label={t("moment.nextBadge", { name: next.name })} palette="lime" />
            <span>{t("moment.left", { n: Math.max(1, way.need - way.have) })}</span>
          </>
        )}
      </div>
    </Dialog>
  );
}

/** How long the teacher's small notice stays. */
const NOTICE_MS = 9000;

/** The same badge on the teacher's screen: a small notice over the page that leaves by itself, with a way to them all. */
export function BadgeNotice({ badge: key, name }: { badge: string; name: string }) {
  const t = useT();
  const { catalog } = useApp();
  const [on, setOn] = useState(true);
  useEffect(() => {
    const id = window.setTimeout(() => setOn(false), NOTICE_MS);
    return () => window.clearTimeout(id);
  }, []);
  const badge = catalog.badges.find((b) => b.key === key);
  if (!on || !badge) return null;
  return (
    <div className="nb-moment-notice nb-anim-pop" role="status">
      <MedalPic badge={badge} on />
      <span>
        <b>{t("moment.forStudent", { name })}</b>
        <span>
          {badge.name} · {badge.description}
        </span>
      </span>
      <Link href={t.href("/badges")}>{t("moment.theirBadges")}</Link>
    </div>
  );
}
