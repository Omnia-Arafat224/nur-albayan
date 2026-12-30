import { redirect } from "next/navigation";

import { pickClass, requireStaff } from "@/components/staff/access";
import { LoginCards } from "@/components/staff/login-cards";
import { classesOn, classroomStudents, listClassrooms } from "@/modules/classroom/service";
import { titled } from "@/modules/i18n/title";

export const generateMetadata = titled("logins.title");

export default async function Page({ params, searchParams }: PageProps<"/[locale]/teacher/login-cards">) {
  const { locale } = await params;
  const { db, viewer } = await requireStaff(locale, "classrooms.manage");
  // Signing in takes a class code: without classes there are no cards.
  if (!(await classesOn(db, viewer))) redirect(`/${locale}/teacher`);
  const classes = await listClassrooms(db, viewer);
  const current = await pickClass(classes, (await searchParams).class);
  const students = current ? await classroomStudents(db, current.id) : [];
  return (
    <LoginCards
      key={current?.id}
      classes={classes.map((c) => ({ id: c.id, name: c.name, students: Number(c.students) }))}
      current={current ? { id: current.id, name: current.name, joinCode: current.joinCode } : null}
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
