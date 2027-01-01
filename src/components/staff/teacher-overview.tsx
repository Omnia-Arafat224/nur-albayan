"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { useAgo } from "@/components/app/ago";
import { useT } from "@/components/app/app-data";
import { Avatar } from "@/components/app/header";
import { Leaderboard } from "@/components/app/leaderboard";
import Link from "@/components/app/link";
import { PresentButton } from "@/components/app/present-button";
import { DashboardTour } from "@/components/app/tours";
import { track } from "@/components/app/usage";
import { SearchField } from "@/components/book/controls";
import { Icon } from "@/components/book/icon";
import { Kpis, Meter, PageHead, PrintButton, ScrollBox } from "@/components/book/parts";
import { Pill } from "@/components/book/word";
import type { LeaderRow } from "@/modules/classroom/leaderboard";
import type { Overview } from "@/modules/classroom/service";
import { matchesSearch } from "@/modules/i18n/search";

import { DeleteStudent } from "./delete-student";
import { EditStudent } from "./edit-student";
import { AddStudent } from "./add-student";
import { ClassCode } from "./class-code";
import { ClassPicker } from "./class-picker";
import { StrayReaders } from "@/components/staff/stray-readers";
import { StartHere } from "./start-here";

/** The colour of an accuracy bar (a display threshold, not scoring): on track, needs watching, needs help. */
const barOf = (accuracy: number) => (accuracy >= 0.8 ? "lime" : accuracy >= 0.7 ? "yellow" : "salmon");
/** How many places of the leaderboard the dashboard shows. */
const TOP = 3;
/** From this many words to review, the count is marked. */
const MANY_WORDS = 8;

/**
 * "My students": the class (or the teacher's own readers) at a glance. The first steps for a new teacher, the class
 * and its code, four figures of the last days, then every student in a table that can be searched, with the words
 * most of them stumble on and the class's first places beside it.
 */
export function TeacherOverview({
  classes,
  overview,
  leaders,
  leadersShared,
  strays = [],
}: {
  /** Readers on the teacher's own device who read but are in no class (StrayReaders). */
  strays?: { id: string; name: string }[];
  classes: { id: string; name: string; students: number; own?: boolean }[];
  overview: Overview | null;
  leaders: LeaderRow[] | null;
  /** Whether the class's students see the leaderboard too (the class's settings). */
  leadersShared: boolean;
}) {
  const t = useT();
  const { ago } = useAgo();
  const router = useRouter();
  const [query, setQuery] = useState("");
  if (!overview)
    return (
      <PageHead title={t("staff.myStudents")} intro={t("teacher.noClass")}>
        <Link href={t.href("/teacher/classes")} className="nb-btn nb-btn-primary nb-w-auto nb-self-start">
          {t("classes.manage")}
        </Link>
      </PageHead>
    );
  const { kpis, students, hardest, classroom } = overview;
  // A teacher who works without classes sees their own readers: no class to print or to set.
  const own = classes.some((c) => c.own);
  const shown = students.filter((s) => matchesSearch(s.name, query));
  const settings = `${t.href("/teacher/settings")}?class=${classroom.id}`;
  const kpi = [
    {
      icon: "check",
      pal: "mint",
      value: kpis.accuracy == null ? "–" : t.pct(kpis.accuracy),
      label: "teacher.kpiAccuracy",
    },
    { icon: "book", pal: "sky", value: t.num(kpis.lessonsDone), label: "teacher.kpiLessons" },
    { icon: "box", pal: "rose", value: t.num(kpis.bankWords), label: "teacher.kpiBank" },
    {
      icon: "candle",
      pal: "yellow",
      value: t("teacher.todayOf", { n: t.num(kpis.readToday), total: t.num(students.length) }),
      label: "teacher.kpiToday",
    },
  ];
  return (
    <div className="nb-stack-lg">
      <StartHere
        students={students.length > 0}
        read={kpis.lessonsDone > 0 || students.some((s) => Boolean(s.reachedPage))}
      />
      <div className="nb-my-head" data-tour="dash-actions">
        <h1 className="nb-h1 nb-m0">{t("staff.myStudents")}</h1>
        <span className="nb-no-print">
          <ClassPicker classes={classes} current={classroom.id} />
        </span>
        <span className="nb-my-tools">
          <span className="nb-muted nb-small">{t("teacher.lastDays", { n: t.num(overview.days) })}</span>
          {classroom.joinCode && (
            <span className="nb-adult">
              <ClassCode code={classroom.joinCode} />
            </span>
          )}
          <span className="nb-no-print">
            <PresentButton />
          </span>
          <PrintButton
            icon="print"
            label={t(own ? "teacher.printReaders" : "teacher.print")}
            onPrint={() => track("reportPrint")}
          />
        </span>
      </div>
      <StrayReaders key={strays.map((r) => r.id).join()} readers={strays} classes={classes.filter((c) => !c.own)} current={classroom.id} />
      <div data-tour="dash-kpis">
        <Kpis layout="four" look="plain" items={kpi.map((k) => ({ ...k, label: t(k.label) }))} />
      </div>
      <div className="nb-my-cols">
        {/* Every student's marks: not for a child or parent watching a shared screen. */}
        <section className="nb-card nb-adult nb-my-students" data-tour="dash-students" aria-labelledby="nb-my-list">
          <div className="nb-my-bar">
            <h2 className="nb-h2 nb-m0" id="nb-my-list">
              {t("staff.students")} <small className="nb-muted">{t.num(students.length)}</small>
            </h2>
            {students.length > 1 && (
              <div className="nb-my-search nb-no-print">
                <SearchField
                  label={t("teacher.searchStudent")}
                  clearLabel={t("classes.clearSearch")}
                  value={query}
                  onChange={setQuery}
                />
              </div>
            )}
            <AddStudent
              key={classroom.id}
              groupId={classroom.id}
              classes={own ? [] : classes}
              startOpen={students.length === 0}
            />
          </div>
          {shown.length ? (
            <ScrollBox label={t("staff.students")}>
              <table className="nb-table nb-table-stack nb-my-table">
                <thead>
                  <tr>
                    <th scope="col">{t("teacher.colStudent")}</th>
                    <th scope="col">{t("teacher.colReached")}</th>
                    <th scope="col">{t("teacher.colAccuracy")}</th>
                    <th scope="col">{t("teacher.colBank")}</th>
                    <th scope="col">{t("teacher.colLast")}</th>
                    <th scope="col" className="nb-no-print nb-adult">
                      <span className="nb-sr-only">{t("teacher.editOrDelete")}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((st) => (
                    <tr key={st.id}>
                      <th scope="row">
                        <span className="nb-row nb-nowrap nb-center-y">
                          <Avatar profile={{ avatar: st.avatar, colorTokenKey: st.colorTokenKey }} />
                          <Link
                            href={t.href(`/teacher/students/${st.id}?class=${classroom.id}`)}
                            className="nb-link-strong"
                            aria-label={t("report.open", { name: st.name })}
                          >
                            {st.name}
                          </Link>
                        </span>
                      </th>
                      <td data-label={t("teacher.colReached")}>
                        {st.reachedPage ? t("lesson.pageTag", { page: st.reachedPage }) : t("teacher.noReading")}
                      </td>
                      <td data-label={t("teacher.colAccuracy")}>
                        {st.accuracy == null ? (
                          "–"
                        ) : (
                          <span className="nb-row nb-nowrap nb-center-y nb-meter-cell">
                            <Meter
                              value={st.accuracy}
                              palette={barOf(st.accuracy)}
                              label={t("teacher.colAccuracy")}
                            />
                            {t.pct(st.accuracy)}
                          </span>
                        )}
                      </td>
                      <td data-label={t("teacher.colBank")}>
                        <span className={st.bankCount > MANY_WORDS ? "nb-many" : undefined}>{t.num(st.bankCount)}</span>
                      </td>
                      <td data-label={t("teacher.colLast")} className="nb-muted">
                        {st.lastReadAt ? ago(st.lastReadAt) : "–"}
                      </td>
                      <td className="nb-no-print nb-adult nb-delete-cell">
                        <EditStudent student={{ id: st.id, name: st.name }} onDone={() => router.refresh()} />
                        <DeleteStudent student={{ id: st.id, name: st.name }} onDone={() => router.refresh()} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollBox>
          ) : (
            // No student yet: the form above is open, and this says what it is for.
            <p className="nb-note" role={query ? "status" : undefined}>
              {query
                ? t("teacher.noStudentMatch", { query: query.trim() })
                : t(own ? "teacher.firstStudent" : "teacher.noStudents")}
            </p>
          )}
        </section>
        <aside className="nb-my-side">
          <section className="nb-card" data-tour="dash-hardest">
            <h2 className="nb-h2">{t("teacher.hardest")}</h2>
            {hardest.length ? (
              <div className="nb-hard">
                {hardest.map((h) => (
                  <div key={h.itemId} className="nb-spread nb-nowrap nb-center-y">
                    <Pill segments={h.segments} script={h.script} card={h.card} palette="yellow" size={24} />
                    <span className="nb-muted nb-nowrap-text">{t("teacher.nStudents", { n: t.num(h.students) })}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="nb-muted nb-m0">{t("teacher.noHard")}</p>
            )}
          </section>
          {leaders && leaders.length > 0 && (
            // Kept from a shared screen while the class's students are not shown it.
            <div className={leadersShared ? undefined : "nb-adult"}>
              <Leaderboard
                title={t("leaders.title")}
                rows={leaders}
                top={TOP}
                note={
                  <p className="nb-muted nb-small nb-m0 nb-adult nb-no-print">
                    {t(leadersShared ? "leaders.shared" : "leaders.notShared")}
                  </p>
                }
              />
            </div>
          )}
          <Link href={settings} className="nb-btn nb-btn-soft nb-w-auto nb-self-start nb-no-print nb-adult">
            <Icon name="settings" size={22} /> {t(own ? "staff.settings" : "teacher.classSettings")}
          </Link>
          <DashboardTour />
        </aside>
      </div>
    </div>
  );
}
