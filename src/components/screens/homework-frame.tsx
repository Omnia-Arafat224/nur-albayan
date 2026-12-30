"use client";

import Link from "@/components/app/link";
import { useApp, useNumbering, useT } from "@/components/app/app-data";
import { VisitHead } from "@/components/app/visit-head";
import { Clay } from "@/components/book/clay";

import type { HomeworkOf } from "./homework-context";

/** A homework's last day in the reader's words: the weekday when it is within a week, else the day and the month. */
export function useDueDay() {
  const { locale } = useApp();
  const nu = useNumbering();
  return (day: string) => {
    const at = new Date(`${day}T12:00:00`);
    const near = Math.abs(at.getTime() - Date.now()) < 6 * 86_400_000;
    return new Intl.DateTimeFormat(
      `${locale.code}-u-nu-${nu}`,
      near ? { weekday: "long" } : { day: "numeric", month: "long" },
    ).format(at);
  };
}

/** A homework opened from its link: the light header, who set it, and the page itself. */
export function HomeworkFrame({ homework, children }: { homework: HomeworkOf; children: React.ReactNode }) {
  const t = useT();
  return (
    <>
      <VisitHead home="/cards" path={`/hw/${homework.token}`}>
        {homework.teacher && <span className="nb-hw-from">{t("homework.from", { name: homework.teacher })}</span>}
      </VisitHead>
      {children}
    </>
  );
}

/** The top of a homework: the last day, the page and its title, whose it is, what to do; `children`: its button. */
export function HomeworkHero({
  homework,
  page,
  title,
  text,
  children,
}: {
  homework: HomeworkOf;
  page: number;
  title: string;
  text: string;
  children?: React.ReactNode;
}) {
  const t = useT();
  const day = useDueDay();
  return (
    <section className="nb-hero nb-hw-hero" aria-label={t("homework.for", { name: homework.student })}>
      <Clay name="letter" width={76} />
      <div className="nb-hero-who">
        {homework.dueOn && (
          <span className="nb-hero-go-tag" suppressHydrationWarning>
            {t("homework.dueBy", { date: day(homework.dueOn) })}
          </span>
        )}
        <p className="nb-hw-hero-title">
          {t("cards.pageName", { page: t.num(page) })} ·{" "}
          <span lang="ar" className="nb-book-text">
            {title}
          </span>
        </p>
        <p className="nb-m0">
          <b>{t("homework.for", { name: homework.student })}</b> · {text}
        </p>
      </div>
      {children}
    </section>
  );
}

/** Said once a homework is handed in, with the way back to the cards. */
export function HomeworkArrived({ title, text }: { title: string; text?: string | null }) {
  const t = useT();
  return (
    <div className="nb-hw-arrived" role="status">
      <Clay name="giraffe" width={96} />
      <span>
        <b>{title}</b>
        {text && <span className="nb-hw-note">{text}</span>}
      </span>
      <Link href={t.href("/cards")} className="nb-btn nb-btn-primary">
        {t("homework.toCards")}
      </Link>
    </div>
  );
}
