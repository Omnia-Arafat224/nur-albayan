"use client";

import Link from "@/components/app/link";
import { useRouter } from "next/navigation";
import { type CSSProperties, useEffect, useState } from "react";

import { useApp, useNumbering, useT } from "@/components/app/app-data";
import { Shower } from "@/components/book/effect";
import { Clay } from "@/components/book/clay";
import { Select } from "@/components/book/controls";
import { SeasonArt, useGreeting, useSeason } from "@/components/app/season";
import { Icon } from "@/components/book/icon";
import { Meter, PrintButton } from "@/components/book/parts";
import { pillVars } from "@/components/book/word";
import type { LocalProfile } from "@/modules/progress/local";
import { type Unit, unitDone, unitsOf } from "@/modules/progress/skill";
import { opening } from "@/components/app/opening";

export type Stage = Unit;

/** The book's stages with the learner's progress through each (the same count as the skill levels). */
export const stagesOf = unitsOf;

const earned = unitDone;

/** The name's size on the sheet: the full 48, less for a long name, which stays whole on its one line. */
const nameSize = (name: string) =>
  Math.min(48, Math.round(740 / (0.6 * Math.max(1, name.replace(/\p{M}/gu, "").length))));

/** The certificates on the achievements page: one per stage, open once all its pages are read. */
export function Certificates({ me }: { me: LocalProfile }) {
  const { lessons } = useApp();
  const t = useT();
  const stages = stagesOf(lessons, me);
  const got = stages.filter(earned).length;
  return (
    <section className="nb-card nb-anim-rise">
      <div className="nb-spread">
        <h2 className="nb-h2">{t("cert.title")}</h2>
        <span className="nb-muted">{t("cert.count", { n: t.num(got), total: t.num(stages.length) })}</span>
      </div>
      <p className="nb-sub">{t("cert.intro")}</p>
      <ul className="nb-grid nb-grid-200 nb-plain">
        {stages.map((s) => {
          const on = earned(s);
          return (
            <li
              key={s.position}
              className={`nb-cert-tile${on ? "" : " locked"}`}
              style={pillVars(on ? "yellow" : "gray")}
            >
              <Icon name={on ? "certificate" : "lock"} size={36} tone={on ? "yellow" : "gray"} />
              <b lang="ar" className="nb-book-text">
                {s.title}
              </b>
              <Meter
                value={s.done / s.pages.length}
                palette={on ? "yellow" : "lime"}
                label={t("cert.pages", { n: t.num(s.done), total: t.num(s.pages.length) })}
              />
              <span className="nb-muted nb-small">
                {t("cert.pages", { n: t.num(s.done), total: t.num(s.pages.length) })}
              </span>
              {on ? (
                <Link href={t.href(`/badges/certificate/${s.position}`)} className="nb-btn nb-btn-soft nb-btn-share">
                  {t("cert.open")}
                </Link>
              ) : (
                <Link
                  href={t.href(`/cards/${s.pages.find((p) => !me.records[String(p)]?.completedCount) ?? s.pages[0]}`)}
                  className="nb-btn nb-btn-soft nb-btn-share"
                >
                  {t("cert.next")}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The teacher of the signed-in learner's class, when there is one; null otherwise. */
function useTeacher(linked: boolean) {
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    if (!linked) return;
    let live = true;
    void opening<{ teacher?: string | null }>("me", "/api/v1/me").then((d) => live && setName(d?.teacher ?? null));
    return () => {
      live = false;
    };
  }, [linked]);
  return name;
}

/** The certificate's looks, as on the Certificate board. */
const LOOKS = [
  { key: "corners", pic: "corner" },
  { key: "laurel", pic: "laurel" },
  { key: "ribbon", pic: "rosette" },
  { key: "kids", pic: "giraffe" },
] as const;
type Look = (typeof LOOKS)[number]["key"];

/** One stage's certificate, made to print (or save as PDF) and give to the family. */
export function Certificate({ me, position }: { me: LocalProfile | null; position: number }) {
  const { lessons, locale, catalog } = useApp();
  const nu = useNumbering();
  const t = useT();
  const router = useRouter();
  const [look, setLook] = useState<Look>("corners");
  const teacher = useTeacher(Boolean(me?.link));
  const season = useSeason();
  const greeting = useGreeting(season);
  const stages = stagesOf(lessons, me);
  const stage = stages.find((s) => s.position === position);
  const got = stages.filter(earned);
  const maxStars = Math.max(0, ...(catalog.scoring?.stars ?? []).map((s) => s.stars));
  const date = new Intl.DateTimeFormat(`${locale.code}-u-nu-${nu}`, { dateStyle: "long" });

  if (!me || !stage || !earned(stage))
    return (
      <section className="nb-card nb-anim-rise nb-center nb-cert-locked">
        <Icon name="lock" size={56} tone="gray" />
        <h1 className="nb-h1">{stage ? t("cert.headingOf", { unit: stage.title }) : t("cert.heading")}</h1>
        <p className="nb-sub">{t("cert.locked")}</p>
        {/* How far the stage is, and its next unread page, so the way to the certificate is one press away. */}
        {me && stage && (
          <>
            <Meter
              value={stage.done / stage.pages.length}
              palette="lime"
              label={t("cert.pages", { n: t.num(stage.done), total: t.num(stage.pages.length) })}
            />
            <span className="nb-muted">
              {t("cert.pages", { n: t.num(stage.done), total: t.num(stage.pages.length) })}
            </span>
            <Link
              href={t.href(
                `/cards/${stage.pages.find((p) => !me.records[String(p)]?.completedCount) ?? stage.pages[0]}`,
              )}
              className="nb-btn nb-btn-ok nb-w-auto"
            >
              {t("cert.next")} <Icon name="forward" size={22} />
            </Link>
          </>
        )}
        <Link href={t.href("/badges")} className="nb-btn nb-btn-quiet nb-w-auto">
          {t("cert.back")}
        </Link>
      </section>
    );

  return (
    <>
      {/* Once, as the certificate opens: it is the learner's moment (hidden with less motion). */}
      <Shower seed={position} />
      <div className="nb-cert-bar nb-no-print">
        <Link href={t.href("/badges")} className="nb-btn nb-btn-quiet nb-w-auto">
          <Icon name="back" size={20} tone="lavender" /> {t("cert.back")}
        </Link>
        {got.length > 1 && (
          <Select
            label={t("cert.which")}
            value={String(position)}
            options={got.map((s) => ({ value: String(s.position), label: s.title }))}
            onChange={(v) => router.push(t.href(`/badges/certificate/${v}`))}
          />
        )}
        <PrintButton icon="certificate" label={t("cert.print")} />
      </div>
      <div className="nb-cert-looks nb-no-print" role="group" aria-label={t("cert.look")}>
        {LOOKS.map((l) => (
          <button
            key={l.key}
            type="button"
            className="nb-cert-look nb-tr-press"
            aria-pressed={look === l.key}
            onClick={() => setLook(l.key)}
          >
            <Clay name={l.pic} width={56} height={56} />
            <span>
              <b>{t(`cert.look.${l.key}`)}</b>
              <span>{t(`cert.look.${l.key}.about`)}</span>
            </span>
          </button>
        ))}
      </div>
      <div className="nb-cert-frame">
        <article
          className="nb-cert"
          data-look={look}
          data-feast={season ?? undefined}
          aria-label={t("cert.heading")}
          style={{ "--name": nameSize(me.name) } as CSSProperties}
        >
          {/* Printed in Ramadan or on a feast day: the season hangs at its top and its greeting sits on the frame. */}
          {season && <SeasonArt season={season} />}
          {greeting && (
            <p className="nb-cert-feast" {...greeting.mark}>
              {greeting.text}
            </p>
          )}
          <div className="nb-cert-in">
            {look === "corners" &&
              [1, 2, 3, 4].map((n) => <Clay key={n} name="corner" width={104} className="nb-cert-corner" />)}
            {look === "ribbon" && <Clay name="rosette" width={110} height={160} className="nb-cert-rosette" />}
            {look === "kids" && (
              <>
                <span className="nb-cert-dots" aria-hidden="true">
                  {Array.from({ length: 10 }, (_, n) => (
                    <i key={n} />
                  ))}
                </span>
                <Clay name="giraffe" width={140} className="nb-cert-giraffe" />
                <Clay name="butterfly" width={92} className="nb-cert-butterfly" />
              </>
            )}
            <p className="nb-cert-brand">{t("brand.name")}</p>
            <h1 className="nb-cert-h">{t("cert.heading")}</h1>
            <p className="nb-cert-line">{t("cert.givenTo")}</p>
            <p className="nb-cert-name" dir="auto">
              {me.name}
            </p>
            <p className="nb-cert-line">{t("cert.for")}</p>
            <p className="nb-cert-stage nb-book-text" lang="ar">
              {stage.title}
            </p>
            <p className="nb-cert-line">
              {t("cert.stats", {
                pages: t.num(stage.pages.length),
                stars: t.num(stage.stars),
                max: t.num(stage.pages.length * maxStars),
              })}
            </p>
            <p className="nb-cert-dua">{t("cert.dua")}</p>
            <div className="nb-cert-foot">
              <div>
                <span className="nb-cert-sign" dir="auto">
                  {teacher ?? " "}
                </span>
                <span className="nb-muted">{t("cert.teacher")}</span>
              </div>
              <span className="nb-cert-seal" aria-hidden="true">
                {look === "laurel" && <Clay name="laurel" width={170} height={160} className="nb-cert-laurel" />}
                <Clay name="star" width={84} className="nb-cert-star" />
              </span>
              <div>
                <span className="nb-cert-sign">{date.format(new Date())}</span>
                <span className="nb-muted">{t("cert.date")}</span>
              </div>
            </div>
          </div>
        </article>
      </div>
    </>
  );
}
