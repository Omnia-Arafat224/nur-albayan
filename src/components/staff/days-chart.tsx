"use client";

import { useSyncExternalStore } from "react";

import { useApp, useNumbering, useT } from "@/components/app/app-data";
import type { StudentReport } from "@/modules/classroom/report";
import { localDay } from "@/modules/homework/shared";

const noop = () => () => {};
const DAYS = 14;

/**
 * The last two weeks of reading as bars, a day each: read right below, hard words on top. The bars are for the eye;
 * the same days are a list for a screen reader and on paper.
 */
export function DaysChart({ days }: { days: StudentReport["days"] }) {
  const t = useT();
  const { locale } = useApp();
  const nu = useNumbering();
  // The two weeks end on the teacher's own day, known only in the browser.
  const today = useSyncExternalStore(noop, localDay, () => null);
  const date = new Intl.DateTimeFormat(`${locale.code}-u-nu-${nu}`, { day: "numeric", month: "short" });
  const name = (day: string) => date.format(new Date(`${day}T12:00:00`));
  const last = today ? new Date(`${today}T12:00:00`) : null;
  const slots = last
    ? Array.from({ length: DAYS }, (_, i) => {
        const at = new Date(last);
        at.setDate(at.getDate() - (DAYS - 1 - i));
        const day = localDay(at);
        return { day, row: days.find((d) => d.day === day) };
      })
    : [];
  const most = Math.max(1, ...days.map((d) => d.reads));
  const line = (d: StudentReport["days"][number]) =>
    t("report.dayLine", { reads: d.reads, pct: t.pct(d.reads ? d.correct / d.reads : 0) }) +
    (d.byTeacher > 0 ? ` · ${t("report.byTeacher", { n: d.byTeacher })}` : "");
  return (
    <section className="nb-card nb-stack" aria-labelledby="nb-days">
      <div className="nb-spread nb-center-y">
        <h2 className="nb-h2 nb-m0" id="nb-days">
          {t("report.days", { n: DAYS })}
        </h2>
        <span className="nb-days-key" aria-hidden="true">
          <span>{t("report.readRight")}</span>
          <span>{t("report.readHard")}</span>
        </span>
      </div>
      {days.length ? (
        <>
          <div className="nb-days nb-no-print" aria-hidden="true">
            {slots.map(({ day, row }) => (
              <span key={day} title={row ? `${name(day)}: ${line(row)}` : name(day)}>
                {row && row.reads > row.correct && (
                  <i className="hard" style={{ blockSize: `${((row.reads - row.correct) / most) * 100}%` }} />
                )}
                {row && row.correct > 0 && <i style={{ blockSize: `${(row.correct / most) * 100}%` }} />}
              </span>
            ))}
          </div>
          <p className="nb-days-ends nb-no-print" aria-hidden="true">
            <span>{t("report.twoWeeksAgo")}</span>
            <span>{t("alerts.today")}</span>
          </p>
          <ul className="nb-plain nb-report-days nb-days-list">
            {days.map((d) => (
              <li key={d.day}>
                <b>{name(d.day)}</b>
                <span className="nb-muted nb-small">{line(d)}</span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="nb-muted nb-m0">{t("report.noDays", { n: DAYS })}</p>
      )}
    </section>
  );
}
