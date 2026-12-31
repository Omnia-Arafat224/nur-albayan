import "server-only";

import { and, asc, count, countDistinct, eq, isNull, max } from "drizzle-orm";

import type { Db } from "@/db/client";
import * as s from "@/db/schema";

export type Person = {
  id: string;
  name: string;
  roleKey: string;
  status: string;
  classrooms: number;
  /** Students in the classes they own. */
  students: number;
  /** The last day a teacher used the site (YYYY-MM-DD), if any; the site counts days for teachers only. */
  lastActive: string | null;
  /** When the account was made (ISO). */
  joinedAt: string;
};
/** A student (most have no account: they sign in with a class code), for the admin's Students tab. */
export type Learner = {
  id: string;
  name: string;
  /** The classes they are in now, each with its teacher's account id. */
  classes: { name: string; teacherId: string }[];
  /** The account whose device keeps this reader (not a class student), if any. */
  keptBy: string | null;
  /** The last day they read (YYYY-MM-DD), if any. */
  lastActive: string | null;
  joinedAt: string;
};
export type People = {
  roles: { key: string; label: string }[];
  studentCount: number;
  people: Person[];
  learners: Learner[];
};

/** Every account with its role, for the admin's people page. */
export async function listPeople(db: Db, locale: string): Promise<People> {
  const [people, roles, labels, classes, students, members, days, learners, places, streaks] = await Promise.all([
    db.select().from(s.profiles).orderBy(asc(s.profiles.displayName)),
    db.select().from(s.roles).orderBy(asc(s.roles.position)),
    db.select().from(s.rolesI18n),
    db
      .select({ teacherId: s.classrooms.ownerTeacherId, n: count() })
      .from(s.classrooms)
      .where(isNull(s.classrooms.archivedAt))
      .groupBy(s.classrooms.ownerTeacherId),
    db.select({ n: count() }).from(s.students),
    db
      .select({ teacherId: s.classrooms.ownerTeacherId, n: countDistinct(s.classroomMembers.studentId) })
      .from(s.classroomMembers)
      .innerJoin(
        s.classrooms,
        and(eq(s.classrooms.id, s.classroomMembers.classroomId), isNull(s.classrooms.archivedAt)),
      )
      .groupBy(s.classrooms.ownerTeacherId),
    db
      .select({ profileId: s.teacherDays.profileId, last: max(s.teacherDays.day) })
      .from(s.teacherDays)
      .groupBy(s.teacherDays.profileId),
    db
      .select({
        id: s.students.id,
        name: s.students.displayName,
        keptBy: s.students.keptByProfileId,
        createdAt: s.students.createdAt,
      })
      .from(s.students)
      .orderBy(asc(s.students.displayName)),
    db
      .select({ studentId: s.classroomMembers.studentId, name: s.classrooms.name, teacherId: s.classrooms.ownerTeacherId })
      .from(s.classroomMembers)
      .innerJoin(
        s.classrooms,
        and(eq(s.classrooms.id, s.classroomMembers.classroomId), isNull(s.classrooms.archivedAt)),
      ),
    db.select({ studentId: s.streaks.studentId, last: s.streaks.lastActiveDay }).from(s.streaks),
  ]);
  const label = (key: string) =>
    labels.find((l) => l.entityKey === key && l.locale === locale)?.label ??
    labels.find((l) => l.entityKey === key)?.label ??
    key;
  return {
    roles: roles.map((r) => ({ key: r.key, label: label(r.key) })),
    studentCount: students[0]?.n ?? 0,
    people: people.map((p) => ({
      id: p.id,
      name: p.displayName,
      roleKey: p.roleKey,
      status: p.status,
      classrooms: classes.find((c) => c.teacherId === p.id)?.n ?? 0,
      students: members.find((c) => c.teacherId === p.id)?.n ?? 0,
      lastActive: days.find((d) => d.profileId === p.id)?.last ?? null,
      joinedAt: p.createdAt.toISOString(),
    })),
    // Students are those in a class. Readers kept on a teacher's own device (most often the teacher reading the
    // book themself) are only counted: a teacher can add the real ones to a class from their dashboard.
    learners: learners
      .map((l) => ({
        id: l.id,
        name: l.name,
        classes: places.filter((c) => c.studentId === l.id).map((c) => ({ name: c.name, teacherId: c.teacherId })),
        keptBy: l.keptBy,
        lastActive: streaks.find((x) => x.studentId === l.id)?.last ?? null,
        joinedAt: l.createdAt.toISOString(),
      }))
      .filter((l) => l.classes.length > 0),
  };
}

export async function updatePerson(db: Db, id: string, change: { roleKey?: string; status?: "active" | "disabled" }) {
  if (change.roleKey) {
    const [role] = await db.select().from(s.roles).where(eq(s.roles.key, change.roleKey));
    if (!role) return { ok: false as const, error: "unknown role" };
  }
  const [row] = await db
    .update(s.profiles)
    .set({ ...change, updatedAt: new Date() })
    .where(eq(s.profiles.id, id))
    .returning();
  return row ? { ok: true as const } : { ok: false as const, error: "no such person" };
}
