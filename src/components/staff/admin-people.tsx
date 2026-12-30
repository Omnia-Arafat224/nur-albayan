"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { useAgo } from "@/components/app/ago";
import { announce } from "@/components/app/announce";
import { useT } from "@/components/app/app-data";
import { SearchField, Seg, Select, Switch } from "@/components/book/controls";
import { Dialog } from "@/components/book/dialog";
import { PageHead, Tag } from "@/components/book/parts";
import { Button, LinkCard } from "@/components/book/ui";
import { initialOf } from "@/lib/initial";
import { matchesSearch } from "@/modules/i18n/search";
import type { People, Person } from "@/modules/people/service";

/** Rows shown at a time; "show more" adds another page. */
const PAGE = 50;
const TONE: Record<string, string> = { teacher: "lime", admin: "lavender", parent: "yellow", student: "sky" };

type Change = { roleKey?: string; status?: "active" | "disabled" };

/** Every account (the AdminPeople board): found by name or role, its role changed after a question, switched off or on. */
export function AdminPeople({ data, me }: { data: People; me: string }) {
  const t = useT();
  const router = useRouter();
  const { ago } = useAgo();
  const [find, setFind] = useState("");
  const [role, setRole] = useState("all");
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
  const shown = data.people.filter((p) => (role === "all" || p.roleKey === role) && matchesSearch(p.name, find.trim()));
  const used = data.roles.filter((r) => data.people.some((p) => p.roleKey === r.key));
  const own = (p: Person, n: number) => (p.roleKey === "teacher" || p.roleKey === "admin" ? t.num(n) : "–");
  return (
    <div className="nb-stack-lg">
      <PageHead
        bare
        title={t("admin.peopleTitle")}
        intro={t("admin.peopleIntro")}
        side={<Tag palette="sky">{t("admin.studentsTotal", { n: t.num(data.studentCount) })}</Tag>}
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
      <div className="nb-admin-find">
        <SearchField
          label={t("admin.find")}
          clearLabel={t("notices.clearFind")}
          value={find}
          onChange={(v) => {
            setFind(v);
            setLimit(PAGE);
          }}
        />
        <Seg
          label={t("admin.role")}
          value={role}
          onChange={(v) => {
            setRole(v);
            setLimit(PAGE);
          }}
          options={[
            { value: "all", label: t("admin.allRoles") },
            ...used.map((r) => ({ value: r.key, label: r.label })),
          ]}
        />
      </div>
      {error && (
        <p className="nb-error nb-m0" role="alert">
          {error}
        </p>
      )}
      {shown.length ? (
        <div className="nb-scroll-x">
          <table className="nb-table nb-table-stack nb-admin-people">
            <thead>
              <tr>
                <th>{t("admin.name")}</th>
                <th>{t("admin.role")}</th>
                <th>{t("teachers.classes")}</th>
                <th>{t("teachers.students")}</th>
                <th>{t("teachers.lastActive")}</th>
                <th>{t("admin.changeRole")}</th>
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
                      <bdi>{p.name}</bdi>
                    </span>
                  </th>
                  <td data-label={t("admin.role")}>
                    <Tag palette={TONE[p.roleKey] ?? "gray"}>{label(p.roleKey)}</Tag>
                  </td>
                  <td data-label={t("teachers.classes")}>{own(p, p.classrooms)}</td>
                  <td data-label={t("teachers.students")}>{own(p, p.students)}</td>
                  <td data-label={t("teachers.lastActive")}>{p.lastActive ? ago(`${p.lastActive}T12:00:00Z`) : "–"}</td>
                  <td data-label={t("admin.changeRole")} className="nb-admin-people-do">
                    {p.id === me ? (
                      <span className="nb-muted">{t("admin.you")}</span>
                    ) : (
                      <span className="nb-admin-people-tools">
                        <Select
                          label={t("admin.roleOf", { name: p.name })}
                          value={p.roleKey}
                          options={data.roles.map((r) => ({ value: r.key, label: r.label }))}
                          onChange={(roleKey) => roleKey !== p.roleKey && setAsking({ person: p, roleKey })}
                        />
                        <Switch
                          label={t("admin.active")}
                          checked={p.status === "active"}
                          onChange={(on) => void change(p.id, { status: on ? "active" : "disabled" })}
                        />
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="nb-muted nb-m0">{t("admin.noOne")}</p>
      )}
      {shown.length > limit && (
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
