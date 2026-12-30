import { PGlite } from "@electric-sql/pglite";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, describe, expect, it, vi } from "vitest";

import type { Db } from "@/db/client";
import * as s from "@/db/schema";

vi.mock("server-only", () => ({}));

const { hashPin } = await import("@/modules/classroom/service");
const { linkChild, linkedChildren, unlinkChild } = await import("@/modules/classroom/children");
const { keepReader, keptReaders } = await import("@/modules/progress/claim");
const { ensureAccount } = await import("@/modules/auth/account");

const teacher = "00000000-0000-4000-8000-0000000000a1";
const parent = "00000000-0000-4000-8000-0000000000b1";
const other = "00000000-0000-4000-8000-0000000000b2";
const room = "00000000-0000-4000-8000-0000000000c1";
const card = { joinCode: "ROOM01", username: "kid", pin: "4321" };

describe("a parent linked to their child in a class", () => {
  let db: Db;
  let kid: string;
  beforeAll(async () => {
    db = drizzle(new PGlite(), { schema: s }) as unknown as Db;
    await migrate(db as never, { migrationsFolder: "db/migrations" });
    await db.insert(s.locales).values({ code: "ar", name: "AR", dir: "rtl", numberingSystem: "arab" });
    await db.insert(s.roles).values([{ key: "teacher" }, { key: "parent" }]);
    await db.insert(s.profiles).values([
      { id: teacher, displayName: "T", roleKey: "teacher" },
      { id: parent, displayName: "P", roleKey: "parent" },
      { id: other, displayName: "O", roleKey: "parent" },
    ]);
    await db.insert(s.classrooms).values({ id: room, ownerTeacherId: teacher, name: "Room", joinCode: card.joinCode });
    [{ id: kid }] = await db
      .insert(s.students)
      .values({ displayName: "Kid", username: card.username, pinHash: hashPin(card.pin) })
      .returning({ id: s.students.id });
    await db.insert(s.classroomMembers).values({ classroomId: room, studentId: kid });
  }, 120_000);

  it("links nobody on a wrong PIN, and the child on the right one, once", async () => {
    expect((await linkChild(db, parent, { ...card, pin: "0000" })).ok).toBe(false);
    expect(await linkedChildren(db, parent)).toEqual([]);
    expect(await linkChild(db, parent, card)).toMatchObject({ ok: true, studentId: kid });
    expect(await linkChild(db, parent, card)).toMatchObject({ ok: true });
    expect((await linkedChildren(db, parent)).map((c) => c.name)).toEqual(["Kid"]);
  });

  it("brings the child to the parent's devices, and keeps the class's name", async () => {
    const [kept] = await keptReaders(db, parent);
    expect(kept.studentId).toBe(kid);
    const saved = await keepReader(db, parent, { ...kept.profile, name: "Renamed" });
    expect(saved?.studentId).toBe(kid);
    const [row] = await db.select().from(s.students).where(eq(s.students.id, kid));
    expect(row).toMatchObject({ displayName: "Kid", keptByProfileId: null });
  });

  it("shows the child to no other account", async () => {
    const [kept] = await keptReaders(db, parent);
    expect(await keptReaders(db, other)).toEqual([]);
    expect((await keepReader(db, other, kept.profile))?.studentId).not.toBe(kid);
    await unlinkChild(db, other, kid);
    expect(await linkedChildren(db, parent)).toHaveLength(1);
  });

  it("takes the link away and leaves the child in the class", async () => {
    await unlinkChild(db, parent, kid);
    expect(await keptReaders(db, parent)).toEqual([]);
    const member = and(eq(s.classroomMembers.classroomId, room), eq(s.classroomMembers.studentId, kid));
    expect(await db.select().from(s.classroomMembers).where(member)).toHaveLength(1);
  });

  it("makes a parent's account only by the parent's door, and never another role asked for", async () => {
    const user = (id: string) => ({
      id,
      email: `${id}@example.com`,
      email_confirmed_at: "2026-01-01",
      user_metadata: {},
    });
    const role = async (id: string, as?: string) => (await ensureAccount(db, user(id) as never, "ar", as))?.roleKey;
    expect(await role("00000000-0000-4000-8000-0000000000d1", "parent")).toBe("parent");
    expect(await role("00000000-0000-4000-8000-0000000000d2", "admin")).toBe("teacher");
    expect(await role("00000000-0000-4000-8000-0000000000d1", "student")).toBe("parent");
  });
});

it("gives an existing database the parent's role, and an empty one nothing to clash with the seed", async () => {
  const db = drizzle(new PGlite(), { schema: s }) as unknown as Db;
  await migrate(db as never, { migrationsFolder: "db/migrations" });
  expect(await db.select().from(s.roles)).toEqual([]);
}, 120_000);
