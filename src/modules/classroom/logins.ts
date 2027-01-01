import "server-only";

import { randomInt } from "node:crypto";

import { and, eq, inArray, isNull } from "drizzle-orm";

import type { Db } from "@/db/client";
import * as s from "@/db/schema";

import { classroomStudents, hashPin } from "./service";

/** What one printed login card says besides the class: the PIN only when it was just made (a kept one is unreadable). */
export type Login = { id: string; name: string; username: string; pin: string | null };

const newUsername = () => `nur${randomInt(10_000, 100_000)}`;
const newPin = () => String(randomInt(1000, 10_000));

/** Gives a student who has none a sign-in name of their own (short, so a child can type it); keeps the one they have. */
async function ensureUsername(db: Db, studentId: string, current: string | null) {
  if (current) return current;
  for (let tries = 0; tries < 20; tries++) {
    const username = newUsername();
    const [taken] = await db.select({ id: s.students.id }).from(s.students).where(eq(s.students.username, username));
    if (taken) continue;
    const [set] = await db
      .update(s.students)
      .set({ username })
      .where(and(eq(s.students.id, studentId), isNull(s.students.username)))
      .returning({ username: s.students.username });
    if (set?.username) return set.username;
    const [now] = await db
      .select({ username: s.students.username })
      .from(s.students)
      .where(eq(s.students.id, studentId));
    if (now?.username) return now.username;
  }
  throw new Error("No free username");
}

/**
 * The login cards of the picked students of a class. With `fresh`, each gets a new PIN, which is the only time it can
 * be read: the old one stops working. Without it a PIN already set stays as it is and the card leaves a line to write it
 * on; a student who never had one gets their first, or the card would open nothing.
 */
export async function issueLogins(db: Db, classroomId: string, studentIds: string[], fresh: boolean): Promise<Login[]> {
  const students = (await classroomStudents(db, classroomId)).filter((x) => studentIds.includes(x.id));
  if (!students.length) return [];
  const noPin = new Set(
    (
      await db
        .select({ id: s.students.id })
        .from(s.students)
        .where(and(inArray(s.students.id, students.map((x) => x.id)), isNull(s.students.pinHash)))
    ).map((x) => x.id),
  );
  const out: Login[] = [];
  for (const st of students) {
    const username = await ensureUsername(db, st.id, st.username);
    const pin = fresh || noPin.has(st.id) ? newPin() : null;
    if (pin)
      await db
        .update(s.students)
        .set({ pinHash: hashPin(pin) })
        .where(eq(s.students.id, st.id));
    out.push({ id: st.id, name: st.name, username, pin });
  }
  return out;
}
