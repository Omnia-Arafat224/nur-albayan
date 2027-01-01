import "server-only";

import { and, asc, eq } from "drizzle-orm";

import type { Db } from "@/db/client";
import * as s from "@/db/schema";
import { checkStudentPin, type PinResult } from "@/modules/auth/student-session";

import { myClass, type MyClass } from "./mine";
import { studentNotes, type TeacherNote } from "./notes";
import { classesAllowed } from "./service";

/** A child of a teacher's class, as the parent linked to them sees them. */
export type LinkedChild = { studentId: string; name: string; class: MyClass | null; notes: TeacherNote[] };

/**
 * Links a parent to their child in a teacher's class. It takes what the child signs in with (the class code, the
 * username and the PIN on their card), under the same lock after wrong tries: a class code alone opens nothing.
 */
export async function linkChild(
  db: Db,
  profileId: string,
  card: { joinCode: string; username: string; pin: string },
): Promise<PinResult> {
  const found = await checkStudentPin(db, card);
  if (found.ok) await db.insert(s.guardians).values({ profileId, studentId: found.studentId }).onConflictDoNothing();
  return found;
}

/** The link alone goes: the child's record and place in the class stay as they are. */
export async function unlinkChild(db: Db, profileId: string, studentId: string) {
  const gone = await db
    .delete(s.guardians)
    .where(and(eq(s.guardians.profileId, profileId), eq(s.guardians.studentId, studentId)))
    .returning({ id: s.guardians.studentId });
  return gone.length > 0;
}

/** The children linked to this account, each with their class, homework and the teacher's notes. */
export async function linkedChildren(db: Db, profileId: string): Promise<LinkedChild[]> {
  const rows = await db
    .select({ studentId: s.students.id, name: s.students.displayName })
    .from(s.guardians)
    .innerJoin(s.students, eq(s.students.id, s.guardians.studentId))
    .where(eq(s.guardians.profileId, profileId))
    .orderBy(asc(s.guardians.linkedAt));
  const open = rows.length > 0 && (await classesAllowed(db));
  return Promise.all(
    rows.map(async (r) => ({
      ...r,
      class: open ? await myClass(db, r.studentId) : null,
      notes: open ? await studentNotes(db, r.studentId) : [],
    })),
  );
}
