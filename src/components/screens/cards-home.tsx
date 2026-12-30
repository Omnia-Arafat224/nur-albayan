"use client";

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
  // Until the account answers, draw neither home, so a teacher never sees the learner's flash by.
  if (!home.settled) return <main className="nb-page nb-cards-home nb-home" aria-busy="true" />;
  if (home.staff) return <TeacherHome home={home} rulePages={rulePages} />;
  if (!home.studentId) return <LearnerHome home={home} />;
  return <ClassHome home={home} />;
}
