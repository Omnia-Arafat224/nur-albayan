import { sql } from "drizzle-orm";
import { index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

import type { LiveState } from "@/modules/live/shared";

import { id, timestamps } from "./_columns";
import { classrooms, students } from "./people";

/**
 * A class's live lesson: what is on everyone's screen now, written by the teacher alone. Nothing here is a grade:
 * the rows go when the class opens its next one.
 */
export const liveLessons = pgTable(
  "live_lessons",
  {
    id: id(),
    classroomId: uuid("classroom_id")
      .notNull()
      .references(() => classrooms.id, { onDelete: "cascade" }),
    state: jsonb("state").$type<LiveState>().notNull(),
    /** Goes up with every change of the state. */
    version: integer("version").notNull().default(1),
    /** When the teacher's screen last asked; long silent, the students are told to wait. */
    teacherSeenAt: timestamp("teacher_seen_at", { withTimezone: true }).notNull().defaultNow(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    ...timestamps(),
  },
  // One open lesson for a class at a time.
  (t) => [
    uniqueIndex("live_lessons_open_idx")
      .on(t.classroomId)
      .where(sql`${t.endedAt} is null`),
  ],
).enableRLS();

/** Who came into the lesson, and the cheers they sent. */
export const livePeople = pgTable(
  "live_people",
  {
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => liveLessons.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    seenAt: timestamp("seen_at", { withTimezone: true }).notNull().defaultNow(),
    stars: integer("stars").notNull().default(0),
    claps: integer("claps").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.lessonId, t.studentId] })],
).enableRLS();

/** A student's answer to one question of the lesson, by the question's number in it. */
export const liveAnswers = pgTable(
  "live_answers",
  {
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => liveLessons.id, { onDelete: "cascade" }),
    round: integer("round").notNull(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    item: text("item").notNull(),
    /** How long after the question it came, by the server's clock. */
    ms: integer("ms").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.lessonId, t.round, t.studentId] }),
    index("live_answers_student_idx").on(t.studentId),
  ],
).enableRLS();
