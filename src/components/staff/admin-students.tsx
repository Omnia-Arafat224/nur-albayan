"use client";

import { useAgo } from "@/components/app/ago";
import { useApp, useT } from "@/components/app/app-data";
import { ScrollBox } from "@/components/book/parts";
import { Button } from "@/components/book/ui";
import { initialOf } from "@/lib/initial";
import type { Learner, Person } from "@/modules/people/service";

/**
 * The Students tab of the admin's people page: every student, the classes they are in and whose classes those are,
 * or the account whose device keeps them, with the last day they read. Students have no role to change here.
 */
export function AdminStudents({
  learners,
  people,
  limit,
  more,
  date,
}: {
  learners: Learner[];
  people: Person[];
  limit: number;
  more: () => void;
  date: Intl.DateTimeFormat;
}) {
  const t = useT();
  const { ago } = useAgo();
  const list = new Intl.ListFormat(useApp().locale.code, { type: "unit" });
  const nameOf = (id: string) => people.find((p) => p.id === id)?.name ?? "–";
  if (!learners.length) return <p className="nb-muted nb-m0">{t("admin.noOne")}</p>;
  return (
    <>
      <ScrollBox label={t("admin.studentsTab")}>
        <table className="nb-table nb-table-stack nb-admin-people nb-admin-students">
          <thead>
            <tr>
              <th>{t("admin.name")}</th>
              <th>{t("admin.studentClass")}</th>
              <th>{t("admin.studentTeacher")}</th>
              <th>{t("teachers.lastActive")}</th>
            </tr>
          </thead>
          <tbody>
            {learners.slice(0, limit).map((l) => {
              const teachers = [...new Set(l.classes.map((c) => c.teacherId))];
              return (
                <tr key={l.id}>
                  <th scope="row">
                    <span className="nb-row nb-center-y nb-nowrap">
                      <span className="nb-avatar nb-staff-avatar" aria-hidden="true">
                        <span className="nb-avatar-letter">{initialOf(l.name)}</span>
                      </span>
                      <span className="nb-admin-person">
                        <bdi>{l.name}</bdi>
                        <small className="nb-muted">
                          {t("admin.joinedOn", { date: date.format(new Date(l.joinedAt)) })}
                        </small>
                      </span>
                    </span>
                  </th>
                  <td data-label={t("admin.studentClass")}>
                    {l.classes.length ? (
                      <bdi>{list.format(l.classes.map((c) => c.name))}</bdi>
                    ) : (
                      <span className="nb-muted">{t("admin.noClass")}</span>
                    )}
                  </td>
                  <td data-label={t("admin.studentTeacher")}>
                    {teachers.length ? (
                      <bdi>{list.format(teachers.map(nameOf))}</bdi>
                    ) : l.keptBy ? (
                      <span>
                        <span className="nb-muted">{t("admin.keptOn")}</span> <bdi>{nameOf(l.keptBy)}</bdi>
                      </span>
                    ) : (
                      "–"
                    )}
                  </td>
                  <td data-label={t("teachers.lastActive")}>
                    {l.lastActive ? ago(`${l.lastActive}T12:00:00Z`) : "–"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </ScrollBox>
      {learners.length > limit && (
        <Button className="nb-w-auto nb-self-center" onClick={more}>
          {t("texts.more", { n: t.num(learners.length - limit) })}
        </Button>
      )}
    </>
  );
}
