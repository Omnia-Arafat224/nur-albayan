"use client";

import Link from "@/components/app/link";
import { useApp, useT } from "@/components/app/app-data";
import { Icon } from "@/components/book/icon";
import { Kpis, PageHead, Tag } from "@/components/book/parts";
import { Button, LinkCard, Panel } from "@/components/book/ui";
import type { PlatformOverview } from "@/modules/admin/service";
import type { IssueRow } from "@/modules/issues/service";

import { DaysPicker } from "./days-picker";

/** Where the rest of the admin's pages are, one press away (the Admin board's shortcuts). */
const SHORTCUTS = [
  { path: "/admin/notices", label: "admin.newNotice", icon: "share" },
  { path: "/admin/texts", label: "staff.texts", icon: "text" },
  { path: "/admin/design", label: "staff.design", icon: "star" },
  { path: "/admin/rewards", label: "staff.rewards", icon: "trophy" },
  { path: "/admin/teachers", label: "staff.teachers", icon: "crown" },
  { path: "/admin/usage", label: "staff.usage", icon: "tools" },
  { path: "/admin/settings", label: "staff.platformSettings", icon: "settings" },
];

/** The admin's first screen: who uses the platform and what they read, the reports that wait, and the other pages. */
export function AdminOverview({
  data,
  ranges,
  issues,
}: {
  data: PlatformOverview;
  ranges: number[];
  issues: IssueRow[];
}) {
  const t = useT();
  const { locale } = useApp();
  const change = data.activeLearners - data.activeBefore;
  const people = [
    {
      icon: "candle",
      pal: "salmon",
      value: t.num(data.activeLearners),
      label: t("adminHome.active"),
      sub: change ? t(change > 0 ? "adminHome.more" : "adminHome.fewer", { n: Math.abs(change) }) : t("adminHome.same"),
    },
    { icon: "crown", pal: "lavender", value: t.num(data.teachers), label: t("adminHome.teachers") },
    {
      icon: "profile",
      pal: "sky",
      value: t.num(data.learners),
      label: t("adminHome.learners"),
      sub: `${t("adminHome.withAccount")}: ${t.num(data.withAccount)}`,
    },
    { icon: "grid-3", pal: "peach", value: t.num(data.classrooms), label: t("adminHome.classes") },
  ];
  const reading = [
    { icon: "book", pal: "sky", value: t.num(data.sessions), label: t("adminHome.sessions") },
    { icon: "cards", pal: "yellow", value: t.num(data.reads), label: t("adminHome.reads") },
    {
      icon: "check",
      pal: "lime",
      value: data.accuracy == null ? "–" : t.pct(data.accuracy),
      label: t("adminHome.accuracy"),
    },
    { icon: "trophy", pal: "pink", value: t.num(data.badgesEarned), label: t("adminHome.badges") },
  ];
  const date = new Intl.DateTimeFormat(locale.code, { dateStyle: "medium" });
  return (
    <div className="nb-stack-lg">
      <PageHead
        bare
        title={t("staff.overview")}
        intro={t("adminHome.people")}
        side={<DaysPicker label={t("adminHome.range")} days={data.days} options={ranges} />}
      />
      <Kpis layout="four" look="card" items={people} />
      <Kpis layout="four" items={reading} />
      <div className="nb-admin-two">
        <div className="nb-stack-lg">
          <Panel
            title={t("adminHome.issues")}
            icon="flag"
            headId="nb-admin-issues"
            side={issues.length > 0 && <Tag palette="pink">{t.num(issues.length)}</Tag>}
          >
            {issues.length ? (
              <ul className="nb-plain nb-stack nb-admin-lines">
                {issues.slice(0, 4).map((r) => (
                  <li key={r.id}>
                    <Link href={`${t.href("/admin/issues")}?report=${r.id}`} className="nb-admin-line nb-tr-press">
                      <Tag palette="salmon">{t(`report.kind.${r.kind}`)}</Tag>
                      <span className="nb-admin-line-text">
                        <bdi>{r.description || t("issues.noDesc")}</bdi>
                      </span>
                      <time className="nb-muted nb-small" dateTime={r.createdAt}>
                        {date.format(new Date(r.createdAt))}
                      </time>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="nb-muted nb-m0">{t("adminHome.noIssues")}</p>
            )}
            <Button href={t.href("/admin/issues")} icon="forward" className="nb-self-start">
              {t("adminHome.allIssues")}
            </Button>
          </Panel>
          <Panel title={t("export.title")} intro={t("export.text")} icon="box" headId="nb-admin-export">
            <a href="/api/v1/admin/export" className="nb-btn nb-btn-soft nb-self-start" download>
              <Icon name="box" size={22} tone="sky" /> {t("export.download")}
            </a>
          </Panel>
        </div>
        <Panel title={t("adminHome.shortcuts")} icon="tiles" headId="nb-admin-short" className="nb-admin-short">
          {SHORTCUTS.map((x) => (
            <LinkCard key={x.path} href={t.href(x.path)} icon={x.icon} title={t(x.label)} />
          ))}
        </Panel>
      </div>
    </div>
  );
}
