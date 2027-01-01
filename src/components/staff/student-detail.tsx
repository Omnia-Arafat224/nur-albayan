"use client";

import { StudentTour } from "@/components/app/tours";
import { track } from "@/components/app/usage";
import Link from "@/components/app/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { studentPoints, useApp, useT } from "@/components/app/app-data";
import { duration } from "@/components/app/effort";
import { Avatar } from "@/components/app/header";
import { Clay } from "@/components/book/clay";
import { Icon } from "@/components/book/icon";
import { Kpis, Meter, PrintButton, ScrollBox, Tag } from "@/components/book/parts";
import { arrowIn, LinkCard } from "@/components/book/ui";
import { Pill, pillVars } from "@/components/book/word";
import type { StudentReport } from "@/modules/classroom/report";
import { ProgressCompare } from "@/components/app/records";
import type { HomeworkRow } from "@/modules/homework/shared";

import { PresentButton } from "@/components/app/present-button";

import { NotesRecord } from "./note-box";
import { DaysChart } from "./days-chart";
import { DeleteStudent } from "./delete-student";
import { EditStudent } from "./edit-student";
import { NewPin } from "./new-pin";
import { HomeworkGroups } from "./teacher-homework";

/** Accuracy at or above this reads as on track (the same display threshold as the overview). */
const ON_TRACK = 0.8;

/** How many words to review the report shows before "show all": the rest would push everything else far down. */
const BANK_SHOWN = 4;

export function StudentDetail({
  report,
  homework,
  differ,
  pinSignIn = true,
}: {
  report: StudentReport;
  homework: HomeworkRow[];
  /** How many settings differ for this student alone. */
  differ: number;
  /** Whether students sign in with a PIN (a class's not while the site's classes are off). */
  pinSignIn?: boolean;
}) {
  const t = useT();
  const { locale, catalog } = useApp();
  const router = useRouter();
  const { student, classroom } = report;
  const base = `/api/v1/classrooms/${classroom.id}/students/${student.id}`;
  const [confirm, setConfirm] = useState<string | null>(null);
  const [allBank, setAllBank] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pinOpen, setPinOpen] = useState(false);
  const [hwSaid, setHwSaid] = useState("");
  const date = new Intl.DateTimeFormat(`${locale.code}-u-nu-${locale.numberingSystem}`, {
    day: "numeric",
    month: "short",
  });
  const fullDate = new Intl.DateTimeFormat(`${locale.code}-u-nu-${locale.numberingSystem}`, { dateStyle: "long" });
  // The same total the learner sees in their header: lessons by the repeat policy, stars, and game points.
  const points = studentPoints(catalog, report.lessons, report.gamePoints);
  const maxStars = Math.max(0, ...(catalog.scoring?.stars ?? []).map((s) => s.stars));

  const act = async (url: string, init: RequestInit) => {
    setBusy(true);
    setError(null);
    const r = await fetch(url, init).catch(() => null);
    setBusy(false);
    setConfirm(null);
    if (!r?.ok) return setError(t("report.failed"));
    router.refresh();
  };
  const post = (url: string, data: unknown) =>
    act(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });

  const back = `${t.href("/teacher")}?class=${classroom.id}`;
  const stars = report.lessons.reduce((n, l) => n + l.stars, 0);
  const pictures = [
    { clay: "letter", pal: "mint", value: t.num(report.effort.words), label: "report.wordsRead" },
    {
      clay: "house",
      pal: "sky",
      value: student.reachedPage ? t.num(student.reachedPage) : "–",
      label: "report.currentPage",
    },
    { clay: "star", pal: "yellow", value: t.num(stars), label: "report.colStars" },
    { clay: "candle", pal: "pink", value: t.num(report.bank.length), label: "report.bank" },
  ] as const;
  const more = [
    {
      icon: "check",
      pal: "mint",
      value: student.accuracy == null ? "–" : t.pct(student.accuracy),
      label: "report.accuracy",
    },
    { icon: "star", pal: "yellow", value: t.num(points), label: "report.points" },
    { icon: "crown", pal: "lavender", value: t.num(report.mastered), label: "report.mastered" },
    { icon: "timer", pal: "peach", value: duration(t, report.effort.seconds), label: "report.readingTime" },
  ];

  return (
    <div className="nb-report nb-stack-lg">
      <p className="nb-print-only nb-muted nb-m0">
        {t("report.printedOn", { name: student.name, class: classroom.name, date: fullDate.format(new Date()) })}
      </p>
      <div className="nb-no-print nb-adult" data-tour="student-settings">
        <LinkCard
          href={`${t.href(`/teacher/students/${student.id}/settings`)}?class=${classroom.id}`}
          icon="settings"
          title={t("studentSettings.titleOf", { name: student.name })}
          hint={differ ? t("studentSettings.differN", { n: t.num(differ) }) : t("studentSettings.linkHint")}
        />
      </div>
      <section className="nb-hero" aria-labelledby="nb-student-name">
        <Link href={back} className="nb-hero-back nb-tr-press nb-no-print" aria-label={t("report.back")}>
          <Icon name="back" size={22} colours={arrowIn("color.action.ink")} />
        </Link>
        <Avatar big profile={{ avatar: student.avatar, colorTokenKey: student.colorTokenKey }} />
        <div className="nb-hero-who">
          <h1 className="nb-h1 nb-m0" id="nb-student-name">
            {student.name}
          </h1>
          <p className="nb-m0">
            <bdi>{classroom.name}</bdi>
            {student.username && (
              <span className="nb-adult">
                {" · "}
                {t("logins.username")}: <span dir="ltr">{student.username}</span>
              </span>
            )}
          </p>
        </div>
        <span className="nb-hero-tools nb-no-print">
          <PrintButton icon="print" label={t("report.print")} onPrint={() => track("reportPrint")} />
          <PresentButton />
          {pinSignIn && (
            <Link
              href={`${t.href("/teacher/login-cards")}?class=${classroom.id}&student=${student.id}`}
              className="nb-btn nb-btn-soft nb-w-auto nb-adult"
            >
              <Icon name="certificate" size={20} /> {t("logins.card")}
            </Link>
          )}
          {student.username && pinSignIn && (
            <button type="button" className="nb-btn nb-btn-soft nb-w-auto nb-adult" onClick={() => setPinOpen(true)}>
              <Icon name="lock" size={20} /> {t("logins.pin")}
            </button>
          )}
          <EditStudent word student={{ id: student.id, name: student.name }} onDone={() => router.refresh()} />
          <DeleteStudent word student={{ id: student.id, name: student.name }} onDone={() => router.push(back)} />
        </span>
      </section>
      <ul className="nb-plain nb-pic-stats">
        {pictures.map((p) => (
          <li key={p.label} style={pillVars(p.pal)}>
            <Clay name={p.clay} width={58} />
            <span>
              <b>{p.value}</b>
              <span>{t(p.label)}</span>
            </span>
          </li>
        ))}
      </ul>
      <Kpis layout="four" look="plain" items={more.map((k) => ({ ...k, label: t(k.label) }))} />
      {error && (
        <p className="nb-error nb-m0" role="alert">
          {error}
        </p>
      )}
      <div className="nb-my-cols">
        <div className="nb-stack-lg">
          <DaysChart days={report.days} />

          <section className="nb-card nb-anim-rise nb-stack-lg" aria-labelledby="nb-hw-of" data-tour="student-homework">
            <div className="nb-stack">
              <h2 className="nb-h2 nb-m0" id="nb-hw-of">
                {t("homework.ofStudent")}
              </h2>
              <p className="nb-muted nb-m0">{t("homework.byName")}</p>
              <p className="nb-muted nb-m0 nb-no-print" role="status">
                {hwSaid}
              </p>
            </div>
            {homework.length === 0 ? (
              <p className="nb-m0">{t("homework.noneFor")}</p>
            ) : (
              <HomeworkGroups rows={homework} student level={3} onSaid={setHwSaid} />
            )}
          </section>
          <section className="nb-card nb-anim-rise nb-overflow-visible nb-adult" data-tour="student-notes">
            <h2 className="nb-h2">{t("notes.record")}</h2>
            <NotesRecord classroomId={classroom.id} studentId={student.id} />
          </section>
        </div>
        <aside className="nb-my-side">
          <section className="nb-card nb-anim-rise" data-tour="student-review">
            <div className="nb-spread">
              <h2 className="nb-h2">{t("report.bank")}</h2>
              <Tag palette={report.bank.length > 8 ? "salmon" : "gray"}>{t.num(report.bank.length)}</Tag>
            </div>
            {report.bank.length ? (
              <>
                <ul className="nb-plain nb-report-bank">
                  {report.bank.map((w, i) => (
                    // The first words on screen, all of them in print and once asked for.
                    <li key={w.itemId} className={!allBank && i >= BANK_SHOWN ? "nb-print-only" : undefined}>
                      <Pill segments={w.segments} script={w.script} card={w.card} palette="pink" size={24} />
                      <span className="nb-muted nb-small">
                        {t("lesson.pageTag", { page: w.bookPage })} · {t("report.missN", { n: w.missCount })}
                      </span>
                      <button
                        type="button"
                        className="nb-btn nb-btn-quiet nb-no-print"
                        disabled={busy}
                        aria-label={t("report.learnedFor", { name: student.name })}
                        onClick={() => post(`${base}/mistakes`, { itemId: w.itemId })}
                      >
                        <Icon name="check" size={20} tone="lime" /> {t("report.learned")}
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="nb-muted nb-small nb-m0 nb-no-print">{t("report.bankHint")}</p>
                {!allBank && report.bank.length > BANK_SHOWN && (
                  <button type="button" className="nb-btn nb-btn-quiet nb-no-print" onClick={() => setAllBank(true)}>
                    {t("report.showAll", { n: t.num(report.bank.length) })}
                  </button>
                )}
                <div className="nb-no-print">
                  {confirm === "bank" ? (
                    <div className="nb-report-confirm">
                      <span className="nb-small">{t("report.confirmAll", { n: report.bank.length })}</span>
                      <span className="nb-row nb-nowrap">
                        <button
                          type="button"
                          className="nb-btn nb-btn-ok nb-w-auto"
                          disabled={busy}
                          onClick={() => post(`${base}/mistakes`, {})}
                        >
                          {t("report.yes")}
                        </button>
                        <button type="button" className="nb-btn nb-btn-quiet" onClick={() => setConfirm(null)}>
                          {t("teacher.cancel")}
                        </button>
                      </span>
                    </div>
                  ) : (
                    <button type="button" className="nb-btn nb-btn-soft" onClick={() => setConfirm("bank")}>
                      {t("report.allLearned")}
                    </button>
                  )}
                </div>
              </>
            ) : (
              <p className="nb-muted nb-m0">{t("report.noBank")}</p>
            )}
          </section>

        </aside>
      </div>
      <section className="nb-card nb-anim-rise">
        <h2 className="nb-h2">{t("report.lessons")}</h2>
        {report.lessons.length ? (
          <ScrollBox label={t("report.lessons")}>
            <table className="nb-table nb-table-wide nb-table-stack">
              <thead>
                <tr>
                  <th>{t("report.colPage")}</th>
                  <th>{t("report.colStars")}</th>
                  <th>{t("report.accuracy")}</th>
                  <th>{t("report.colTimes")}</th>
                  <th>{t("report.colLast")}</th>
                  <th className="nb-no-print">
                    <span className="nb-sr">{t("report.reset")}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {report.lessons.map((l) => (
                  <tr key={l.lessonId}>
                    <td>
                      <span className="nb-report-page">
                        <b>{t("lesson.pageTag", { page: l.bookPage })}</b>
                        {l.title && <span className="nb-muted nb-small">{l.title}</span>}
                      </span>
                    </td>
                    <td data-label={t("report.colStars")}>
                      <span
                        className="nb-row nb-nowrap"
                        role="img"
                        aria-label={`${t.num(l.stars)} / ${t.num(maxStars)}`}
                      >
                        {Array.from({ length: maxStars }, (_, i) => (
                          <Icon key={i} name="star" size={18} tone={i < l.stars ? undefined : "gray"} />
                        ))}
                      </span>
                    </td>
                    <td data-label={t("report.accuracy")}>
                      <span className="nb-row nb-nowrap nb-center-y nb-meter-cell">
                        <Meter
                          value={l.accuracy}
                          palette={l.accuracy >= ON_TRACK ? "lime" : "salmon"}
                          label={t("report.accuracy")}
                        />
                        {t.pct(l.accuracy)}
                      </span>
                    </td>
                    <td data-label={t("report.colTimes")}>{t.num(l.completedCount)}</td>
                    <td data-label={t("report.colLast")}>
                      {l.lastStudiedAt ? date.format(new Date(l.lastStudiedAt)) : "–"}
                    </td>
                    <td className="nb-no-print nb-report-act">
                      {confirm === l.lessonId ? (
                        <span className="nb-report-confirm">
                          <span className="nb-small">
                            {t("report.confirmReset", { page: l.bookPage, name: student.name })}
                          </span>
                          <span className="nb-row nb-nowrap">
                            <button
                              type="button"
                              className="nb-btn nb-btn-again nb-w-auto"
                              disabled={busy}
                              onClick={() => act(`${base}/lessons/${l.lessonId}`, { method: "DELETE" })}
                            >
                              {t("report.yes")}
                            </button>
                            <button type="button" className="nb-btn nb-btn-quiet" onClick={() => setConfirm(null)}>
                              {t("teacher.cancel")}
                            </button>
                          </span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="nb-btn nb-btn-quiet nb-btn-risk"
                          onClick={() => setConfirm(l.lessonId)}
                        >
                          {t("report.reset")}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollBox>
        ) : (
          <p className="nb-muted nb-m0">{t("report.noLessons")}</p>
        )}
      </section>

      <ProgressCompare log={report.log} />
      <StudentTour />
      {pinOpen && <NewPin url={base} onClose={() => setPinOpen(false)} />}
    </div>
  );
}
