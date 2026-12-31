import "server-only";

import { and, eq, inArray, isNull, max } from "drizzle-orm";

import type { Db } from "@/db/client";
import * as s from "@/db/schema";

import { classesOn } from "./service";

const DAY = 86_400_000;
/** A student is quiet after a week without finishing a page. */
export const QUIET_DAYS = 7;
/** After this long they have stopped, not paused: the teacher is no longer reminded of them. */
export const GONE_DAYS = 30;

/** The students who have paused reading in one class, or in a teacher's own group of readers (their profile id, no name). */
export type QuietGroup = {
  classroom: { id: string; name: string };
  /** When the last of them completed the week without reading (ISO): the notification's own time. */
  at: string;
  /** The latest to go quiet first. */
  students: { id: string; name: string }[];
};

/**
 * The teacher's own students who read before and have finished no page for a week or more, class by class. A student
 * who never read is not here: their row in the class says so.
 */
export async function quietStudents(db: Db, profileId: string, now = new Date()): Promise<QuietGroup[]> {
  const classes = await classesOn(db, { profileId });
  const rows = classes
    ? await db
        .select({ id: s.students.id, name: s.students.displayName, classId: s.classrooms.id, className: s.classrooms.name })
        .from(s.classroomMembers)
        .innerJoin(s.classrooms, eq(s.classrooms.id, s.classroomMembers.classroomId))
        .innerJoin(s.students, eq(s.students.id, s.classroomMembers.studentId))
        .where(and(eq(s.classrooms.ownerTeacherId, profileId), isNull(s.classrooms.archivedAt)))
    : (
        await db
          .select({ id: s.students.id, name: s.students.displayName })
          .from(s.students)
          .where(eq(s.students.keptByProfileId, profileId))
      ).map((r) => ({ ...r, classId: profileId, className: "" }));
  if (!rows.length) return [];
  const read = await db
    .select({ studentId: s.lessonRecords.studentId, last: max(s.lessonRecords.lastStudiedAt) })
    .from(s.lessonRecords)
    .where(inArray(s.lessonRecords.studentId, [...new Set(rows.map((r) => r.id))]))
    .groupBy(s.lessonRecords.studentId);
  const lastOf = new Map(read.map((r) => [r.studentId, r.last?.getTime()]));
  const quiet = rows
    .flatMap((r) => {
      const last = lastOf.get(r.id);
      const days = last === undefined ? 0 : (now.getTime() - last) / DAY;
      return last !== undefined && days >= QUIET_DAYS && days < GONE_DAYS ? [{ ...r, last }] : [];
    })
    .sort((a, b) => b.last - a.last);
  return [...new Set(quiet.map((r) => r.classId))].map((classId) => {
    const mine = quiet.filter((r) => r.classId === classId);
    return {
      classroom: { id: classId, name: mine[0].className },
      at: new Date(mine[0].last + QUIET_DAYS * DAY).toISOString(),
      students: mine.map(({ id, name }) => ({ id, name })),
    };
  });
}
