import { pickClass, requireStaff } from "@/components/staff/access";
import { LoginCards } from "@/components/staff/login-cards";
import { ownGroupCode } from "@/modules/auth/student-session";
import { classroomStudents, teacherGroups } from "@/modules/classroom/service";
import { titled } from "@/modules/i18n/title";

export const generateMetadata = titled("logins.title");

export default async function Page({ params, searchParams }: PageProps<"/[locale]/teacher/login-cards">) {
  const { locale } = await params;
  const { class: asked, student: pick } = await searchParams;
  const { db, viewer } = await requireStaff(locale, "classrooms.manage");
  const classes = await teacherGroups(db, viewer);
  const current = await pickClass(classes, asked);
  // Students in no class sign in with their teacher's own code.
  const code = current?.own ? (ownGroupCode(viewer.profileId) ?? "") : (current?.joinCode ?? "");
  const students = current ? await classroomStudents(db, current.id) : [];
  return (
    <LoginCards
      key={current?.id}
      classes={classes.map((c) => ({ id: c.id, name: c.name, students: Number(c.students), own: c.own }))}
      current={current ? { id: current.id, name: current.name, joinCode: code, own: current.own } : null}
      pick={typeof pick === "string" ? pick : undefined}
      students={students.map((x) => ({
        id: x.id,
        name: x.name,
        username: x.username,
        avatar: x.avatar,
        colorTokenKey: x.colorTokenKey,
      }))}
    />
  );
}
