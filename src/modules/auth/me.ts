import "server-only";

import { eq } from "drizzle-orm";

import type { Db } from "@/db/client";
import * as s from "@/db/schema";
import { supabaseConfigured } from "@/lib/supabase/server";
import { socialProviders } from "@/modules/auth/redirect";
import { studentSignInReady } from "@/modules/auth/student-session";
import { localSignIn, type Viewer } from "@/modules/auth/viewer";
import { classOf } from "@/modules/classroom/mine";
import { classesOn } from "@/modules/classroom/service";
import type { settingsAt } from "@/modules/settings/service";
import { SITE_CLASSES_KEY } from "@/modules/settings/shared";

/**
 * Who is signed in (if anyone) and which sign-in methods this site offers: GET /api/v1/me, and the boot. `site` is the
 * platform's settings as the server keeps them, so a visitor who is not signed in costs the database nothing.
 */
export async function meFor(db: Db, viewer: Viewer | null, site: Awaited<ReturnType<typeof settingsAt>>) {
  const [student] = viewer
    ? await db
        .select({ id: s.students.id, claimedAt: s.students.claimedAt })
        .from(s.students)
        .where(viewer.studentId ? eq(s.students.id, viewer.studentId) : eq(s.students.profileId, viewer.profileId))
    : [];
  // The student's class (the one joined last): its teacher is named on certificates.
  const room = student ? await classOf(db, student.id) : null;
  // A teacher who works without classes has one group, the readers kept in their account, named by their id.
  const teaches = viewer?.permissions.includes("classrooms.manage");
  const ownGroup = viewer && teaches && !(await classesOn(db, viewer)) ? viewer.profileId : null;
  const classes = site.find((r) => r.key === SITE_CLASSES_KEY)?.value !== false;
  return {
    viewer: viewer && {
      name: viewer.displayName,
      avatar: viewer.avatar ?? null,
      roleKey: viewer.roleKey,
      staff: viewer.permissions.includes("reports.view"),
      /** Works with students of their own (a teacher or an admin); a parent reads with their children only. */
      teaches: Boolean(teaches),
      ownGroup,
    },
    student: student ?? null,
    teacher: room?.teacher ?? null,
    /** The class's name: a student with one gets the class's home ("My class"). Null while the classes are off. */
    className: classes ? (room?.name ?? null) : null,
    methods: {
      email: supabaseConfigured(),
      local: localSignIn(),
      social: supabaseConfigured() ? socialProviders() : [],
      student: studentSignInReady() && classes,
    },
  };
}
