import { redirect } from "next/navigation";

import { staffArea } from "@/components/app/staff-area";
import { ProgressSync } from "@/components/app/sync";
import { requireStaff } from "@/components/staff/access";
import { type NavEntry, StaffShell } from "@/components/staff/shell";

const NAV: NavEntry[] = [
  { path: "/parent", label: "parent.title", icon: "profile" },
  { path: "/cards", label: "parent.navBook", icon: "book" },
  { path: "/games", label: "nav.games", icon: "cards" },
  { path: "/words?part=practice", label: "parent.navWords", icon: "box" },
  { path: "/badges", label: "parent.navBadges", icon: "crown" },
  { path: "/profile?part=settings", label: "parent.navSettings", icon: "settings" },
  { path: "/parent?add", label: "parent.add", icon: "heart" },
  { line: true },
  { path: "/guide", label: "parent.guide", icon: "question" },
];

/** A parent's area ("My readers"): their children, and the ways into the book, games, words and badges with them. */
export default async function ParentLayout({ children, params }: LayoutProps<"/[locale]/parent">) {
  const { locale } = await params;
  const { viewer } = await requireStaff(locale, "reports.view");
  // A teacher or an admin who came in by the parent's door has an area of their own.
  if (viewer.roleKey !== "parent") redirect(`/${locale}${staffArea(viewer.roleKey).path}`);
  return (
    <StaffShell
      viewer={{ displayName: viewer.displayName, roleKey: viewer.roleKey, avatar: viewer.avatar ?? null }}
      nav={NAV}
    >
      {/* The children are readers on the device, kept in the account: here too, or a new device shows none. */}
      <ProgressSync />
      {children}
    </StaffShell>
  );
}
