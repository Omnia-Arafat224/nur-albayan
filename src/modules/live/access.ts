import "server-only";

import { eq } from "drizzle-orm";

import { getDb } from "@/db/client";
import type { Db } from "@/db/client";
import * as s from "@/db/schema";
import { can, getViewer, type Viewer } from "@/modules/auth/viewer";
import { classesAllowed, isMember, isOwnGroup, ownsClassroom } from "@/modules/classroom/service";

/** The student row of a signed-in learner: a class student's own, or the one behind their account. */
export async function studentOf(db: Db, viewer: Viewer) {
  if (viewer.studentId) return viewer.studentId;
  if (viewer.roleKey !== "student") return null;
  const [st] = await db
    .select({ id: s.students.id })
    .from(s.students)
    .where(eq(s.students.profileId, viewer.profileId));
  return st?.id ?? null;
}

/**
 * Who this is to a class's live lesson: its teacher, one of its students (with their id), or nobody. A live lesson
 * is of a class, so there is none while the site's classes are off, nor for a teacher's own readers.
 */
export async function liveRole(room: string) {
  const db = await getDb();
  const none = { db, role: null, studentId: null } as const;
  if (!/^[0-9a-f-]{36}$/.test(room)) return none;
  const viewer = await getViewer(db);
  if (!viewer || isOwnGroup(viewer, room) || !(await classesAllowed(db))) return none;
  if (can(viewer, "classrooms.manage"))
    return (await ownsClassroom(db, viewer, room)) ? ({ db, role: "teacher", studentId: null } as const) : none;
  const studentId = await studentOf(db, viewer);
  if (!studentId || !(await isMember(db, room, studentId))) return none;
  return { db, role: "student", studentId } as const;
}
