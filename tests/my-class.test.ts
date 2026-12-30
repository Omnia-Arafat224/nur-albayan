import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, describe, expect, it, vi } from "vitest";

import type { Db } from "@/db/client";
import * as s from "@/db/schema";

vi.mock("server-only", () => ({}));

const { createHomework } = await import("@/modules/homework/service");
const { myClass } = await import("@/modules/classroom/mine");

describe("a class student's own class", () => {
  let db: Db;
  const teacher = "00000000-0000-4000-8000-000000000001";
  const other = "00000000-0000-4000-8000-000000000002";
  let room = "";
  const add = async (displayName: string) => {
    const [st] = await db.insert(s.students).values({ displayName }).returning();
    await db.insert(s.classroomMembers).values({ classroomId: room, studentId: st.id });
    return st.id;
  };
  const set = (by: string, studentName: string, bookPage: number, audioMode: "none" | "page" = "none") =>
    createHomework(db, by, { studentName, bookPage, dueOn: "2026-12-30", game: "challenge", audioMode });

  beforeAll(async () => {
    db = drizzle(new PGlite(), { schema: s }) as unknown as Db;
    await migrate(db as never, { migrationsFolder: "db/migrations" });
    await db.insert(s.roles).values([{ key: "teacher" }]);
    await db.insert(s.profiles).values([
      { id: teacher, displayName: "T", roleKey: "teacher" },
      { id: other, displayName: "O", roleKey: "teacher" },
    ]);
    const [c] = await db
      .insert(s.classrooms)
      .values({ ownerTeacherId: teacher, name: "Room", joinCode: "ROOM01" })
      .returning();
    room = c.id;
  }, 60_000);

  it("shows the student the homework set in their name by their own teacher, and no one else's", async () => {
    const lina = await add("Lina");
    await add("Omar");
    await set(teacher, " lina ", 3);
    await set(teacher, "Omar", 4);
    await set(other, "Lina", 5);
    const mine = (await myClass(db, lina))!;
    expect(mine).toMatchObject({ name: "Room", teacher: "T", page: null });
    expect(mine.homework.map((h) => h.bookPage)).toEqual([3]);
  });

  it("leaves out a recorded homework whose link has ended", async () => {
    const noor = await add("Noor");
    const h = await set(teacher, "Noor", 6, "page");
    expect((await myClass(db, noor))!.homework).toHaveLength(1);
    await db.update(s.homework).set({ createdAt: new Date("2026-01-01") }).where(eq(s.homework.token, h.token));
    expect((await myClass(db, noor))!.homework).toHaveLength(0);
  });

  it("shows neither of two students of one name the other's homework", async () => {
    const one = await add("Sara");
    await set(teacher, "Sara", 7);
    expect((await myClass(db, one))!.homework).toHaveLength(1);
    const two = await add("sara");
    expect((await myClass(db, one))!.homework).toEqual([]);
    expect((await myClass(db, two))!.homework).toEqual([]);
  });

  it("is nothing for a learner in no class, or whose class is archived", async () => {
    const [solo] = await db.insert(s.students).values({ displayName: "Solo" }).returning();
    expect(await myClass(db, solo.id)).toBeNull();
    const last = await add("Last");
    await db.update(s.classrooms).set({ archivedAt: new Date() }).where(eq(s.classrooms.id, room));
    expect(await myClass(db, last)).toBeNull();
  });
});
