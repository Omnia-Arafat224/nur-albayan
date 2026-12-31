import { groupsFor, pickClass, requireStaff } from "@/components/staff/access";
import { TeacherOverview } from "@/components/staff/teacher-overview";
import { classLeaderboard, leaderboardOn } from "@/modules/classroom/leaderboard";
import { classroomOverview, strayReaders } from "@/modules/classroom/service";
import { titled } from "@/modules/i18n/title";

export const generateMetadata = titled("staff.myStudents");

export default async function Page({ params, searchParams }: PageProps<"/[locale]/teacher">) {
  const { locale } = await params;
  const { db, viewer } = await requireStaff(locale, "classrooms.manage");
  const classes = await groupsFor(db, viewer, locale);
  const asked = (await searchParams).class;
  const current = await pickClass(classes, asked);
  const [overview, leaders, shared] = current
    ? await Promise.all([
        classroomOverview(db, current.id),
        // A teacher's own readers are not a class: they have no leaderboard.
        current.own ? null : classLeaderboard(db, current.id),
        current.own ? false : leaderboardOn(db, current.id),
      ])
    : [null, null, false];
  // Readers on the teacher's own device who read but are in no class: only asked about when there are classes.
  const strays = current && !current.own ? await strayReaders(db, viewer.profileId) : [];
  return (
    <TeacherOverview
      classes={classes.map((c) => ({ id: c.id, name: c.name, students: Number(c.students), own: c.own }))}
      overview={overview}
      leaders={leaders}
      leadersShared={shared}
      strays={strays.map((r) => ({ id: r.id, name: r.name }))}
    />
  );
}
