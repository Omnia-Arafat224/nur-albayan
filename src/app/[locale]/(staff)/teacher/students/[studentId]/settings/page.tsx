import { notFound } from "next/navigation";

import { requireStaff } from "@/components/staff/access";
import { studentRoom } from "@/components/staff/student-room";
import { StudentSettings } from "@/components/staff/student-settings";
import { classroomStudents } from "@/modules/classroom/service";
import { titled } from "@/modules/i18n/title";
import { studentSettings } from "@/modules/settings/service";

export const generateMetadata = titled("studentSettings.title");

/** One student's own settings, and moving them to another class or out of this one. */
export default async function Page({
  params,
  searchParams,
}: PageProps<"/[locale]/teacher/students/[studentId]/settings">) {
  const { locale, studentId } = await params;
  const { db, viewer } = await requireStaff(locale, "classrooms.manage");
  const found = await studentRoom(db, viewer, locale, studentId, (await searchParams).class);
  if (!found) notFound();
  const { room, classes } = found;
  const [students, settings] = await Promise.all([
    classroomStudents(db, room.id),
    studentSettings(db, room.id, studentId),
  ]);
  const student = students.find((s) => s.id === studentId);
  if (!student) notFound();
  return (
    <StudentSettings
      classroomId={room.id}
      student={{ id: student.id, name: student.name }}
      items={settings}
      ownGroup={room.own}
      others={classes.filter((c) => c.id !== room.id && !c.own).map((c) => ({ id: c.id, name: c.name }))}
    />
  );
}
