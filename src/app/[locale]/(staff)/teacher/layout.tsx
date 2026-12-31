import { requireStaff } from "@/components/staff/access";
import { classesOn } from "@/modules/classroom/service";
import { type NavEntry, StaffShell } from "@/components/staff/shell";
import { TeacherNoticesHost } from "@/components/staff/teacher-notices";

const NAV: NavEntry[] = [
  { path: "/teacher", label: "staff.myStudents", icon: "profile" },
  { path: "/teacher/classes", label: "staff.classes", icon: "grid-3" },
  { path: "/teacher/homework", label: "staff.homework", icon: "certificate" },
  { path: "/teacher/messages", label: "alerts.title", icon: "bell" },
  { path: "/teacher/login-cards", label: "logins.title", icon: "print" },
  { path: "/teacher/settings", label: "staff.settings", icon: "settings" },
  { line: true },
  { path: "/guide", label: "guide.open", icon: "question" },
];
/** What only a teacher with classes has. */
const CLASS_PAGES = ["/teacher/classes", "/teacher/login-cards"];

export default async function TeacherLayout({
  children,
  params,
}: LayoutProps<"/[locale]/teacher">) {
  const { db, viewer } = await requireStaff(
    (await params).locale,
    "classrooms.manage",
  );
  // A teacher who works without classes has no class pages in the list (the classes page still opens from settings).
  const on = await classesOn(db, viewer);
  const mine = on
    ? NAV
    : NAV.filter((e) => !("path" in e) || !CLASS_PAGES.includes(e.path));
  const nav = viewer.permissions.includes("content.edit")
    ? [
        ...mine,
        { group: "staff.groupPlatform" },
        { path: "/admin/overview", label: "staff.admin", icon: "book" },
      ]
    : mine;
  return (
    <StaffShell
      viewer={{
        displayName: viewer.displayName,
        roleKey: viewer.roleKey,
        avatar: viewer.avatar ?? null,
      }}
      nav={nav}
    >
      <TeacherNoticesHost />
      {children}
    </StaffShell>
  );
}
