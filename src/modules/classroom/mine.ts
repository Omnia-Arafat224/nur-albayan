import "server-only";

import { and, desc, eq, isNull, ne, or } from "drizzle-orm";

import type { Db } from "@/db/client";
import * as s from "@/db/schema";
import { liveNow } from "@/modules/live/service";
import { homeworkOf, sameLearner } from "@/modules/homework/service";
import { audioEndsAt, type HomeworkRow } from "@/modules/homework/shared";

import { classPicture, type ClassPicture } from "./pictures";

/** A student's class (the one joined last) as they see it: its name and picture, and its teacher. */
export async function classOf(db: Db, studentId: string) {
  const [row] = await db
    .select({
      id: s.classrooms.id,
      name: s.classrooms.name,
      picture: s.classrooms.picture,
      teacherId: s.classrooms.ownerTeacherId,
      teacher: s.profiles.displayName,
    })
    .from(s.classroomMembers)
    .innerJoin(s.classrooms, eq(s.classrooms.id, s.classroomMembers.classroomId))
    .innerJoin(s.profiles, eq(s.profiles.id, s.classrooms.ownerTeacherId))
    .where(and(eq(s.classroomMembers.studentId, studentId), isNull(s.classrooms.archivedAt)))
    .orderBy(desc(s.classroomMembers.joinedAt))
    .limit(1);
  return row ?? null;
}

/** A homework as the student it was set for sees it. */
export type MyHomework = Omit<HomeworkRow, "studentName" | "cardSound">;

export type MyClass = {
  name: string;
  teacher: string;
  picture: ClassPicture;
  /** The page the teacher last read with anyone in the class; none before the first. */
  page: number | null;
  homework: MyHomework[];
  /** The class's id while a live lesson is open in it, to go in by; else null. */
  live: string | null;
};

/**
 * A homework carries only the name the teacher typed, so it is this student's when the name is theirs and no other
 * student of the same teacher has it: with two of one name, neither is shown the other's.
 */
async function homeworkFor(db: Db, teacherId: string, student: { id: string; name: string }): Promise<MyHomework[]> {
  const others = await db
    .selectDistinct({ name: s.students.displayName })
    .from(s.students)
    .leftJoin(s.classroomMembers, eq(s.classroomMembers.studentId, s.students.id))
    .leftJoin(s.classrooms, eq(s.classrooms.id, s.classroomMembers.classroomId))
    .where(
      and(
        ne(s.students.id, student.id),
        or(eq(s.classrooms.ownerTeacherId, teacherId), eq(s.students.keptByProfileId, teacherId)),
      ),
    );
  if (others.some((o) => sameLearner(o.name, student.name))) return [];
  const now = new Date();
  return (await homeworkOf(db, teacherId))
    .filter((h) => sameLearner(h.studentName, student.name))
    .filter((h) => h.audioMode === "none" || audioEndsAt(h.createdAt) > now)
    .map((h) => ({
      token: h.token,
      bookPage: h.bookPage,
      game: h.game,
      dueOn: h.dueOn,
      doneAt: h.doneAt,
      createdAt: h.createdAt,
      audioMode: h.audioMode,
      submittedAt: h.submittedAt,
      review: h.review,
    }));
}

/** What a class student's home shows of their class, or null for a learner in no class. */
export async function myClass(db: Db, studentId: string): Promise<MyClass | null> {
  const room = await classOf(db, studentId);
  if (!room) return null;
  const [student] = await db
    .select({ id: s.students.id, name: s.students.displayName })
    .from(s.students)
    .where(eq(s.students.id, studentId));
  if (!student) return null;
  const [[last], homework, live] = await Promise.all([
    db
      .select({ page: s.lessons.bookPage })
      .from(s.classroomMembers)
      .innerJoin(s.sessions, eq(s.sessions.studentId, s.classroomMembers.studentId))
      .innerJoin(s.attempts, eq(s.attempts.sessionId, s.sessions.id))
      .innerJoin(s.lessons, eq(s.lessons.id, s.sessions.lessonId))
      .where(
        and(
          eq(s.classroomMembers.classroomId, room.id),
          eq(s.attempts.gradedBy, "teacher"),
          eq(s.attempts.graderProfileId, room.teacherId),
        ),
      )
      .orderBy(desc(s.attempts.occurredAt))
      .limit(1),
    homeworkFor(db, room.teacherId, student),
    liveNow(db, room.id),
  ]);
  return {
    name: room.name,
    teacher: room.teacher,
    picture: classPicture(room.id, room.picture),
    page: last?.page ?? null,
    homework,
    live: live ? room.id : null,
  };
}
