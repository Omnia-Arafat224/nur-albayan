"use client";

import { useState } from "react";

import { useApp, useNumbering, useT } from "@/components/app/app-data";
import { Seg } from "@/components/book/controls";
import { PageHead, ScrollBox, Tag } from "@/components/book/parts";
import { Note } from "@/components/book/ui";
import type { UsageSummary } from "@/modules/teachers/service";
import { MIN_GROUP } from "@/modules/usage/tools";

import { DaysPicker } from "./days-picker";
import { useToolLabel } from "./tool-label";

type Show = "all" | "rare";

/**
 * How much each tool of the site was used in the period, least used first, so the admin can see what could go.
 * Teachers are counted as a group: under MIN_GROUP of them, the page says "fewer than" rather than the number.
 */
export function AdminUsage({ data, ranges }: { data: UsageSummary; ranges: number[] }) {
  const t = useT();
  const { locale } = useApp();
  const nu = useNumbering();
  const label = useToolLabel();
  const [show, setShow] = useState<Show>("all");
  const date = new Intl.DateTimeFormat(`${locale.code}-u-nu-${nu}`, { dateStyle: "medium" });
  const rows = data.tools.filter((r) => show === "all" || r.rare);
  const most = Math.max(1, ...data.tools.map((r) => r.learnerUses));
  const rare = data.tools.filter((r) => r.rare).length;
  return (
    <div className="nb-stack-lg">
      <PageHead
        bare
        title={t("usage.title")}
        intro={t("usage.intro", { n: t.num(data.days) })}
        back={{ href: t.href("/admin/overview"), label: t("staff.overview") }}
      />
      <div className="nb-admin-find">
        <DaysPicker label={t("adminHome.range")} days={data.days} options={ranges} />
        <Tag palette="lime">{t("usage.activeTeachers", { n: t.num(data.activeTeachers) })}</Tag>
        <Seg
          label={t("usage.show")}
          value={show}
          onChange={setShow}
          options={[
            { value: "all", label: t("usage.showAll", { n: t.num(data.tools.length) }) },
            { value: "rare", label: t("usage.showRare", { n: t.num(rare) }) },
          ]}
        />
      </div>
      <section className="nb-card nb-anim-rise">
        <ScrollBox label={t("usage.title")}>
          <table className="nb-table nb-table-wide nb-table-stack">
            <thead>
              <tr>
                <th>{t("usage.colTool")}</th>
                <th>{t("usage.colTeachers")}</th>
                <th>{t("usage.colTeacherUses")}</th>
                <th>{t("usage.colLearnerUses")}</th>
                <th>{t("usage.colLast")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.tool} data-rare={r.rare ? "" : undefined}>
                  <td>
                    <span className="nb-row nb-center-y">
                      {label(r.tool)}
                      {r.rare && <Tag palette="pink">{t("usage.rare")}</Tag>}
                    </span>
                  </td>
                  <td data-label={t("usage.colTeachers")}>
                    {r.teachers == null ? t("usage.fewer", { n: t.num(MIN_GROUP) }) : t.num(r.teachers)}
                  </td>
                  <td data-label={t("usage.colTeacherUses")}>{t.num(r.teacherUses)}</td>
                  <td data-label={t("usage.colLearnerUses")}>
                    <span className="nb-use">
                      <i
                        aria-hidden="true"
                        hidden={!r.learnerUses}
                        style={{ inlineSize: `${Math.round((r.learnerUses / most) * 64)}px` }}
                      />
                      {t.num(r.learnerUses)}
                    </span>
                  </td>
                  <td data-label={t("usage.colLast")}>
                    {r.lastUsed ? date.format(new Date(`${r.lastUsed}T12:00:00Z`)) : t("usage.never")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollBox>
      </section>
      <Note>{t("usage.note", { n: t.num(MIN_GROUP) })}</Note>
    </div>
  );
}
