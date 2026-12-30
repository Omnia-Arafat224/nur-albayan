"use client";

import { useT } from "@/components/app/app-data";
import { Coming } from "@/components/book/parts";

import { ClassHome } from "./class-home";
import { useHome } from "./home-parts";
import { LearnerHome } from "./learner-home";
import { TeacherHome } from "./teacher-home";

/**
 * The site's front page, one for each way of reading (the canvas boards): a teacher (or admin) gets the calm book of
 * folding units with the student they read with (TeachHome); a learner on their own gets the page to go on from and
 * the journey of stations (Main); a class student gets their class, its page and their homework first (MainClass).
 */
export function CardsHome({ rulePages = [] }: { rulePages?: number[] }) {
  const home = useHome();
  const t = useT();
  // Until the account answers, draw neither home, so a teacher never sees the learner's flash by.
  if (!home.settled)
    return (
      <main className="nb-page nb-cards-home nb-home" aria-busy="true">
        <h1 className="nb-sr-only">{t("cards.title")}</h1>
        <div className="nb-home-top">
          <div className="nb-hero-coming">
            <Coming lines={4} />
          </div>
          <div className="nb-home-side">
            <div className="nb-card nb-side-card">
              <Coming lines={3} />
            </div>
          </div>
        </div>
        <div className="nb-card">
          <Coming />
        </div>
      </main>
    );
  if (home.staff) return <TeacherHome home={home} rulePages={rulePages} />;
  if (!home.studentId) return <LearnerHome home={home} />;
  return <ClassHome home={home} />;
}
