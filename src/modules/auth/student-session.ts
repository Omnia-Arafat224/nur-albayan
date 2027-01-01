import "server-only";

import { createHash, createHmac, timingSafeEqual } from "node:crypto";

import { and, eq, gt, isNotNull, lt, sql } from "drizzle-orm";

import type { Db } from "@/db/client";
import * as s from "@/db/schema";
import { CODE_CHARS, checkPin } from "@/modules/classroom/service";

/**
 * Sign-in for students a teacher added with a username and PIN. They have no email, so no Supabase
 * account: the session is a signed cookie naming the student row. It needs AUTH_SECRET; on the
 * local database a fixed development secret stands in, so the flow can be tried without one.
 */
export const STUDENT_COOKIE = "nb-student";
const DAYS = 30;

function secret() {
  const set = process.env.AUTH_SECRET;
  if (set && set.length >= 32) return set;
  const local = (process.env.DATABASE_URL ?? "").startsWith("pglite:") && process.env.NODE_ENV !== "production";
  return local ? "local-development-only-secret-not-for-production" : null;
}

export const studentSignInReady = () => secret() !== null;

const sign = (body: string, key: string) => createHmac("sha256", key).update(body).digest("base64url");

/**
 * The code on the login cards of a teacher who works without classes, where a class's join code would stand. Made from
 * the teacher's id and the secret, so it is always the same one and is kept nowhere.
 */
export function ownGroupCode(teacherId: string) {
  const key = secret();
  if (!key) return null;
  const bytes = createHmac("sha256", key).update(`group:${teacherId}`).digest();
  return Array.from(bytes.subarray(0, 6), (b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
}

export function studentToken(studentId: string, now = Date.now()) {
  const key = secret();
  if (!key) throw new Error("AUTH_SECRET is not set");
  const body = `${studentId}.${now + DAYS * 864e5}`;
  return { value: `${body}.${sign(body, key)}`, maxAge: DAYS * 86400 };
}

/** The student id in a valid, unexpired token, or null. */
export function readStudentToken(token: string | undefined, now = Date.now()): string | null {
  const key = secret();
  if (!key || !token) return null;
  const [id, exp, sig] = token.split(".");
  if (!id || !exp || !sig || Number(exp) < now) return null;
  const want = Buffer.from(sign(`${id}.${exp}`, key));
  const got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got) && /^[0-9a-f-]{36}$/.test(id) ? id : null;
}

/** A fresh token once a valid one has under half its life left: a student who keeps coming back stays signed in. */
export function renewedStudentToken(token: string | undefined, now = Date.now()) {
  const id = readStudentToken(token, now);
  if (!id || Number(token!.split(".")[1]) - now > (DAYS / 2) * 864e5) return null;
  return studentToken(id, now);
}

/** How the student cookie is set, at sign-in and on renewal. */
export const studentCookie = (maxAge: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge,
});

// Wrong PINs per class and username: a short lock after a few misses. Counted in the database (pin_misses), so
// every server sees the same misses and a cold start does not forget them.
const MAX_MISSES = 5;
const LOCK_MS = 5 * 60_000;

/** The row's key: a hash, so the table never holds a class code or a username. */
const missKey = (joinCode: string, username: string) =>
  createHash("sha256").update(`${joinCode.toUpperCase()}:${username.toLowerCase()}`).digest("hex").slice(0, 40);

export type PinResult = { ok: true; studentId: string } | { ok: false; reason: "wrong" | "locked" };

/** Checks a class code (or the teacher's own, for a student in no class), username and PIN. The same answer for an unknown class, user or PIN. */
export async function checkStudentPin(
  db: Db,
  input: { joinCode: string; username: string; pin: string },
  now = Date.now(),
  /** Whether class codes open anything (not while the site's classes are off). */
  classes = true,
): Promise<PinResult> {
  const key = missKey(input.joinCode, input.username);
  const at = new Date(now);
  const [m] = await db
    .select({ misses: s.pinMisses.misses })
    .from(s.pinMisses)
    .where(and(eq(s.pinMisses.key, key), gt(s.pinMisses.lockedUntil, at)));
  if (m && m.misses >= MAX_MISSES) return { ok: false, reason: "locked" };
  const [inClass] = classes ? await db
    .select({ id: s.students.id, pinHash: s.students.pinHash })
    .from(s.students)
    .innerJoin(s.classroomMembers, eq(s.classroomMembers.studentId, s.students.id))
    .innerJoin(s.classrooms, eq(s.classrooms.id, s.classroomMembers.classroomId))
    .where(
      and(
        sql`upper(${s.classrooms.joinCode}) = ${input.joinCode.toUpperCase()}`,
        sql`lower(${s.students.username}) = ${input.username.toLowerCase()}`,
      ),
    ) : [];
  const [own] = inClass
    ? []
    : await db
        .select({ id: s.students.id, pinHash: s.students.pinHash, teacherId: s.students.keptByProfileId })
        .from(s.students)
        .where(and(isNotNull(s.students.keptByProfileId), sql`lower(${s.students.username}) = ${input.username.toLowerCase()}`));
  const row = inClass ?? (own?.teacherId && ownGroupCode(own.teacherId) === input.joinCode.toUpperCase() ? own : undefined);
  if (row?.pinHash && checkPin(input.pin, row.pinHash)) {
    await db.delete(s.pinMisses).where(eq(s.pinMisses.key, key));
    return { ok: true, studentId: row.id };
  }
  // One statement, so two tries at the same moment on two servers both count: a lock that has run out starts again
  // from one. Rows whose lock has run out are cleared, so the table stays small.
  const until = new Date(now + LOCK_MS);
  const [hit] = await db
    .insert(s.pinMisses)
    .values({ key, misses: 1, lockedUntil: until })
    .onConflictDoUpdate({
      target: s.pinMisses.key,
      set: {
        misses: sql`case when ${s.pinMisses.lockedUntil} > ${at} then ${s.pinMisses.misses} + 1 else 1 end`,
        lockedUntil: until,
      },
    })
    .returning({ misses: s.pinMisses.misses });
  await db.delete(s.pinMisses).where(lt(s.pinMisses.lockedUntil, at));
  return { ok: false, reason: (hit?.misses ?? 1) >= MAX_MISSES ? "locked" : "wrong" };
}
