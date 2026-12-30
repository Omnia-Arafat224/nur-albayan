import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, describe, expect, it, vi } from "vitest";

import type { Db } from "@/db/client";
import * as s from "@/db/schema";
import {
  type Answer,
  forStudent,
  freshState,
  type LiveState,
  type Question,
  raceBoard,
  type Race,
  refusal,
  splitTeams,
} from "@/modules/live/shared";

vi.mock("server-only", () => ({}));
vi.mock("@/modules/site/cached", () => ({ cachedLesson: async () => null }));

const { answerLive, cheerLive, endLive, liveNow, liveView, openCellLive, openLive, writeLive } =
  await import("@/modules/live/service");

const question = (more: Partial<Question> = {}): Question => ({
  round: 1,
  kind: "see",
  items: ["a", "b", "c", "d"],
  right: "a",
  shown: false,
  at: 0,
  held: null,
  ...more,
});
const race = (more: Partial<Race> = {}): Race => ({
  phase: "question",
  who: null,
  mode: "team",
  points: "right",
  kinds: "see",
  count: 5,
  secs: 15,
  teams: {},
  q: question(),
  done: [],
  ...more,
});
const ans = (round: number, studentId: string, item: string, ms = 1000): Answer => ({ round, studentId, item, ms });

describe("the rules of a live lesson", () => {
  it("takes an answer only to the open question, from whose turn it is, in time", () => {
    const ask: LiveState = { ...freshState(3), activity: "ask", ask: question(), turn: ["x"] };
    expect(refusal(ask, "x", 1, "b", 99_999)).toBeNull();
    expect(refusal(ask, "y", 1, "b", 0)).toBe("turn");
    expect(refusal(ask, "x", 2, "b", 0)).toBe("closed");
    expect(refusal(ask, "x", 1, "z", 0)).toBe("item");
    expect(refusal({ ...ask, paused: true }, "x", 1, "b", 0)).toBe("closed");
    const run: LiveState = { ...freshState(3), activity: "race", race: race({ who: ["x"] }) };
    expect(refusal(run, "x", 1, "a", 15_900)).toBeNull();
    expect(refusal(run, "x", 1, "a", 17_000)).toBe("late");
    expect(refusal(run, "y", 1, "a", 0)).toBe("turn");
    expect(refusal({ ...run, race: race({ q: question({ held: 10 }) }) }, "x", 1, "a", 20)).toBe("late");
  });

  it("splits the class into two even teams and keeps who was in one", () => {
    const teams = splitTeams(["a", "b", "c", "d", "e"]);
    expect(Object.values(teams).filter((t) => t === 0)).toHaveLength(3);
    expect(splitTeams(["a", "b", "c"], { a: 1, b: 1 })).toEqual({ a: 1, b: 1, c: 0 });
  });

  it("counts the points, the teams, the fastest and the run of right answers", () => {
    const done = [1, 2, 3].map((round) => ({ round, right: "a" }));
    const answers = [
      ans(1, "x", "a"),
      ans(2, "x", "a"),
      ans(3, "x", "a", 900),
      ans(3, "y", "a", 400),
      ans(3, "z", "b"),
    ];
    const b = raceBoard(race({ done, teams: { x: 0, y: 1, z: 1 } }), answers);
    expect(b.rows.map((r) => [r.id, r.points, r.gained])).toEqual([
      ["x", 3, 1],
      ["y", 1, 1],
      ["z", 0, 0],
    ]);
    expect(b.teams).toEqual([
      { points: 3, gained: 1 },
      { points: 1, gained: 1 },
    ]);
    expect(b.last).toEqual({ right: 2, answered: 3, fastest: "y" });
    expect(b.streak).toEqual({ id: "x", n: 3 });
    // Points by speed: the sooner the more, and a slow right answer still counts.
    const fast = raceBoard(race({ done: done.slice(0, 1), points: "speed" }), [
      ans(1, "x", "a", 2000),
      ans(1, "y", "a", 14_000),
    ]);
    expect(fast.rows.map((r) => r.points)).toEqual([3, 1]);
  });

  it("keeps the right word from the students until it is shown", () => {
    const state: LiveState = { ...freshState(3), activity: "ask", ask: question({ kind: "hear" }), race: race() };
    expect(forStudent(state).ask!.right).toBe("");
    // A word to find is the question itself, so it is sent.
    expect(forStudent(state).race!.q!.right).toBe("a");
    expect(forStudent({ ...state, ask: question({ shown: true }) }).ask!.right).toBe("a");
  });
});

describe("a class's live lesson", () => {
  let db: Db;
  let room = "";
  let lina = "";
  let omar = "";

  beforeAll(async () => {
    db = drizzle(new PGlite(), { schema: s }) as unknown as Db;
    await migrate(db as never, { migrationsFolder: "db/migrations" });
    await db.insert(s.roles).values([{ key: "teacher" }]);
    const teacher = "00000000-0000-4000-8000-000000000001";
    await db.insert(s.profiles).values({ id: teacher, displayName: "T", roleKey: "teacher" });
    const [c] = await db
      .insert(s.classrooms)
      .values({ ownerTeacherId: teacher, name: "Room", joinCode: "ROOM01" })
      .returning();
    room = c.id;
    [lina, omar] = (
      await db
        .insert(s.students)
        .values([{ displayName: "Lina" }, { displayName: "Omar" }])
        .returning()
    ).map((x) => x.id);
    await db.insert(s.classroomMembers).values([lina, omar].map((studentId) => ({ classroomId: room, studentId })));
  }, 60_000);

  it("opens once, shows who came in, and takes answers without giving the right word away", async () => {
    expect(await liveView(db, room, null)).toBeNull();
    await openLive(db, room, 7);
    await openLive(db, room, 9);
    expect(await liveNow(db, room)).toBe(true);
    // The second opening goes back into the same lesson, at its page.
    expect((await liveView(db, room, null))!.state.page).toBe(7);
    // Asked for a race, the open lesson goes to setting one up, at the same page.
    await openLive(db, room, 9, true);
    expect((await liveView(db, room, null))!.state).toMatchObject({ page: 7, activity: "race", race: null, paused: false });
    await liveView(db, room, lina);
    const seen = (await liveView(db, room, null))!;
    expect(seen.people.map((p) => [p.name, p.online])).toEqual([
      ["Lina", true],
      ["Omar", false],
    ]);
    await writeLive(db, room, { ...seen.state, activity: "ask", ask: question({ kind: "hear" }), rounds: 1 });
    expect(await answerLive(db, room, lina, 1, "b")).toBeNull();
    const hers = (await liveView(db, room, lina))!;
    expect(hers.mine).toEqual({ item: "b", right: false });
    expect(hers.state.ask!.right).toBe("");
    expect(hers.tally).toBeNull();
    expect(hers.people.every((p) => !("item" in p))).toBe(true);
    // In a question to everyone a wrong try may be followed by another.
    await answerLive(db, room, lina, 1, "a");
    expect((await liveView(db, room, null))!.tally).toEqual({ a: 1 });
  });

  it("holds a race's first answer, and stops its clock for everyone", async () => {
    const now = (await liveView(db, room, null))!.state;
    const state: LiveState = { ...now, activity: "race", rounds: 2, race: race({ q: question({ round: 2 }) }) };
    await writeLive(db, room, state);
    await answerLive(db, room, omar, 2, "a");
    await answerLive(db, room, omar, 2, "b");
    const his = (await liveView(db, room, omar))!;
    // Whether it is right waits for the answer to be shown.
    expect(his.mine).toEqual({ item: "a", right: null });
    await writeLive(db, room, { ...state, race: race({ q: question({ round: 2, held: 0 }) }) });
    expect(await answerLive(db, room, lina, 2, "a")).toBe("late");
    await writeLive(db, room, state);
    expect(await answerLive(db, room, lina, 2, "a")).toBeNull();
    await writeLive(db, room, {
      ...state,
      race: race({ phase: "board", q: question({ round: 2, shown: true }), done: [{ round: 2, right: "a" }] }),
    });
    expect((await liveView(db, room, omar))!.board!.last).toMatchObject({ right: 2, answered: 2 });
  });

  it("lets only the student whose turn it is open a game's cell, one at a time", async () => {
    const seen = (await liveView(db, room, null))!.state;
    const game = { key: "boxes" as const, items: ["a", "b"], open: [], now: null };
    await writeLive(db, room, { ...seen, activity: "game", game, turn: [lina], paused: false });
    expect(await openCellLive(db, room, omar, "a")).toBe("turn");
    expect(await openCellLive(db, room, lina, "z")).toBe("closed");
    expect(await openCellLive(db, room, lina, "a")).toBeNull();
    expect((await liveView(db, room, lina))!.state.game!.now).toBe("a");
    expect(await openCellLive(db, room, lina, "b")).toBe("closed");
  });

  it("counts cheers, and closes for everyone when the teacher ends it", async () => {
    await cheerLive(db, room, omar, "stars");
    expect((await liveView(db, room, lina))!.people.find((p) => p.id === omar)!.stars).toBe(1);
    await endLive(db, room);
    expect(await liveView(db, room, lina)).toBeNull();
    expect(await liveNow(db, room)).toBe(false);
    expect(await answerLive(db, room, lina, 2, "a")).toBe("over");
  });
});
