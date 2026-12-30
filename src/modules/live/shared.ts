import { z } from "zod";

/**
 * The live lesson (Live* boards): the teacher's screen says what is on every student's screen now. The state is one
 * small document only the teacher writes; the answers are rows of their own, so two students never overwrite each
 * other. Everything shown (who is ahead, how many answered) is worked out here from the two.
 */
export const ACTIVITIES = ["card", "ask", "game", "race", "page"] as const;
export type Activity = (typeof ACTIVITIES)[number];

/** The games that can be opened for the whole class: each hides the page's words, opened one at a time. */
export const LIVE_GAMES = ["wheel", "boxes", "curtain", "tiles", "honeycomb", "deck"] as const;
export type LiveGame = (typeof LIVE_GAMES)[number];

/** Limits of the race's steppers. */
export const RACE = { count: { min: 3, max: 15, step: 1 }, secs: { min: 10, max: 60, step: 5 } } as const;
/** Choices of one question. */
export const CHOICES = 4;
/** An answer sent on the last second still counts when it arrives a moment late. */
export const GRACE_MS = 1500;
/** A student whose screen has not asked for this long is shown as gone. */
export const ONLINE_MS = 25_000;
/** A teacher silent this long is away: the students see the waiting screen. */
export const AWAY_MS = 90_000;
/** A lesson nobody taught for this long is over. */
export const STALE_MS = 3 * 3_600_000;

const itemId = z.string().min(1).max(64);
const studentId = z.uuid();

const question = z.object({
  /** Its number in the lesson, going up by one: an answer names it. */
  round: z.number().int().min(1).max(5000),
  /** hear: pick the word whose recording plays; see: find the word shown. */
  kind: z.enum(["hear", "see"]),
  items: z.array(itemId).min(2).max(CHOICES),
  right: itemId,
  /** The answer is on show. */
  shown: z.boolean(),
  /** When it opened, by the server's clock (the server writes it). */
  at: z.number().int(),
  /** Milliseconds used before the clock was stopped; null while it runs. */
  held: z.number().int().min(0).nullable(),
});
export type Question = z.infer<typeof question>;

const race = z.object({
  phase: z.enum(["lobby", "question", "board", "podium"]),
  /** The racers; null: everyone in the lesson. */
  who: z.array(studentId).max(200).nullable(),
  mode: z.enum(["team", "solo"]),
  points: z.enum(["right", "speed"]),
  kinds: z.enum(["hear", "see", "mix"]),
  count: z.number().int().min(RACE.count.min).max(RACE.count.max),
  secs: z.number().int().min(RACE.secs.min).max(RACE.secs.max),
  /** Which team each racer is in (0 the palm, 1 the dove). */
  teams: z.record(studentId, z.union([z.literal(0), z.literal(1)])),
  q: question.nullable(),
  /** The questions already answered: their numbers and right words. */
  done: z.array(z.object({ round: z.number().int(), right: itemId })).max(RACE.count.max),
});
export type Race = z.infer<typeof race>;

export const liveState = z.object({
  page: z.number().int().min(1).max(200),
  activity: z.enum(ACTIVITIES),
  /** The teacher left for a moment. */
  paused: z.boolean(),
  /** Who answers now; null: everyone together. */
  turn: z.array(studentId).max(200).nullable(),
  card: z.number().int().min(0).max(500),
  /** The last grade given on a card; n goes up so each shows once. */
  mark: z.object({ n: z.number().int().min(0), ok: z.boolean() }).nullable(),
  /** The word the teacher points at on the full page. */
  at: itemId.nullable(),
  game: z
    .object({
      key: z.enum(LIVE_GAMES),
      items: z.array(itemId).max(12),
      open: z.array(itemId).max(12),
      now: itemId.nullable(),
    })
    .nullable(),
  ask: question.nullable(),
  race: race.nullable(),
  /** Number of the last question asked. */
  rounds: z.number().int().min(0).max(5000),
  /** Each student's best score in a race alone, in this lesson. */
  best: z.record(studentId, z.number().int().min(0)),
});
export type LiveState = z.infer<typeof liveState>;

export const freshState = (page: number, activity: "card" | "race" = "card"): LiveState => ({
  page,
  activity,
  paused: false,
  turn: null,
  card: 0,
  mark: null,
  at: null,
  game: null,
  ask: null,
  race: null,
  rounds: 0,
  best: {},
});

export type Answer = { round: number; studentId: string; item: string; ms: number };

/** The question open now, whichever activity it is in. */
export const openQuestion = (s: LiveState): Question | null =>
  s.activity === "ask" ? s.ask : s.activity === "race" && s.race?.phase === "question" ? s.race.q : null;

/** Whether this student may answer or play now. */
export const isTheirTurn = (s: LiveState, id: string) =>
  s.activity === "race" ? !s.race?.who || s.race.who.includes(id) : !s.turn || s.turn.includes(id);

/** How long a question has been open, its stopped time left out. */
export const elapsed = (q: Question, now: number) => q.held ?? Math.max(0, now - q.at);

/** Why an answer is not taken, or null when it is. */
export function refusal(s: LiveState, id: string, round: number, item: string, now: number) {
  const q = openQuestion(s);
  if (s.paused || !q || q.round !== round || q.shown) return "closed";
  if (!isTheirTurn(s, id)) return "turn";
  if (!q.items.includes(item)) return "item";
  if (s.activity === "race" && (q.held !== null || elapsed(q, now) > s.race!.secs * 1000 + GRACE_MS)) return "late";
  return null;
}

/** Points of one right answer: one, or up to three by how soon it came. */
export const pointsOf = (points: Race["points"], ms: number, secs: number) =>
  points === "right" ? 1 : ms <= (secs * 1000) / 3 ? 3 : ms <= (secs * 2000) / 3 ? 2 : 1;

/** Splits the racers into two even teams; those already in one stay, and a new one joins the smaller. */
export function splitTeams(ids: string[], had: Record<string, 0 | 1> = {}) {
  const teams: Record<string, 0 | 1> = {};
  const size = [0, 0];
  const put = (id: string, team: 0 | 1) => {
    teams[id] = team;
    size[team]++;
  };
  for (const id of ids) if (had[id] !== undefined) put(id, had[id]);
  for (const id of ids) if (teams[id] === undefined) put(id, size[1] < size[0] ? 1 : 0);
  return teams;
}

export type RaceBoard = {
  /** Every racer who answered or is in a team, best first. */
  rows: { id: string; points: number; gained: number }[];
  teams: { points: number; gained: number }[];
  /** Of the last question: who was right, how many answered, and the fastest right one. */
  last: { right: number; answered: number; fastest: string | null } | null;
  /** The longest run of right answers up to the last question, from three. */
  streak: { id: string; n: number } | null;
};

/** The race's score after the questions shown so far. */
export function raceBoard(r: Race, answers: Answer[]): RaceBoard {
  const total = new Map<string, number>(Object.keys(r.teams).map((id) => [id, 0]));
  const gained = new Map<string, number>();
  const runs = new Map<string, number>();
  let last: RaceBoard["last"] = null;
  r.done.forEach((d, i) => {
    const mine = answers.filter((a) => a.round === d.round);
    const right = mine.filter((a) => a.item === d.right).sort((a, b) => a.ms - b.ms);
    for (const id of runs.keys()) if (!right.some((a) => a.studentId === id)) runs.set(id, 0);
    for (const a of mine) total.set(a.studentId, total.get(a.studentId) ?? 0);
    for (const a of right) {
      const p = pointsOf(r.points, a.ms, r.secs);
      total.set(a.studentId, (total.get(a.studentId) ?? 0) + p);
      runs.set(a.studentId, (runs.get(a.studentId) ?? 0) + 1);
      if (i === r.done.length - 1) gained.set(a.studentId, p);
    }
    if (i === r.done.length - 1)
      last = { right: right.length, answered: mine.length, fastest: right[0]?.studentId ?? null };
  });
  const rows = [...total].map(([id, points]) => ({ id, points, gained: gained.get(id) ?? 0 }));
  rows.sort((a, b) => b.points - a.points);
  const teams = [0, 1].map((team) => {
    const of = rows.filter((x) => r.teams[x.id] === team);
    return { points: of.reduce((n, x) => n + x.points, 0), gained: of.reduce((n, x) => n + x.gained, 0) };
  });
  const top = [...runs].sort((a, b) => b[1] - a[1])[0];
  return { rows, teams, last, streak: top && top[1] >= 3 ? { id: top[0], n: top[1] } : null };
}

/** A state as a student may see it: the word to listen for stays out until it is on show (a word to find is shown). */
export function forStudent(s: LiveState): LiveState {
  const hide = (q: Question | null) => (q && q.kind === "hear" && !q.shown ? { ...q, right: "" } : q);
  return { ...s, ask: hide(s.ask), race: s.race && { ...s.race, q: hide(s.race.q) }, best: {} };
}

export type LivePerson = {
  id: string;
  name: string;
  avatar: { kind: string; value: string };
  colorTokenKey: string;
  online: boolean;
  /** Answered the question open now. */
  answered: boolean;
  /** What they picked: the teacher's screen only. */
  item?: string;
  stars: number;
  claps: number;
};

/** What one screen is sent. */
export type LiveView = {
  /** Changes whenever anything on the screen would. */
  tag: string;
  /** The server's clock, so every screen counts down alike. */
  now: number;
  role: "teacher" | "student";
  me: string | null;
  room: string;
  teacher: string;
  /** The teacher left for a moment, or their screen went silent. */
  away: boolean;
  state: LiveState;
  people: LivePerson[];
  /** How many picked each word: the teacher's, and everyone's once the answer is on show. */
  tally: Record<string, number> | null;
  /** This student's answer to the open question, and (in a question to all) whether it was right. */
  mine: { item: string; right: boolean | null } | null;
  board: RaceBoard | null;
  /** The recording of the word to listen for. */
  sound: string | null;
};
