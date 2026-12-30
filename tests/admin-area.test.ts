import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const s = await import("@/db/schema");
const { platformOverview } = await import("@/modules/admin/service");
const { listIssues, newIssueCount, replyToIssue, setIssueStatus } = await import("@/modules/issues/service");
const { listPeople } = await import("@/modules/people/service");
const { myNotices } = await import("@/modules/teachers/service");
const { ADMIN_TABS, adminTabOf } = await import("@/components/staff/settings-tabs");
const { GROUP_ORDER } = await import("@/components/staff/setting-control");
type Db = import("@/db/client").Db;

const DAY = 86_400_000;
const id = () => crypto.randomUUID();

describe("the admin's area", () => {
  let db: Db;
  const [admin, teacher, parent] = [id(), id(), id()];
  const [a, b] = [id(), id()];
  const reports = { teacher: id(), parent: id(), visitor: id() };

  beforeAll(async () => {
    db = drizzle(new PGlite(), { schema: s }) as unknown as Db;
    await migrate(db as never, { migrationsFolder: "db/migrations" });
    await db.insert(s.roles).values([{ key: "admin" }, { key: "teacher" }, { key: "parent" }]);
    await db.insert(s.profiles).values([
      { id: admin, displayName: "Admin", roleKey: "admin" },
      { id: teacher, displayName: "Teacher", roleKey: "teacher" },
      { id: parent, displayName: "Parent", roleKey: "parent" },
    ]);
    await db.insert(s.students).values([
      { id: a, displayName: "A" },
      { id: b, displayName: "B" },
    ]);
    const report = { kind: "text" as const, pageUrl: "/ar/read", context: {}, senderKey: "k" };
    await db.insert(s.issueReports).values([
      { ...report, id: reports.teacher, reporterProfileId: teacher },
      { ...report, id: reports.parent, reporterProfileId: parent },
      { ...report, id: reports.visitor },
    ]);
  }, 60_000);

  it("answers a report on the dashboard of the teacher who sent it, and only there", async () => {
    const can = Object.fromEntries((await listIssues(db)).map((r) => [r.id, r.canReply]));
    expect(can).toEqual({ [reports.teacher]: true, [reports.parent]: false, [reports.visitor]: false });
    expect(await replyToIssue(db, reports.teacher, admin, "Fixed, thank you")).toBe(true);
    const [notice] = await myNotices(db, teacher, "ar");
    expect(notice.body).toBe("Fixed, thank you");
    expect(await replyToIssue(db, reports.parent, admin, "Hello")).toBe(false);
    expect(await replyToIssue(db, reports.visitor, admin, "Hello")).toBe(false);
  });

  it("counts the reports nobody has looked at", async () => {
    expect(await newIssueCount(db)).toBe(3);
    await setIssueStatus(db, reports.teacher, "done");
    expect(await newIssueCount(db)).toBe(2);
    expect((await listIssues(db, "new")).map((r) => r.id)).not.toContain(reports.teacher);
  });

  it("compares the readers of a period with the period before", async () => {
    const at = (days: number) => new Date(Date.now() - days * DAY);
    const [book] = await db.insert(s.books).values({ slug: "b" }).returning();
    const [stage] = await db.insert(s.stages).values({ bookId: book.id, position: 1 }).returning();
    const [unit] = await db.insert(s.units).values({ stageId: stage.id, position: 1 }).returning();
    const [lesson] = await db
      .insert(s.lessons)
      .values({ unitId: unit.id, slug: "l", bookPage: 1, position: 1 })
      .returning();
    const [profile] = await db.insert(s.scoringProfiles).values({ slug: "p", version: 1, rules: {} }).returning();
    const read = (studentId: string, days: number) => ({
      studentId,
      lessonId: lesson.id,
      scoringProfileId: profile.id,
      settingsSnapshot: {},
      clientSessionId: id(),
      startedAt: at(days),
      finishedAt: at(days),
    });
    await db.insert(s.sessions).values([read(a, 1), read(a, 2), read(a, 9), read(b, 10), read(b, 40)]);
    const seen = await platformOverview(db, 7);
    expect([seen.activeLearners, seen.activeBefore]).toEqual([1, 2]);
  });

  it("lists a teacher's students once each, leaving closed classes out, and their last day", async () => {
    const [open, second, closed] = [id(), id(), id()];
    await db.insert(s.classrooms).values([
      { id: open, name: "1", joinCode: "ROOM01", ownerTeacherId: teacher },
      { id: second, name: "2", joinCode: "ROOM02", ownerTeacherId: teacher },
      { id: closed, name: "3", joinCode: "ROOM03", ownerTeacherId: teacher, archivedAt: new Date() },
    ]);
    await db.insert(s.classroomMembers).values([
      { classroomId: open, studentId: a },
      { classroomId: second, studentId: a },
      { classroomId: closed, studentId: b },
    ]);
    await db.insert(s.teacherDays).values([
      { profileId: teacher, day: "2026-01-02" },
      { profileId: teacher, day: "2026-01-05" },
    ]);
    const { people } = await listPeople(db, "ar");
    expect(people.find((p) => p.id === teacher)).toMatchObject({
      classrooms: 2,
      students: 1,
      lastActive: "2026-01-05",
    });
    expect(people.find((p) => p.id === parent)).toMatchObject({ classrooms: 0, students: 0, lastActive: null });
    await db.update(s.profiles).set({ status: "disabled" }).where(eq(s.profiles.id, teacher));
    expect((await listIssues(db)).find((r) => r.id === reports.teacher)!.canReply).toBe(false);
  });

  it("puts every group of settings under a tab", () => {
    for (const g of GROUP_ORDER) expect(ADMIN_TABS).toContain(adminTabOf(g));
  });
});
