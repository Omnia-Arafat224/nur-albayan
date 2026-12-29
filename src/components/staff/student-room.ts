import "server-only";

import type { Db } from "@/db/client";
import { isMember } from "@/modules/classroom/service";

import { groupsFor } from "./access";

/**
 * The class a student's page is about: the one in the link, or else the first of the teacher's classes the student is
 * in (or the teacher's own group). Nothing for a student who is not the teacher's.
 */
export async function studentRoom(
  db: Db,
  viewer: { profileId: string; roleKey: string },
  locale: string,
  studentId: string,
  asked: unknown,
) {
  if (!/^[0-9a-f-]{36}$/.test(studentId)) return null;
  const classes = await groupsFor(db, viewer, locale);
  const first = classes.filter((c) => c.id === asked);
  for (const room of [...first, ...classes.filter((c) => c.id !== asked)])
    if (await isMember(db, room.id, studentId)) return { room, classes };
  return null;
}
