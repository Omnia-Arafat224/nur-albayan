import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, describe, expect, it, vi } from "vitest";

import type { Db } from "@/db/client";
import * as s from "@/db/schema";

vi.mock("server-only", () => ({}));

const { quietStudents } = await import("@/modules/classroom/quiet");

const now = new Date("2026-12-31T12:00:00Z");
const ago = (days: number) => new Date(now.getTime() - days * 86_400_000);
const [teacher, other, solo] = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()];

describe("students who have not read for a week", () => {
  let db: Db;
  let roomA: string;
  beforeAll(async () => {
    db = drizzle(new PGlite(), { schema: s }) as unknown as Db;
    await migrate(db as never, { migrationsFolder: "db/migrations" });
    await db.insert(s.roles).values([{ key: "teacher" }]);
    await db.insert(s.profiles).values(
      [teacher, other, solo].map((id, i) => ({ id, displayName: `T${i}`, roleKey: "teacher" })),
    );
    const [book] = await db.insert(s.books).values({ slug: "b" }).returning();
    const [stage] = await db.insert(s.stages).values({ bookId: book.id, position: 1 }).returning();
    const [unit] = await db.insert(s.units).values({ stageId: stage.id, position: 1 }).returning();
    const [{ id: lessonId }] = await db
      .insert(s.lessons)
      .values({ unitId: unit.id, slug: "l", bookPage: 1, position: 1 })
      .returning();
    const rooms = await db
      .insert(s.classrooms)
      .values([
        { ownerTeacherId: teacher, name: "A", joinCode: "ROOMAA" },
        { ownerTeacherId: teacher, name: "Closed", joinCode: "ROOMCC", archivedAt: ago(1) },
        { ownerTeacherId: other, name: "B", joinCode: "ROOMBB" },
      ])
      .returning({ id: s.classrooms.id });
    roomA = rooms[0].id;
    const add = async (name: string, days: number | null, classroomId: string | null) => {
      const [st] = await db
        .insert(s.students)
        .values({ displayName: name, keptByProfileId: classroomId ? null : solo })
        .returning({ id: s.students.id });
      if (classroomId) await db.insert(s.classroomMembers).values({ classroomId, studentId: st.id });
      if (days !== null) await db.insert(s.lessonRecords).values({ studentId: st.id, lessonId, lastStudiedAt: ago(days) });
    };
    await add("Reads", 6.9, roomA);
    await add("Ten", 10, roomA);
    await add("Seven", 7, roomA);
    await add("Never", null, roomA);
    await add("Gone", 30, roomA);
    await add("Closed class", 10, rooms[1].id);
    await add("Another teacher's", 10, rooms[2].id);
    await add("Kept", 8, null);
  }, 60_000);

  it("names those who paused in the teacher's open classes, the latest first", async () => {
    const [group, ...rest] = await quietStudents(db, teacher, now);
    expect(rest).toEqual([]);
    expect(group.classroom).toEqual({ id: roomA, name: "A" });
    expect(group.students.map((x) => x.name)).toEqual(["Seven", "Ten"]);
    expect(group.at).toBe(now.toISOString());
  });

  it("looks at the readers kept in the account when the teacher has no classes", async () => {
    const groups = await quietStudents(db, solo, now);
    expect(groups).toMatchObject([{ classroom: { id: solo, name: "" }, students: [{ name: "Kept" }] }]);
  });

  it("is empty for a teacher nobody has paused for", async () => {
    expect(await quietStudents(db, crypto.randomUUID(), now)).toEqual([]);
  });
});
