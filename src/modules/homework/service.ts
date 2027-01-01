import "server-only";

import { randomBytes } from "node:crypto";

import { and, desc, eq, isNull } from "drizzle-orm";

import type { Db } from "@/db/client";
import * as s from "@/db/schema";

import { removeAudio } from "./audio-store";
import {
  AUDIO_MODES,
  HOMEWORK_GAMES,
  type AudioMode,
  type HomeworkGame,
  type HomeworkInput,
  type HomeworkRow,
} from "./shared";

/** A link secret no one can guess: 16 random bytes in URL-safe base64 (22 characters). */
const newToken = () => randomBytes(16).toString("base64url");

const row = (h: typeof s.homework.$inferSelect): HomeworkRow => ({
  token: h.token,
  studentName: h.studentName,
  bookPage: h.bookPage,
  game: (HOMEWORK_GAMES as readonly string[]).includes(h.game) ? (h.game as HomeworkGame) : "challenge",
  dueOn: h.dueOn,
  doneAt: h.doneAt?.toISOString() ?? null,
  createdAt: h.createdAt.toISOString(),
  audioMode: (AUDIO_MODES as readonly string[]).includes(h.audioMode) ? (h.audioMode as AudioMode) : "none",
  cardSound: h.cardSound,
  submittedAt: h.submittedAt?.toISOString() ?? null,
  review: h.review === "accepted" || h.review === "redo" ? h.review : null,
});

/** Sets a page as homework. A recorded one needs somewhere to keep the recordings (see audio-store). */
export async function createHomework(
  db: Db,
  teacherProfileId: string,
  input: Omit<HomeworkInput, "cardSound"> & { cardSound?: boolean },
) {
  const [h] = await db
    .insert(s.homework)
    .values({ ...input, teacherProfileId, token: newToken() })
    .returning();
  return row(h);
}

/** A teacher's own homework by its link's secret. */
const ownHomework = (teacherProfileId: string, token: string) =>
  and(eq(s.homework.token, token), eq(s.homework.teacherProfileId, teacherProfileId));

/** Changes a teacher's own homework; null when it is not theirs. What is played stays once it is done or recorded. */
export async function updateHomework(
  db: Db,
  teacherProfileId: string,
  token: string,
  { studentName, dueOn, game }: { studentName?: string; dueOn?: string; game?: HomeworkGame },
) {
  const where = ownHomework(teacherProfileId, token);
  const [h] = await db.select().from(s.homework).where(where);
  if (!h) return null;
  const play = game && h.audioMode === "none" && !h.doneAt ? { game, cardSound: h.cardSound && game === "challenge" } : {};
  const [out] = await db
    .update(s.homework)
    .set({ ...(studentName ? { studentName } : {}), ...(dueOn ? { dueOn } : {}), ...play, updatedAt: new Date() })
    .where(where)
    .returning();
  return out ? row(out) : null;
}

/**
 * Deletes a teacher's own homework and its recordings: false when it is not theirs, "files" (and nothing deleted)
 * when the recordings' files could not be, so none is left behind with nothing pointing at it.
 */
export async function deleteHomework(db: Db, teacherProfileId: string, token: string): Promise<boolean | "files"> {
  const where = ownHomework(teacherProfileId, token);
  const [h] = await db.select({ id: s.homework.id }).from(s.homework).where(where);
  if (!h) return false;
  const files = await db
    .select({ path: s.homeworkRecordings.path })
    .from(s.homeworkRecordings)
    .where(and(eq(s.homeworkRecordings.homeworkId, h.id), isNull(s.homeworkRecordings.deletedAt)));
  if (files.length && !(await removeAudio(files.map((f) => f.path)))) return "files";
  await db.delete(s.homework).where(where);
  return true;
}

/** Every homework a teacher set, newest first. */
export async function homeworkOf(db: Db, teacherProfileId: string) {
  const all = await db
    .select()
    .from(s.homework)
    .where(eq(s.homework.teacherProfileId, teacherProfileId))
    .orderBy(desc(s.homework.createdAt));
  return all.map(row);
}

/** Whether a name typed on a homework is this learner's name, ignoring case and extra spaces. */
export const sameLearner = (typed: string, name: string) => {
  const key = (x: string) => x.normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase();
  return key(typed) === key(name);
};

/** The homework a link opens, or null for a token that is not one. */
export async function homeworkByToken(db: Db, token: string) {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return null;
  const [h] = await db.select().from(s.homework).where(eq(s.homework.token, token));
  return h ? row(h) : null;
}

/** The name of the teacher who set the homework, shown at the top of its page. */
export async function homeworkTeacher(db: Db, token: string) {
  const [row] = await db
    .select({ name: s.profiles.displayName })
    .from(s.homework)
    .innerJoin(s.profiles, eq(s.profiles.id, s.homework.teacherProfileId))
    .where(eq(s.homework.token, token));
  return row?.name;
}

/** Marks the homework done the first time its challenge is finished; later finishes keep the first time. */
export async function markHomeworkDone(db: Db, token: string) {
  const [h] = await db
    .update(s.homework)
    .set({ doneAt: new Date() })
    .where(and(eq(s.homework.token, token), isNull(s.homework.doneAt)))
    .returning({ token: s.homework.token });
  return Boolean(h) || Boolean(await homeworkByToken(db, token));
}
