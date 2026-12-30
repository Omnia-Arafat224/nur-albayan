import { requireStaff } from "@/components/staff/access";
import { type NavEntry, StaffShell } from "@/components/staff/shell";
import { newIssueCount } from "@/modules/issues/service";

/** The Admin board's four areas; the pages inside each are reached from it (tabs, cards, shortcuts). */
const NAV: NavEntry[] = [
  {
    path: "/admin/overview",
    label: "staff.overview",
    icon: "journey",
    also: ["/admin/usage"],
  },
  {
    path: "/admin/people",
    label: "admin.people",
    icon: "profile",
    also: ["/admin/teachers", "/admin/notices"],
  },
  { path: "/admin/issues", label: "staff.issues", icon: "flag" },
  {
    path: "/admin/announcement",
    label: "admin.contentNav",
    icon: "text",
    also: ["/admin/texts", "/admin/design", "/admin/rewards"],
  },
  { line: true },
  { path: "/admin/settings", label: "staff.platformSettings", icon: "settings" },
  { path: "/teacher", label: "staff.teacher", icon: "crown" },
];

export default async function AdminLayout({ children, params }: LayoutProps<"/[locale]/admin">) {
  const { db, viewer } = await requireStaff((await params).locale, "content.edit");
  const waiting = await newIssueCount(db);
  const nav = NAV.map((n) => ("path" in n && n.path === "/admin/issues" ? { ...n, count: waiting } : n));
  return (
    <StaffShell
      viewer={{
        displayName: viewer.displayName,
        roleKey: viewer.roleKey,
        avatar: viewer.avatar ?? null,
      }}
      nav={nav}
    >
      {children}
    </StaffShell>
  );
}
