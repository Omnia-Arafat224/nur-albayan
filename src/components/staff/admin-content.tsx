"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";

import Link from "@/components/app/link";
import { useT } from "@/components/app/app-data";
import { PageHead } from "@/components/book/parts";
import { LinkCard, Panel } from "@/components/book/ui";

import { SettingControl, type SettingView } from "./setting-control";

const PAGES = [
  { path: "/admin/announcement", label: "announce.title" },
  { path: "/admin/texts", label: "staff.texts" },
  { path: "/admin/design", label: "staff.design" },
  { path: "/admin/rewards", label: "staff.rewards" },
];

/** The content pages beside one another (the AdminContent board): each is a page of its own, so these are links. */
export function ContentTabs() {
  const t = useT();
  const path = usePathname();
  return (
    <nav className="nb-tabs" aria-label={t("admin.content")}>
      {PAGES.map((p) => (
        <Link
          key={p.path}
          href={t.href(p.path)}
          className="nb-tr-state"
          aria-current={path.endsWith(p.path) ? "page" : undefined}
        >
          {t(p.label)}
        </Link>
      ))}
    </nav>
  );
}

/** What every visitor sees over the site's pages, with how it looks; a message to teachers alone is another page. */
export function AdminAnnouncement({ setting }: { setting: SettingView | undefined }) {
  const t = useT();
  const [text, setText] = useState(typeof setting?.value === "string" ? setting.value : "");
  return (
    <div className="nb-stack-lg">
      <PageHead bare title={t("admin.content")} intro={t("announce.intro")} />
      <ContentTabs />
      <div className="nb-admin-two">
        <Panel title={t("announce.title")} icon="bulb">
          {setting && <SettingControl setting={setting} endpoint="/api/v1/admin/settings" onTyped={setText} />}
        </Panel>
        <div className="nb-stack nb-admin-side">
          <h2 className="nb-label nb-m0">{t("announce.preview")}</h2>
          {text.trim() ? (
            <div className="nb-announcement nb-announce-look">
              <p className="nb-m0" dir="auto">
                {text}
              </p>
            </div>
          ) : (
            <p className="nb-muted nb-m0">{t("announce.empty")}</p>
          )}
          <LinkCard
            href={t.href("/admin/notices")}
            icon="share"
            title={t("staff.notices")}
            hint={t("admin.noticesHint")}
          />
        </div>
      </div>
    </div>
  );
}
