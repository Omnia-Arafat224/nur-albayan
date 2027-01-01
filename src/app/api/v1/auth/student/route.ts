import { cookies } from "next/headers";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";

import { type Db, getDb } from "@/db/client";
import * as s from "@/db/schema";
import { body, privateJson, problem } from "@/lib/api";
import {
  checkStudentPin,
  STUDENT_COOKIE,
  studentCookie,
  studentSignInReady,
  studentToken,
} from "@/modules/auth/student-session";
import { classesAllowed } from "@/modules/classroom/service";

/** The student's and the class's names, to greet them by. */
async function welcome(db: Db, studentId: string, joinCode: string) {
  const [row] = await db
    .select({ name: s.students.displayName, className: s.classrooms.name })
    .from(s.classroomMembers)
    .innerJoin(s.students, eq(s.students.id, s.classroomMembers.studentId))
    .innerJoin(s.classrooms, eq(s.classrooms.id, s.classroomMembers.classroomId))
    .where(and(eq(s.classroomMembers.studentId, studentId), sql`upper(${s.classrooms.joinCode}) = ${joinCode.toUpperCase()}`));
  if (row) return row;
  const [own] = await db.select({ name: s.students.displayName }).from(s.students).where(eq(s.students.id, studentId));
  return own ?? {};
}

/** A teacher's student signs in with the code on their card (the class's, or the teacher's own), their username and PIN (no email). */
export async function POST(req: Request) {
  if (!studentSignInReady()) return problem(503, "Student sign-in is not set up yet");
  const b = await body(
    req,
    z.object({
      joinCode: z.string().trim().min(4).max(12),
      username: z.string().trim().min(1).max(40),
      pin: z.string().regex(/^\d{4,6}$/),
    }),
  );
  if (b.error) return b.error;
  const db = await getDb();
  // While the site's classes are off, only the cards of a teacher's own students (in no class) open anything.
  const r = await checkStudentPin(db, b.data, Date.now(), await classesAllowed(db));
  if (!r.ok) return problem(r.reason === "locked" ? 429 : 401, "Sign-in failed", { reason: r.reason });
  const token = studentToken(r.studentId);
  (await cookies()).set(STUDENT_COOKIE, token.value, studentCookie(token.maxAge));
  // Only now, with the right PIN, is the class named: a code alone tells a stranger nothing.
  return privateJson({ ok: true, ...(await welcome(db, r.studentId, b.data.joinCode)) });
}
