/** The tabs of a teacher's settings page, shared by the page (which reads ?tab=) and the screen. */
export type Tab = "lesson" | "games" | "display" | "tools" | "classes" | "about";
export const TABS: Tab[] = ["lesson", "games", "display", "tools", "classes", "about"];
/** The groups of a teacher's settings for all their readers that each tab holds. */
export const TAB_GROUPS: Partial<Record<Tab, string[]>> = {
  lesson: ["lesson"],
  games: ["games", "sound", "gamification"],
  display: ["display"],
};
/** The tabs shown: no classes tab while the site's classes are off. */
export const tabsFor = (classesAllowed: boolean): Tab[] =>
  classesAllowed ? TABS : TABS.filter((x) => x !== "classes");
export const settingsTab = (asked: string | undefined, classAsked: boolean, classesAllowed = true): Tab => {
  const tabs = tabsFor(classesAllowed);
  return tabs.includes(asked as Tab) ? (asked as Tab) : classAsked && classesAllowed ? "classes" : "lesson";
};

/** The admin's settings, in the tabs of the AdminSettings board. */
export const ADMIN_TABS = ["site", "lesson", "games", "points", "tools", "issues"] as const;
export type AdminTab = (typeof ADMIN_TABS)[number];
const ADMIN_TAB_OF: Record<string, AdminTab> = {
  site: "site",
  season: "site",
  guests: "site",
  games: "games",
  gamification: "points",
  teach: "tools",
  timer: "tools",
  issues: "issues",
};
/** The tab a group of settings is under; a group with no tab of its own is with the lesson's. */
export const adminTabOf = (group: string): AdminTab => ADMIN_TAB_OF[group] ?? "lesson";
