import "server-only";

import { and, eq, gte, inArray, isNull, sql } from "drizzle-orm";

import type { Db } from "@/db/client";
import * as s from "@/db/schema";
import { homeworkOf, sameLearner } from "@/modules/homework/service";
import { statusOf } from "@/modules/homework/shared";

import { type ClassPicture, classPicture } from "./pictures";
import { listClassrooms } from "./service";

/** One class on the teacher's classes page, with the three figures that say whether it needs them today. */
export type ClassCard = {
  id: string;
  name: string;
  joinCode: string;
  picture: ClassPicture;
  students: number;
  readToday: number;
  hardWords: number;
  toHear: number;
};

export async function classCards(db: Db, viewer: { profileId: string; roleKey: string }): Promise<ClassCard[]> {
  const rooms = await listClassrooms(db, viewer);
  const ids = rooms.map((r) => r.id);
  if (!ids.length) return [];
  const dayStart = new Date();
  dayStart.setHours(0, 0, 0, 0);
  const [today, bank, members, homework] = await Promise.all([
    db
      .select({ id: s.classroomMembers.classroomId, n: sql<number>`count(distinct ${s.sessions.studentId})` })
      .from(s.classroomMembers)
      .innerJoin(s.sessions, eq(s.sessions.studentId, s.classroomMembers.studentId))
      .where(and(inArray(s.classroomMembers.classroomId, ids), gte(s.sessions.finishedAt, dayStart)))
      .groupBy(s.classroomMembers.classroomId),
    db
      .select({ id: s.classroomMembers.classroomId, n: sql<number>`count(distinct ${s.mistakeBank.itemId})` })
      .from(s.classroomMembers)
      .innerJoin(s.mistakeBank, eq(s.mistakeBank.studentId, s.classroomMembers.studentId))
      .where(and(inArray(s.classroomMembers.classroomId, ids), isNull(s.mistakeBank.masteredAt)))
      .groupBy(s.classroomMembers.classroomId),
    db
      .select({ id: s.classroomMembers.classroomId, name: s.students.displayName })
      .from(s.classroomMembers)
      .innerJoin(s.students, eq(s.students.id, s.classroomMembers.studentId))
      .where(inArray(s.classroomMembers.classroomId, ids)),
    homeworkOf(db, viewer.profileId),
  ]);
  // Homework knows its learner by the name the teacher typed, so a class's are the ones under its students' names.
  const waiting = homework.filter((h) => statusOf(h, "") === "review");
  return rooms.map((r) => {
    const names = members.filter((m) => m.id === r.id).map((m) => m.name);
    return {
      id: r.id,
      name: r.name,
      joinCode: r.joinCode,
      picture: classPicture(r.id, r.picture),
      students: Number(r.students),
      readToday: Number(today.find((x) => x.id === r.id)?.n ?? 0),
      hardWords: Number(bank.find((x) => x.id === r.id)?.n ?? 0),
      toHear: waiting.filter((h) => names.some((n) => sameLearner(h.studentName, n))).length,
    };
  });
}
