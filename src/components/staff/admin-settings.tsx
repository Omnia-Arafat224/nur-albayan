"use client";

import { PageHead } from "@/components/book/parts";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useT } from "@/components/app/app-data";
import Link from "@/components/app/link";
import { Tabs } from "@/components/book/controls";
import { Icon, ON_ACTION_LINE } from "@/components/book/icon";
import type { AdminGame } from "@/modules/games/admin";
import { PREVIEW_PARAM, SEASONS } from "@/modules/season";
import { SITE_CLASSES_KEY } from "@/modules/settings/shared";
import { TIMER_PRESETS } from "@/modules/teach/timer";
import { TEACH_HIDDEN } from "@/modules/teach/tools";

import { ADMIN_TABS, type AdminTab as Tab, adminTabOf as tabOf } from "./settings-tabs";
import { byGroup, GameSwitches, GROUP_ICON, SettingControl, type SettingView } from "./setting-control";
import { SettingFold } from "./setting-fold";

const TAB_ICON: Record<Tab, string> = {
  site: "bell",
  lesson: "book",
  games: "cards",
  points: "trophy",
  tools: "pen",
  issues: "flag",
};

/**
 * The platform's defaults in short tabs (the AdminSettings board), one card per group in GROUP_ORDER, one open at a time. The site's games sit in the games card with the
 * game break, so everything about games is in one place.
 */
export function AdminSettings({
  tab: first,
  settings,
  games,
}: {
  tab: Tab;
  settings: SettingView[];
  games: AdminGame[];
}) {
  const t = useT();
  const router = useRouter();
  const [on, setOn] = useState(() => Object.fromEntries(games.map((g) => [g.key, g.enabled])));
  const saveGame = async (key: string, enabled: boolean) => {
    const r = await fetch("/api/v1/admin/games", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ key, enabled }),
    }).catch(() => null);
    if (r?.ok) setOn((o) => ({ ...o, [key]: enabled }));
    return Boolean(r?.ok);
  };
  // JSON settings have a control only where one is drawn for them (the hidden tools, the timer's times).
  const shown = settings.filter((s) => s.type !== "json" || s.key === TEACH_HIDDEN || s.key === TIMER_PRESETS);
  const [tab, setTab] = useState<Tab>(first);
  const pick = (next: Tab) => {
    setTab(next);
    // The tab goes in the link without asking the server again: everything is already here.
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    window.history.replaceState(null, "", url);
  };
  const groups = byGroup(shown).filter(({ group }) => tabOf(group) === tab);
  if (tab === "games" && !groups.some((g) => g.group === "games")) groups.push({ group: "games", items: [] });
  return (
    <div className="nb-stack-lg">
      <PageHead bare title={t("admin.settingsTitle")} intro={t("admin.settingsIntro")} />
      <Tabs
        label={t("admin.settingsTitle")}
        tabs={[...ADMIN_TABS]}
        value={tab}
        onChange={pick}
        name={(v) => (
          <>
            <Icon
              name={TAB_ICON[v]}
              size={22}
              tone={v === tab ? undefined : "gray"}
              colours={v === tab ? ON_ACTION_LINE : undefined}
            />
            {t(`admin.tab.${v}`)}
          </>
        )}
      />
      <div className="nb-stack-lg" role="tabpanel" id="nb-settings-panel" aria-labelledby={`nb-tab-${tab}`}>
        {groups.map(({ group, items }, i) => (
          <SettingFold
            key={group}
            one="nb-admin-set"
            open={i === 0}
            icon={GROUP_ICON[group] ?? TAB_ICON[tab]}
            title={t(`setting.group.${group}`)}
          >
            {group === "season" && (
              <>
                <p className="nb-muted nb-m0">{t("admin.seasonIntro")}</p>
                {/* In a tab of its own: the season is marked as a page loads, and stays until that tab is closed. */}
                <div className="nb-row nb-row-btns">
                  {SEASONS.map((s) => (
                    <Link
                      key={s}
                      href={`${t.href("/cards")}?${PREVIEW_PARAM}=${s}`}
                      target="_blank"
                      className="nb-btn nb-btn-soft nb-w-auto"
                    >
                      {t(`admin.seasonPreview.${s}`)}
                    </Link>
                  ))}
                </div>
              </>
            )}
            {items.map((s) => (
              <SettingControl
                key={s.key}
                setting={s}
                endpoint="/api/v1/admin/settings"
                // The classes switch shows or hides the settings that belong to classes.
                onSaved={s.key === SITE_CLASSES_KEY ? () => router.refresh() : undefined}
              />
            ))}
            {group === "games" && (
              <GameSwitches
                title={t("admin.games")}
                intro={t("admin.gamesIntro")}
                games={games}
                isOn={(k) => on[k] === true}
                save={saveGame}
              />
            )}
          </SettingFold>
        ))}
      </div>
    </div>
  );
}
