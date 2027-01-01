import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, describe, expect, it, vi } from "vitest";

import type { Db } from "@/db/client";
import * as s from "@/db/schema";
import { CLASS_PICTURES, classPicture } from "@/modules/classroom/pictures";

vi.mock("server-only", () => ({}));

const { issueLogins } = await import("@/modules/classroom/logins");

const teacher = "00000000-0000-4000-8000-0000000000a1";
const room = "00000000-0000-4000-8000-0000000000c1";

describe("the students' login cards", () => {
  let db: Db;
  let named: string;
  let unnamed: string;
  let stranger: string;
  const pinOf = async (id: string) => (await db.select().from(s.students)).find((x) => x.id === id)!.pinHash;
  beforeAll(async () => {
    db = drizzle(new PGlite(), { schema: s }) as unknown as Db;
    await migrate(db as never, { migrationsFolder: "db/migrations" });
    await db.insert(s.roles).values([{ key: "teacher" }]);
    await db.insert(s.profiles).values([{ id: teacher, displayName: "T", roleKey: "teacher" }]);
    await db.insert(s.classrooms).values({ id: room, ownerTeacherId: teacher, name: "Room", joinCode: "ROOM01" });
    const add = async (displayName: string, username: string | null) =>
      (await db.insert(s.students).values({ displayName, username }).returning({ id: s.students.id }))[0].id;
    named = await add("Named", "named1");
    unnamed = await add("Unnamed", null);
    stranger = await add("Stranger", null);
    await db.insert(s.classroomMembers).values([named, unnamed].map((studentId) => ({ classroomId: room, studentId })));
  });

  it("keeps a username, makes a missing one once, and gives a first PIN only to whoever has none", async () => {
    const first = await issueLogins(db, room, [named, unnamed], false);
    expect(first.find((x) => x.id === named)).toMatchObject({ username: "named1" });
    const made = first.find((x) => x.id === unnamed)!;
    expect(made.username).toMatch(/^nur\d{5}$/);
    expect(made.pin).toMatch(/^\d{4}$/);
    const kept = await pinOf(unnamed);
    const again = await issueLogins(db, room, [unnamed], false);
    expect(again[0]).toMatchObject({ username: made.username, pin: null });
    expect(await pinOf(unnamed)).toBe(kept);
  });

  it("gives a new PIN only when asked, and stores it only as a hash", async () => {
    const [before, other] = [await pinOf(named), await pinOf(unnamed)];
    const [card] = await issueLogins(db, room, [named], true);
    expect(card.pin).toMatch(/^\d{4}$/);
    expect(await pinOf(named)).not.toBe(before);
    expect(await pinOf(named)).not.toContain(card.pin!);
    expect(await pinOf(unnamed)).toBe(other);
  });

  it("makes no card for a student of another class", async () => {
    expect(await issueLogins(db, room, [stranger], true)).toEqual([]);
    expect(await pinOf(stranger)).toBeNull();
  });
});

describe("a class's picture", () => {
  it("is the one picked, or always the same one for the same class", () => {
    expect(classPicture(room, "fish")).toBe("fish");
    expect(CLASS_PICTURES).toContain(classPicture(room));
    expect(classPicture(room, "gone")).toBe(classPicture(room));
  });
});
