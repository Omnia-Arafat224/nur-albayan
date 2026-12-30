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
 * What a person is to a class, kept about 30 s: a lesson's screens ask every 1.5 s, and each check costs several
 * queries. Who is signed in is still read on every request; only the class's answer is kept.
 */
const KEEP_MS = 30_000;
const kept = new Map<string, { at: number; role: "teacher" | "student" | null; studentId: string | null }>();

async function roleOf(db: Db, viewer: Viewer, room: string) {
  const key = `${viewer.studentId ?? viewer.profileId}:${room}`;
  const hit = kept.get(key);
  if (hit && Date.now() - hit.at < KEEP_MS) return hit;
  let got: { role: "teacher" | "student" | null; studentId: string | null } = { role: null, studentId: null };
  if (await classesAllowed(db)) {
    if (can(viewer, "classrooms.manage")) {
      if (await ownsClassroom(db, viewer, room)) got = { role: "teacher", studentId: null };
    } else {
      const studentId = await studentOf(db, viewer);
      if (studentId && (await isMember(db, room, studentId))) got = { role: "student", studentId };
    }
  }
  if (kept.size > 2000) kept.clear();
  const entry = { at: Date.now(), ...got };
  kept.set(key, entry);
  return entry;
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
  if (!viewer || isOwnGroup(viewer, room)) return none;
  const { role, studentId } = await roleOf(db, viewer, room);
  if (role === "teacher") return { db, role, studentId: null } as const;
  if (role === "student" && studentId) return { db, role, studentId } as const;
  return none;
}
