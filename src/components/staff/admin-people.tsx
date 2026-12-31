"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { useAgo } from "@/components/app/ago";
import { announce } from "@/components/app/announce";
import { useApp, useNumbering, useT } from "@/components/app/app-data";
import { Dropdown, SearchField, Seg, Select } from "@/components/book/controls";
import { Dialog } from "@/components/book/dialog";
import { PageHead, ScrollBox, Tag } from "@/components/book/parts";
import { Button, LinkCard } from "@/components/book/ui";
import { AdminStudents } from "@/components/staff/admin-students";
import { initialOf } from "@/lib/initial";
import { matchesSearch } from "@/modules/i18n/search";
import { ACTIVE_DAYS, GROUPS, type Group, inGroup, JOINED_DAYS, type Order, ORDERS, ordered } from "@/modules/people/order";
import type { Learner, People, Person } from "@/modules/people/service";

/** Rows shown at a time; "show more" adds another page. */
const PAGE = 50;
const TONE: Record<string, string> = { teacher: "lime", admin: "lavender", parent: "yellow", student: "sky" };

type Change = { roleKey?: string; status?: "active" | "disabled" };

/** Every account (the AdminPeople board): how many, in a chosen order, found by name, role or group, its role changed after a question, switched off or on. */
export function AdminPeople({ data, me }: { data: People; me: string }) {
  const t = useT();
  const router = useRouter();
  const { ago } = useAgo();
  const { locale } = useApp();
  const date = new Intl.DateTimeFormat(`${locale.code}-u-nu-${useNumbering()}`, { dateStyle: "medium" });
  const [now] = useState(() => Date.now());
  const [find, setFind] = useState("");
  const [role, setRole] = useState("all");
  const [group, setGroup] = useState<Group>("all");
  /** On the Students tab: whose classes to show ("all", "none" for students in no class, or a teacher's id). */
  const [teacher, setTeacher] = useState("all");
  const [order, setOrder] = useState<Order>("newest");
  const [limit, setLimit] = useState(PAGE);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState<{ person: Person; roleKey: string } | null>(null);
  const label = (key: string) => data.roles.find((r) => r.key === key)?.label ?? key;
  const change = async (id: string, patch: Change) => {
    setError(null);
    const r = await fetch(`/api/v1/admin/people/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(patch),
    }).catch(() => null);
    if (r?.ok) announce(t("texts.saved"));
    else
      setError(
        t("admin.saveFailed", { error: ((await r?.json().catch(() => ({}))) as { title?: string })?.title ?? "" }),
      );
    router.refresh();
  };
  const shown = ordered(
    data.people.filter(
      (p) => (role === "all" || p.roleKey === role) && inGroup(p, group, now) && matchesSearch(p.name, find.trim()),
    ),
    order,
  );
  const learnerOrder: Record<Order, (a: Learner, b: Learner) => number> = {
    newest: (a, b) => b.joinedAt.localeCompare(a.joinedAt),
    oldest: (a, b) => a.joinedAt.localeCompare(b.joinedAt),
    name: () => 0,
    active: (a, b) => (b.lastActive ?? "").localeCompare(a.lastActive ?? ""),
    students: () => 0,
  };
  const learners = data.learners
    .filter(
      (l) =>
        matchesSearch(l.name, find.trim()) &&
        (teacher === "all" ||
          (teacher === "none" ? !l.classes.length : l.classes.some((c) => c.teacherId === teacher))),
    )
    .sort(learnerOrder[order]);
  const teachersWithClasses = data.people.filter((p) => data.learners.some((l) => l.classes.some((c) => c.teacherId === p.id)));
  const onStudents = role === "students";
  const count = (key: string) => t.num(data.people.filter((p) => p.roleKey === key).length);
  const used = data.roles.filter((r) => data.people.some((p) => p.roleKey === r.key));
  return (
    <div className="nb-stack-lg">
      <PageHead
        bare
        title={t("admin.peopleTitle")}
        intro={t("admin.peopleIntro")}
        side={
          <span className="nb-row">
            <Tag palette="lavender">{t("admin.accountsTotal", { n: t.num(data.people.length) })}</Tag>
            <Tag palette="sky">{t("admin.studentsTotal", { n: t.num(data.studentCount) })}</Tag>
          </span>
        }
      />
      <div className="nb-admin-links">
        <LinkCard
          href={t.href("/admin/teachers")}
          icon="crown"
          title={t("staff.teachers")}
          hint={t("admin.teachersHint")}
        />
        <LinkCard
          href={t.href("/admin/notices")}
          icon="share"
          title={t("staff.notices")}
          hint={t("admin.noticesHint")}
          tint="color.pill.yellow.fill"
        />
      </div>
      <div className="nb-people-bar">
          <SearchField
            label={t("admin.find")}
            clearLabel={t("notices.clearFind")}
            value={find}
            onChange={(v) => {
              setFind(v);
              setLimit(PAGE);
            }}
          />
          <Select
            label={t("admin.order")}
            value={order}
            onChange={setOrder}
            options={ORDERS.map((o) => ({ value: o, label: t(`admin.order.${o}`) }))}
          />
          {onStudents ? (
            <Select
              label={t("admin.studentTeacher")}
              value={teacher}
              onChange={(v) => {
                setTeacher(v);
                setLimit(PAGE);
              }}
              options={[
                { value: "all", label: t("admin.allTeachers") },
                ...teachersWithClasses.map((p) => ({ value: p.id, label: p.name })),
                { value: "none", label: t("admin.noClass") },
              ]}
            />
          ) : (
            <Select
              label={t("admin.group")}
              value={group}
              onChange={(v) => {
                setGroup(v);
                setLimit(PAGE);
              }}
              options={GROUPS.map((g) => ({
                value: g,
                label: t(`admin.group.${g}`, { days: t.num(g === "joined" ? JOINED_DAYS : ACTIVE_DAYS) }),
              }))}
            />
          )}
      </div>
      <div className="nb-people-tabs">
          <Seg
            label={t("admin.role")}
            value={role}
            onChange={(v) => {
              setRole(v);
              setLimit(PAGE);
            }}
            options={[
              { value: "all", label: t("admin.allRoles") },
              ...used.map((r) => ({ value: r.key, label: t("admin.roleCount", { role: r.label, n: count(r.key) }) })),
              { value: "students", label: t("admin.roleCount", { role: t("admin.studentsTab"), n: t.num(data.learners.length) }) },
            ]}
          />
          <p className="nb-muted nb-m0" role="status">
            {onStudents
              ? t("admin.shown", { n: t.num(learners.length), total: t.num(data.learners.length) })
              : t("admin.shown", { n: t.num(shown.length), total: t.num(data.people.length) })}
          </p>
      </div>
      {error && (
        <p className="nb-error nb-m0" role="alert">
          {error}
        </p>
      )}
      {onStudents ? (
        <AdminStudents
          key={`${teacher} ${order}`}
          learners={learners}
          people={data.people}
          limit={limit}
          more={() => setLimit(limit + PAGE)}
          date={date}
        />
      ) : shown.length ? (
        <ScrollBox key={`${role} ${group} ${order}`} label={t("admin.peopleTitle")}>
          <table className="nb-table nb-table-stack nb-admin-people">
            <thead>
              <tr>
                <th>{t("admin.name")}</th>
                <th>{t("admin.role")}</th>
                <th>
                  {t("teachers.classes")} · {t("teachers.students")}
                </th>
                <th>{t("teachers.lastActive")}</th>
                <th>
                  <span className="nb-sr-only">{t("admin.account")}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.slice(0, limit).map((p) => (
                <tr key={p.id} data-off={p.status === "active" ? undefined : ""}>
                  <th scope="row">
                    <span className="nb-row nb-center-y nb-nowrap">
                      <span className="nb-avatar nb-staff-avatar" aria-hidden="true">
                        <span className="nb-avatar-letter">{initialOf(p.name)}</span>
                      </span>
                      <span className="nb-admin-person">
                        <bdi>{p.name}</bdi>
                        <small className="nb-muted">{t("admin.joinedOn", { date: date.format(new Date(p.joinedAt)) })}</small>
                      </span>
                    </span>
                  </th>
                  <td data-label={t("admin.role")}>
                    <span className="nb-row nb-center-y nb-nowrap">
                      <Tag palette={TONE[p.roleKey] ?? "gray"}>{label(p.roleKey)}</Tag>
                      {p.status !== "active" && <Tag palette="gray">{t("admin.closed")}</Tag>}
                    </span>
                  </td>
                  <td data-label={`${t("teachers.classes")} · ${t("teachers.students")}`}>
                    {p.roleKey === "teacher" || p.roleKey === "admin" ? `${t.num(p.classrooms)} · ${t.num(p.students)}` : "–"}
                  </td>
                  <td data-label={t("teachers.lastActive")}>{p.lastActive ? ago(`${p.lastActive}T12:00:00Z`) : "–"}</td>
                  <td className="nb-admin-people-do">
                    {p.id === me ? (
                      <span className="nb-muted">{t("admin.you")}</span>
                    ) : (
                      <Dropdown
                        className="nb-more"
                        compact
                        label={t("admin.actionsFor", { name: p.name })}
                        title={t("admin.actionsFor", { name: p.name })}
                        trigger={
                          <span className="nb-more-dots" aria-hidden="true">
                            <i />
                            <i />
                            <i />
                          </span>
                        }
                        groups={[
                          {
                            title: t("admin.changeRole"),
                            items: data.roles.map((r) => ({
                              key: r.key,
                              label: r.label,
                              current: r.key === p.roleKey,
                              onSelect: () => r.key !== p.roleKey && setAsking({ person: p, roleKey: r.key }),
                            })),
                          },
                          {
                            title: t("admin.account"),
                            items: [
                              {
                                key: "status",
                                label: t(p.status === "active" ? "admin.closeAccount" : "admin.openAccount"),
                                onSelect: () =>
                                  void change(p.id, { status: p.status === "active" ? "disabled" : "active" }),
                              },
                            ],
                          },
                        ]}
                      />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollBox>
      ) : (
        <p className="nb-muted nb-m0">{t("admin.noOne")}</p>
      )}
      {!onStudents && shown.length > limit && (
        <Button className="nb-w-auto nb-self-center" onClick={() => setLimit(limit + PAGE)}>
          {t("texts.more", { n: t.num(shown.length - limit) })}
        </Button>
      )}
      {asking && (
        <Dialog
          title={t("admin.roleAsk")}
          icon="profile"
          onClose={() => setAsking(null)}
          actions={
            <>
              <Button
                kind="primary"
                onClick={() => {
                  setAsking(null);
                  void change(asking.person.id, { roleKey: asking.roleKey });
                }}
              >
                {t("admin.roleYes")}
              </Button>
              <Button onClick={() => setAsking(null)}>{t("teacher.cancel")}</Button>
            </>
          }
        >
          <p className="nb-m0">
            {t("admin.roleText", {
              name: asking.person.name,
              from: label(asking.person.roleKey),
              to: label(asking.roleKey),
            })}
          </p>
        </Dialog>
      )}
    </div>
  );
}
