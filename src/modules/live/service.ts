import "server-only";

import { and, eq, inArray, isNull, lt, ne, sql } from "drizzle-orm";

import type { Db } from "@/db/client";
import * as s from "@/db/schema";
import { initialOf } from "@/lib/initial";
import { cardAudioFor } from "@/modules/content/card-audio";

import {
  type Answer,
  AWAY_MS,
  elapsed,
  forStudent,
  isTheirTurn,
  freshState,
  type LivePerson,
  type LiveState,
  type LiveView,
  ONLINE_MS,
  openQuestion,
  raceBoard,
  refusal,
  STALE_MS,
} from "./shared";

/**
 * Every screen in a lesson asks every second or two, so what they all share is read from the database at most once
 * in this time on each server, however many are asking. A change made here is seen at once.
 */
const KEEP_MS = 700;
/** The class's names and pictures hardly change during a lesson. */
const ROSTER_MS = 30_000;
/** How often a screen's presence is written down. */
const SEEN_MS = 8_000;

type Room = Awaited<ReturnType<typeof readRoom>>;
const rooms = new Map<string, { at: number; ask: Promise<Room> }>();
const rosters = new Map<string, { at: number; ask: Promise<Roster> }>();
const seen = new Map<string, number>();

function keep<T>(store: Map<string, { at: number; ask: Promise<T> }>, key: string, ms: number, read: () => Promise<T>) {
  const had = store.get(key);
  if (had && Date.now() - had.at < ms) return had.ask;
  const ask = read();
  store.set(key, { at: Date.now(), ask });
  // A failed read is not kept; what is old goes, so the memory stays small.
  ask.catch(() => store.get(key)?.ask === ask && store.delete(key));
  if (store.size > 500) for (const [k, v] of store) if (Date.now() - v.at > 60_000) store.delete(k);
  return ask;
}
const forget = (classroomId: string) => rooms.delete(classroomId);

type Roster = Omit<LivePerson, "online" | "answered" | "stars" | "claps">[];

async function readRoster(db: Db, classroomId: string): Promise<Roster> {
  const rows = await db
    .select({ st: s.students, av: s.avatars, col: s.avatarColors })
    .from(s.classroomMembers)
    .innerJoin(s.students, eq(s.students.id, s.classroomMembers.studentId))
    .leftJoin(s.avatars, eq(s.avatars.id, s.students.avatarId))
    .leftJoin(s.avatarColors, eq(s.avatarColors.id, s.students.avatarColorId))
    .where(eq(s.classroomMembers.classroomId, classroomId))
    .orderBy(s.students.displayName);
  return rows.map(({ st, av, col }) => {
    const own = av && av.kind !== "letter" && !st.useFirstLetter;
    return {
      id: st.id,
      name: st.displayName,
      avatar: own ? { kind: av.kind, value: av.value ?? "" } : { kind: "letter", value: initialOf(st.displayName) },
      colorTokenKey: col?.tokenKey ?? "color.blue",
    };
  });
}

const openOf = (classroomId: string) => and(eq(s.liveLessons.classroomId, classroomId), isNull(s.liveLessons.endedAt));

async function readRoom(db: Db, classroomId: string) {
  const [row] = await db
    .select({ live: s.liveLessons, room: s.classrooms.name, teacher: s.profiles.displayName })
    .from(s.liveLessons)
    .innerJoin(s.classrooms, eq(s.classrooms.id, s.liveLessons.classroomId))
    .innerJoin(s.profiles, eq(s.profiles.id, s.classrooms.ownerTeacherId))
    .where(openOf(classroomId));
  if (!row || Date.now() - row.live.teacherSeenAt.getTime() > STALE_MS) return null;
  const { state } = row.live;
  const rounds = [
    ...(state.activity === "ask" && state.ask ? [state.ask.round] : []),
    ...(state.activity === "race" && state.race ? state.race.done.map((d) => d.round) : []),
    ...(state.activity === "race" && state.race?.q ? [state.race.q.round] : []),
  ];
  const [people, answers] = await Promise.all([
    db.select().from(s.livePeople).where(eq(s.livePeople.lessonId, row.live.id)),
    rounds.length
      ? db
          .select()
          .from(s.liveAnswers)
          .where(and(eq(s.liveAnswers.lessonId, row.live.id), inArray(s.liveAnswers.round, rounds)))
      : Promise.resolve([]),
  ]);
  return { ...row, people, answers: answers as Answer[] };
}

/** Whether the class has a lesson going on, for the student's home. */
export async function liveNow(db: Db, classroomId: string) {
  const [row] = await db.select({ seen: s.liveLessons.teacherSeenAt }).from(s.liveLessons).where(openOf(classroomId));
  return Boolean(row && Date.now() - row.seen.getTime() < STALE_MS);
}

/** Opens the class's lesson at `page`, or goes back into the one already open. */
export async function openLive(db: Db, classroomId: string, page: number, race = false) {
  const now = new Date();
  // Finished lessons, and one left open long ago, go: nothing in them is a record of the students' reading.
  await db
    .update(s.liveLessons)
    .set({ endedAt: now })
    .where(and(openOf(classroomId), lt(s.liveLessons.teacherSeenAt, new Date(now.getTime() - STALE_MS))));
  await db
    .delete(s.liveLessons)
    .where(and(eq(s.liveLessons.classroomId, classroomId), sql`${s.liveLessons.endedAt} is not null`));
  // Two presses at once open one lesson: the second insert meets the first's row.
  const made = await db
    .insert(s.liveLessons)
    .values({ classroomId, state: freshState(page, race ? "race" : "card") })
    .onConflictDoNothing()
    .returning({ id: s.liveLessons.id });
  if (!made.length)
    await db
      .update(s.liveLessons)
      .set({
        teacherSeenAt: now,
        version: sql`${s.liveLessons.version} + 1`,
        // Asked for a race in a lesson already open: it goes to setting one up, unless a race is on now.
        state: race
          ? sql`${s.liveLessons.state} || case when ${s.liveLessons.state}->>'activity' = 'race' then '{"paused":false}'::jsonb else '{"paused":false,"activity":"race","race":null}'::jsonb end`
          : sql`jsonb_set(${s.liveLessons.state}, '{paused}', 'false')`,
      })
      .where(openOf(classroomId));
  forget(classroomId);
}

/** Ends the lesson: the students' screens go back to their class. */
export async function endLive(db: Db, classroomId: string) {
  await db.update(s.liveLessons).set({ endedAt: new Date() }).where(openOf(classroomId));
  forget(classroomId);
}

/**
 * The teacher's change. The server sets the clock of a question it has not seen, and moves it on when a stopped one
 * goes on, so the countdown is the same on every screen. Returns false when the lesson is over.
 */
export async function writeLive(db: Db, classroomId: string, next: LiveState) {
  const [row] = await db
    .select({ id: s.liveLessons.id, state: s.liveLessons.state })
    .from(s.liveLessons)
    .where(openOf(classroomId));
  if (!row) return false;
  const now = Date.now();
  const clock = (q: LiveState["ask"]) => {
    if (!q) return q;
    const old = [row.state.ask, row.state.race?.q].find((x) => x?.round === q.round);
    if (!old) return { ...q, at: now, held: null };
    // Stopped: keep the time used. Going on: as if it had opened that long ago.
    if (q.held !== null) return { ...q, at: old.at, held: old.held ?? elapsed(old, now) };
    return { ...q, at: old.held === null ? old.at : now - old.held };
  };
  const state = { ...next, ask: clock(next.ask), race: next.race && { ...next.race, q: clock(next.race.q) } };
  await db
    .update(s.liveLessons)
    .set({ state, version: sql`${s.liveLessons.version} + 1`, teacherSeenAt: new Date(now) })
    .where(eq(s.liveLessons.id, row.id));
  forget(classroomId);
  return true;
}

/** Notes that this screen is here, at most every few seconds. */
async function present(db: Db, lessonId: string, studentId: string | null, classroomId: string) {
  const key = `${lessonId}:${studentId ?? ""}`;
  if (Date.now() - (seen.get(key) ?? 0) < SEEN_MS) return;
  if (seen.size > 5000) seen.clear();
  const first = !seen.has(key);
  seen.set(key, Date.now());
  const now = new Date();
  if (!studentId) await db.update(s.liveLessons).set({ teacherSeenAt: now }).where(eq(s.liveLessons.id, lessonId));
  else
    await db
      .insert(s.livePeople)
      .values({ lessonId, studentId, seenAt: now })
      .onConflictDoUpdate({ target: [s.livePeople.lessonId, s.livePeople.studentId], set: { seenAt: now } });
  if (first) forget(classroomId);
}

/** What this screen shows now; null when the class has no lesson open. `studentId` null: the teacher. */
export async function liveView(db: Db, classroomId: string, studentId: string | null): Promise<LiveView | null> {
  const read = () => keep(rooms, classroomId, KEEP_MS, () => readRoom(db, classroomId));
  let got = await read();
  if (!got) return null;
  await present(db, got.live.id, studentId, classroomId);
  got = await read();
  if (!got) return null;
  const roster = await keep(rosters, classroomId, ROSTER_MS, () => readRoster(db, classroomId));
  const now = Date.now();
  const { state } = got.live;
  const q = openQuestion(state) ?? (state.activity === "race" ? (state.race?.q ?? null) : null);
  const answers = q ? got.answers.filter((a) => a.round === q.round) : [];
  const by = new Map(answers.map((a) => [a.studentId, a.item]));
  const here = new Map(got.people.map((p) => [p.studentId, p]));
  const people = roster.map((p) => {
    const row = here.get(p.id);
    return {
      ...p,
      online: Boolean(row && now - row.seenAt.getTime() < ONLINE_MS),
      answered: by.has(p.id),
      ...(studentId ? {} : { item: by.get(p.id) }),
      stars: row?.stars ?? 0,
      claps: row?.claps ?? 0,
    };
  });
  const tally: Record<string, number> = {};
  for (const a of answers) tally[a.item] = (tally[a.item] ?? 0) + 1;
  const mine = studentId ? by.get(studentId) : undefined;
  // Loaded only here: most of what uses this module never plays a recording.
  const lesson =
    q?.kind === "hear" ? await (await import("@/modules/site/cached")).cachedLesson(state.page, "ar") : null;
  const away = state.paused || now - got.live.teacherSeenAt.getTime() > AWAY_MS;
  const view: Omit<LiveView, "tag" | "now"> = {
    role: studentId ? "student" : "teacher",
    me: studentId,
    room: got.room,
    teacher: got.teacher,
    away,
    state: studentId ? forStudent(state) : state,
    people,
    tally: !studentId || q?.shown ? tally : null,
    mine: mine ? { item: mine, right: state.activity === "ask" || q?.shown ? mine === q?.right : null } : null,
    board: state.activity === "race" && state.race ? raceBoard(state.race, got.answers) : null,
    sound: lesson && q ? (cardAudioFor(lesson)[q.right] ?? null) : null,
  };
  const tag = [
    got.live.id.slice(0, 8),
    got.live.version,
    got.answers.length,
    mine ?? "",
    away ? "a" : "",
    people.map((p) => (p.online ? 1 : 0)).join(""),
    people.reduce((n, p) => n + p.stars + p.claps, 0),
    // An answer to everyone's question can be changed, which moves the counts and not their number.
    state.activity === "ask" ? Object.entries(tally).flat().join(",") : "",
  ].join("|");
  return { ...view, tag, now };
}

/** A student's answer. In a race the first stands; in a question to all they may try again until it is shown. */
export async function answerLive(db: Db, classroomId: string, studentId: string, round: number, item: string) {
  const [row] = await db
    .select({ id: s.liveLessons.id, state: s.liveLessons.state })
    .from(s.liveLessons)
    .where(openOf(classroomId));
  if (!row) return "over" as const;
  const now = Date.now();
  const no = refusal(row.state, studentId, round, item, now);
  if (no) return no;
  const ms = Math.round(elapsed(openQuestion(row.state)!, now));
  const put = db.insert(s.liveAnswers).values({ lessonId: row.id, round, studentId, item, ms });
  if (row.state.activity === "race") await put.onConflictDoNothing();
  else
    await put.onConflictDoUpdate({
      target: [s.liveAnswers.lessonId, s.liveAnswers.round, s.liveAnswers.studentId],
      set: { item, ms },
      setWhere: ne(s.liveAnswers.item, item),
    });
  forget(classroomId);
  return null;
}

/** A star or clapping hands for a classmate, seen floating on every screen. */
export async function cheerLive(db: Db, classroomId: string, studentId: string, cheer: "stars" | "claps") {
  const lesson = db.select({ id: s.liveLessons.id }).from(s.liveLessons).where(openOf(classroomId));
  await db
    .update(s.livePeople)
    .set({ [cheer]: sql`${s.livePeople[cheer]} + 1` })
    .where(and(eq(s.livePeople.studentId, studentId), inArray(s.livePeople.lessonId, lesson)));
  forget(classroomId);
}

/**
 * A student whose turn it is opens a cell of the game (a box, a curtain, a card off the pile): its word shows on
 * every screen, and the teacher hears it read and marks it. Nothing opens while another word is showing.
 */
export async function openCellLive(db: Db, classroomId: string, studentId: string, item: string) {
  const [row] = await db
    .select({ id: s.liveLessons.id, state: s.liveLessons.state })
    .from(s.liveLessons)
    .where(openOf(classroomId));
  if (!row) return "over" as const;
  const { state } = row;
  const game = state.activity === "game" ? state.game : null;
  if (state.paused || !game || game.now || !game.items.includes(item) || game.open.includes(item)) return "closed";
  if (!isTheirTurn(state, studentId)) return "turn";
  await db
    .update(s.liveLessons)
    .set({ state: { ...state, game: { ...game, now: item } }, version: sql`${s.liveLessons.version} + 1` })
    .where(eq(s.liveLessons.id, row.id));
  forget(classroomId);
  return null;
}
