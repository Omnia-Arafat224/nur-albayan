"use client";

import { BookLists, ReviewBand, useHome } from "./home-parts";
import { LearnerHome } from "./learner-home";
import { TeacherHome } from "./teacher-home";
import { useT } from "@/components/app/app-data";
import { Dua } from "@/components/book/dua";
import { Icon } from "@/components/book/icon";
import { Tag } from "@/components/book/parts";

import { GoToPage } from "./home-parts";

/**
 * The site's front page, one for each way of reading (the canvas boards): a teacher (or admin) gets the calm book of
 * folding units with the student they read with (TeachHome); a learner on their own gets the page to go on from and
 * the journey of stations (Main). A class student keeps the book of units until their own home (MainClass) is built.
 */
export function CardsHome({ rulePages = [] }: { rulePages?: number[] }) {
  const home = useHome();
  // Until the account answers, draw neither home, so a teacher never sees the learner's flash by.
  if (!home.settled) return <main className="nb-page nb-cards-home nb-home" aria-busy="true" />;
  if (home.staff) return <TeacherHome home={home} rulePages={rulePages} />;
  if (!home.classStudent) return <LearnerHome home={home} />;
  return <ClassHome home={home} rulePages={rulePages} />;
}

function ClassHome({ home, rulePages }: { home: ReturnType<typeof useHome>; rulePages: number[] }) {
  const t = useT();
  return (
    <main className="nb-page nb-cards-home nb-home">
      <div className="nb-home-head">
        <h1 className="nb-h2 nb-m0">{t("cards.title")}</h1>
        <Tag palette="lavender">
          <Icon name="cards" size={18} /> {t("cards.pages", { n: home.lessons.length })}
        </Tag>
        <span className="nb-home-head-end">
          <GoToPage lessons={home.lessons} />
        </span>
      </div>
      <ReviewBand home={home} />
      <BookLists home={home} rulePages={rulePages} />
      <Dua />
    </main>
  );
}
