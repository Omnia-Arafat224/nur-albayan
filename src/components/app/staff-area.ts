/** The area each grown-up's account opens: where it is, its name and whose view of the site it is. */
const AREAS = {
  admin: { path: "/admin", label: "staff.admin", tag: "nav.tagAdmin", open: "nav.openCards" },
  teacher: { path: "/teacher", label: "staff.teacher", tag: "nav.tagTeacher", open: "nav.openCards" },
  parent: { path: "/parent", label: "parent.title", tag: "nav.tagParent", open: "parent.teachNow" },
} as const;

/** Any role but an admin's or a parent's opens the teacher's area. */
export const staffArea = (roleKey: string) =>
  roleKey === "admin" || roleKey === "parent" ? AREAS[roleKey] : AREAS.teacher;
