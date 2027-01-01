import { notFound } from "next/navigation";

import { requireStaff } from "@/components/staff/access";
import { StudentDetail } from "@/components/staff/student-detail";
import { studentRoom } from "@/components/staff/student-room";
import { studentReport } from "@/modules/classroom/report";
import { classesAllowed } from "@/modules/classroom/service";
import { homeworkOf, sameLearner } from "@/modules/homework/service";
import { titled } from "@/modules/i18n/title";
import { studentSettings } from "@/modules/settings/service";

export const generateMetadata = titled("staff.students");

export default async function Page({ params, searchParams }: PageProps<"/[locale]/teacher/students/[studentId]">) {
  const { locale, studentId } = await params;
  const { db, viewer } = await requireStaff(locale, "classrooms.manage");
  const at = await studentRoom(db, viewer, locale, studentId, (await searchParams).class);
  const found = at && (await studentReport(db, at.room.id, studentId, locale));
  if (!found) notFound();
  const { room } = at;
  // A teacher's own readers have no class row, so their group's name comes from the page's language.
  const report = room.own ? { ...found, classroom: { ...found.classroom, name: room.name } } : found;
  // Homework knows its learner by the name the teacher typed, so this student's are the ones under their name.
  const [all, settings, pinSignIn] = await Promise.all([
    homeworkOf(db, viewer.profileId),
    studentSettings(db, room.id, studentId),
    classesAllowed(db),
  ]);
  return (
    <StudentDetail
      report={report}
      homework={all.filter((h) => sameLearner(h.studentName, report.student.name))}
      differ={settings.filter((s) => s.own && JSON.stringify(s.value) !== JSON.stringify(s.fromClass)).length}
      pinSignIn={pinSignIn || room.own}
    />
  );
}
