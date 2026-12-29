import { requireStaff } from "@/components/staff/access";
import { TeacherClasses } from "@/components/staff/teacher-classes";
import { redirect } from "next/navigation";

import { classCards } from "@/modules/classroom/cards";
import { classesAllowed } from "@/modules/classroom/service";
import { titled } from "@/modules/i18n/title";

export const generateMetadata = titled("staff.classes");

export default async function Page({ params }: PageProps<"/[locale]/teacher/classes">) {
  const { locale } = await params;
  const { db, viewer } = await requireStaff(locale, "classrooms.manage");
  // With the site's classes off there is no classes page: the teacher's students are on their dashboard.
  if (!(await classesAllowed(db))) redirect(`/${locale}/teacher`);
  return <TeacherClasses classes={await classCards(db, viewer)} />;
}
