import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, describe, expect, it, vi } from "vitest";

import type { Db } from "@/db/client";
import * as s from "@/db/schema";
import { linkedTo, newProfile } from "@/modules/progress/local";

vi.mock("server-only", () => ({}));
vi.stubEnv("AUTH_SECRET", "a-test-secret-that-is-long-enough-to-use");

const svc = await import("@/modules/classroom/service");
const {
  createHomework,
  deleteHomework,
  homeworkByToken,
  homeworkOf,
  updateHomework,
} = await import("@/modules/homework/service");
const { issueLogins } = await import("@/modules/classroom/logins");
const { keepReader, keptReaders } = await import("@/modules/progress/claim");
const { checkStudentPin, ownGroupCode } =
  await import("@/modules/auth/student-session");

const a = "00000000-0000-4000-8000-0000000000a1";
const b = "00000000-0000-4000-8000-0000000000b1";
const room = "00000000-0000-4000-8000-0000000000c1";
const device = (id: string, name: string) =>
  newProfile(id, name, { kind: "letter", value: name[0] }, "color.blue");

describe("a teacher's students: deleting them, and signing in without a class", () => {
  let db: Db;
  const own = (name: string) =>
    svc.addStudent(db, {
      classroomId: a,
      teacherId: a,
      own: true,
      displayName: name,
    });
  const names = async () =>
    (await svc.classroomStudents(db, a)).map((x) => x.name);
  beforeAll(async () => {
    db = drizzle(new PGlite(), { schema: s }) as unknown as Db;
    await migrate(db as never, { migrationsFolder: "db/migrations" });
    await db.insert(s.roles).values([{ key: "teacher" }]);
    await db.insert(s.profiles).values([
      { id: a, displayName: "A", roleKey: "teacher" },
      { id: b, displayName: "B", roleKey: "teacher" },
    ]);
    await db
      .insert(s.classrooms)
      .values({
        id: room,
        ownerTeacherId: a,
        name: "Room",
        joinCode: "ROOM01",
      });
  }, 120_000);

  it("deletes a student for good: a device that still holds them makes no second one", async () => {
    const st = await own("Gone");
    const held = linkedTo(device(st.id, "Gone"), st.id);
    expect(await keepReader(db, a, held)).not.toBeNull();
    expect(await svc.releaseStudent(db, a, st.id)).toBe(true);
    expect(await names()).not.toContain("Gone");
    expect(await keepReader(db, a, held)).toBeNull();
    expect(
      await keepReader(db, a, { ...held, id: crypto.randomUUID() }),
    ).toBeNull();
    expect(await names()).not.toContain("Gone");
    expect(await svc.releasedStudents(db, a)).toContain(st.id);
  });

  it("makes no copy of another account's reader found on a shared device", async () => {
    const [kid] = await db
      .insert(s.students)
      .values({ displayName: "Kid", deviceProfileId: "first" })
      .returning();
    const before = (await keptReaders(db, a)).length;
    expect(
      await keepReader(db, a, linkedTo(device("second-device", "Kid"), kid.id)),
    ).toBeNull();
    expect(await keptReaders(db, a)).toHaveLength(before);
  });

  it("takes a class student out of the class too, and never another teacher's", async () => {
    const st = await svc.addStudent(db, {
      classroomId: room,
      teacherId: a,
      displayName: "Pupil",
    });
    expect(await svc.releaseStudent(db, b, st.id)).toBe(false);
    expect(await svc.isMember(db, room, st.id)).toBe(true);
    expect(await svc.releaseStudent(db, a, st.id)).toBe(true);
    expect(await svc.isMember(db, room, st.id)).toBe(false);
  });

  it("lets a student in no class sign in with their card, until they are deleted", async () => {
    const st = await own("Solo");
    const [card] = await issueLogins(db, a, [st.id], false);
    // The first card always has a PIN; printing again keeps it.
    expect(card.pin).toMatch(/^\d{4}$/);
    expect((await issueLogins(db, a, [st.id], false))[0].pin).toBeNull();
    const ask = {
      joinCode: ownGroupCode(a)!,
      username: card.username,
      pin: card.pin!,
    };
    expect(ask.joinCode).toMatch(/^[A-Z2-9]{6}$/);
    expect(await checkStudentPin(db, ask)).toEqual({
      ok: true,
      studentId: st.id,
    });
    expect(await checkStudentPin(db, ask, Date.now(), false)).toMatchObject({
      ok: true,
    });
    expect(
      await checkStudentPin(db, { ...ask, joinCode: ownGroupCode(b)! }),
    ).toMatchObject({ ok: false });
    await svc.releaseStudent(db, a, st.id);
    expect(await checkStudentPin(db, ask)).toMatchObject({ ok: false });
    expect(
      (await db.select().from(s.students).where(eq(s.students.id, st.id)))[0]
        .keptByProfileId,
    ).toBeNull();
  });

  it("renames a student for good, with their homework, and no device brings the old name back", async () => {
    const st = await own("Old Name");
    const held = linkedTo(device(st.id, "Old Name"), st.id);
    const hw = await createHomework(db, a, {
      studentName: "old  name",
      bookPage: 3,
      dueOn: "2027-01-10",
      game: "challenge",
      audioMode: "none",
    });
    expect(await svc.renameStudent(db, b, st.id, "Nope")).toBe(false);
    expect(await svc.renameStudent(db, a, st.id, "New Name")).toBe(true);
    await keepReader(db, a, held);
    expect(await names()).toContain("New Name");
    expect(await names()).not.toContain("Old Name");
    expect(
      (await homeworkOf(db, a)).find((h) => h.token === hw.token)?.studentName,
    ).toBe("New Name");
  });

  it("changes and deletes a teacher's own homework only", async () => {
    const hw = await createHomework(db, a, {
      studentName: "X",
      bookPage: 3,
      dueOn: "2027-01-10",
      game: "challenge",
      audioMode: "none",
      cardSound: true,
    });
    expect(
      await updateHomework(db, b, hw.token, { dueOn: "2027-02-01" }),
    ).toBeNull();
    expect(
      await updateHomework(db, a, hw.token, {
        dueOn: "2027-02-01",
        game: "ladder",
      }),
    ).toMatchObject({
      dueOn: "2027-02-01",
      game: "ladder",
      cardSound: false,
      studentName: "X",
      token: hw.token,
    });
    expect(await deleteHomework(db, b, hw.token)).toBe(false);
    expect(await deleteHomework(db, a, hw.token)).toBe(true);
    expect(await homeworkByToken(db, hw.token)).toBeNull();
  });

  it("opens nothing with a class code while the site's classes are off", async () => {
    const st = await svc.addStudent(db, {
      classroomId: room,
      teacherId: a,
      displayName: "In",
      username: "inroom",
      pin: "4321",
    });
    const ask = { joinCode: "ROOM01", username: "inroom", pin: "4321" };
    expect(await checkStudentPin(db, ask)).toEqual({
      ok: true,
      studentId: st.id,
    });
    expect(await checkStudentPin(db, ask, Date.now(), false)).toMatchObject({
      ok: false,
    });
  });
});
