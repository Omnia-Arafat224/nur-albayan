"use client";

import { useState } from "react";

import { useAgo } from "@/components/app/ago";
import { useApp, useNumbering, useT } from "@/components/app/app-data";
import { SearchField } from "@/components/book/controls";
import { PageHead, Pagination, ScrollBox, usePages } from "@/components/book/parts";
import { Button, Note } from "@/components/book/ui";
import { initialOf } from "@/lib/initial";
import { matchesSearch } from "@/modules/i18n/search";
import type { TeacherFacts } from "@/modules/teachers/shared";

/**
 * Every teacher by name (the AdminTeachers board): what the site counts (classes, students, hours, last day on the
 * site) and what they wrote about their teaching. Most recently active first.
 */
export function AdminTeachers({ teachers }: { teachers: TeacherFacts[] }) {
  const t = useT();
  const { locale } = useApp();
  const nu = useNumbering();
  const { ago } = useAgo();
  const [find, setFind] = useState("");
  const date = new Intl.DateTimeFormat(`${locale.code}-u-nu-${nu}`, { dateStyle: "medium" });
  const hours = (sec: number) => t.num(Math.round((sec / 3600) * 10) / 10);
  const shown = [...teachers]
    .sort((a, b) => (b.lastActive ?? "").localeCompare(a.lastActive ?? ""))
    .filter((f) => matchesSearch(f.name, find.trim()));
  const page = usePages(shown, find.trim());
  const list = (keys: string[], ns: string) => keys.map((k) => t(`${ns}.${k}`)).join(t("a11y.sep"));
  const figures = (f: TeacherFacts) => [
    ["teachers.classes", t.num(f.classes)],
    ["teachers.students", t.num(f.students)],
    ["teachers.hours", hours(f.seconds)],
    ["teachers.hours30", hours(f.seconds30)],
  ];
  const wrote = (f: TeacherFacts) =>
    f.card
      ? [
          ["card.platforms", list(f.card.platforms, "card.platform")],
          ["card.ages", list(f.card.ages, "card.age")],
          ["card.language", f.card.studentsLanguage],
          ["card.contact", f.card.contact],
          ["card.heardFrom", f.card.heardFrom ? t(`card.heard.${f.card.heardFrom}`) : ""],
        ].filter(([, v]) => v)
      : [];
  return (
    <div className="nb-stack-lg">
      <PageHead
        bare
        title={t("teachers.title")}
        intro={t("teachers.intro", { n: t.num(teachers.length) })}
        back={{ href: t.href("/admin/people"), label: t("admin.peopleTitle") }}
      />
      {teachers.length > 3 && (
        <SearchField
          label={t("notices.findTeacher")}
          clearLabel={t("notices.clearFind")}
          value={find}
          onChange={setFind}
        />
      )}
      {shown.length ? (
        <ScrollBox label={t("teachers.title")}>
          <ul className="nb-plain nb-stack nb-teacher-cards">
            {page.rows.map((f) => (
              <li key={f.id} className="nb-card nb-teacher-card">
                <div className="nb-teacher-card-head">
                  <span className="nb-avatar nb-staff-avatar" aria-hidden="true">
                    <span className="nb-avatar-letter">{initialOf(f.name)}</span>
                  </span>
                  <div className="nb-grow">
                    <h2 className="nb-h3 nb-m0">
                      <bdi>{f.name}</bdi>
                    </h2>
                    <p className="nb-muted nb-small nb-m0">
                      {t("teachers.joined")}: {date.format(new Date(f.joinedAt))} · {t("teachers.lastActive")}:{" "}
                      {f.lastActive ? ago(`${f.lastActive}T12:00:00Z`) : t("usage.never")}
                    </p>
                  </div>
                  <Button
                    icon="share"
                    href={`${t.href("/admin/notices")}?to=${f.id}`}
                    aria-label={t("teachers.messageTo", { name: f.name })}
                  >
                    {t("teachers.message")}
                  </Button>
                </div>
                <dl className="nb-facts nb-facts-tiles">
                  {figures(f).map(([k, v]) => (
                    <div key={k}>
                      <dt>{t(k)}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
                {wrote(f).length ? (
                  <dl className="nb-facts nb-facts-line">
                    {wrote(f).map(([k, v]) => (
                      <div key={k}>
                        <dt>{t(k)}</dt>
                        <dd dir="auto">{v}</dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p className="nb-muted nb-m0 nb-facts-line">{t("teachers.noCard")}</p>
                )}
              </li>
            ))}
          </ul>
        </ScrollBox>
      ) : (
        <p className="nb-muted nb-m0">{t(teachers.length ? "admin.noOne" : "teachers.none")}</p>
      )}
      <Pagination {...page.pager} label={t("teachers.title")} />
      <Note>{t("teachers.note")}</Note>
    </div>
  );
}
