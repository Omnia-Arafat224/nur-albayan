import {
  CHOICES,
  type Activity,
  type LiveGame,
  type LiveState,
  type Question,
  type Race,
  type RaceBoard,
  splitTeams,
} from "./shared";

/**
 * The teacher's moves in a live lesson: each takes the state and gives the next one, which their screen then sends
 * whole. `words` are the ids of the page's words that can be read and marked. `rnd` stands in for chance in tests.
 */
type Rnd = () => number;

export function pickSome<T>(list: T[], n: number, rnd: Rnd = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

/** A new question on the page's words: four to choose from, one of them right. */
export function newQuestion(s: LiveState, words: string[], kind: Question["kind"], rnd: Rnd = Math.random): Question {
  const items = pickSome(words, CHOICES, rnd);
  return {
    round: s.rounds + 1,
    kind,
    items,
    right: items[Math.floor(rnd() * items.length)],
    shown: false,
    at: 0,
    held: null,
  };
}

/** A question to everyone (or to whoever has the turn). */
export function ask(s: LiveState, words: string[], kind: Question["kind"] = "hear", rnd?: Rnd): LiveState {
  const q = newQuestion(s, words, kind, rnd);
  return { ...s, activity: "ask", ask: q, rounds: q.round };
}

/** Another activity for the whole class. A question is asked at once; a race starts at its setup. */
export function setActivity(s: LiveState, activity: Activity, words: string[]): LiveState {
  if (activity === s.activity) return s;
  if (activity === "ask") return s.ask && s.ask.items.every((i) => words.includes(i)) && !s.ask.shown
    ? { ...s, activity }
    : ask(s, words);
  if (activity === "race") return { ...s, activity, race: null };
  if (activity === "game") return { ...s, activity, game: null };
  return { ...s, activity };
}

/** The game the teacher picked, on up to twelve of the page's words. */
export const setGame = (s: LiveState, key: LiveGame, words: string[], rnd?: Rnd): LiveState => ({
  ...s,
  game: { key, items: pickSome(words, 12, rnd), open: [], now: null },
});

/** The teacher marks the word open in the game: read right, it stays open; else it closes for another try. */
export function markCell(s: LiveState, ok: boolean): LiveState {
  const g = s.game;
  if (!g?.now) return s;
  return { ...s, game: { ...g, open: ok ? [...g.open, g.now] : g.open, now: null } };
}

/** Another page: what was on the screen belonged to the old one. */
export const setPage = (s: LiveState, page: number): LiveState => ({
  ...s,
  page,
  card: 0,
  mark: null,
  at: null,
  ask: null,
  game: null,
  race: s.activity === "race" ? null : s.race,
  activity: s.activity === "ask" ? "card" : s.activity,
});

/** A grade on the card in front of the class: shown once on every screen. */
export const markCard = (s: LiveState, ok: boolean): LiveState => ({
  ...s,
  mark: { n: (s.mark?.n ?? 0) + 1, ok },
});

export type RaceSetup = Pick<Race, "mode" | "points" | "kinds" | "count" | "secs"> & {
  who: "all" | "group" | "one";
};

/** A race alone ends: each racer's score goes into their best of the lesson, which the next race shows them. */
export function keepBest(s: LiveState, board: RaceBoard | null): LiveState {
  if (!board || s.race?.mode !== "solo") return s;
  const best = { ...s.best };
  for (const r of board.rows) best[r.id] = Math.max(best[r.id] ?? 0, r.points);
  return { ...s, best };
}

/**
 * The waiting room of a race set up on the teacher's screen. `racers`: everyone in the lesson online, or the group
 * or the one student picked.
 */
export function openLobby(s: LiveState, setup: RaceSetup, racers: string[]): LiveState {
  const mode = setup.who === "one" ? "solo" : setup.mode;
  return {
    ...s,
    activity: "race",
    race: {
      phase: "lobby",
      who: setup.who === "all" ? null : racers,
      mode,
      points: setup.points,
      kinds: setup.kinds,
      count: setup.count,
      secs: setup.secs,
      teams: mode === "team" ? splitTeams(racers, s.race?.teams) : {},
      q: null,
      done: [],
    },
  };
}

/** Those online who joined after the room opened go into the smaller team. */
export function fillTeams(s: LiveState, racers: string[]): LiveState {
  const r = s.race;
  if (!r || r.mode !== "team" || racers.every((id) => r.teams[id] !== undefined)) return s;
  return { ...s, race: { ...r, teams: splitTeams([...Object.keys(r.teams), ...racers], r.teams) } };
}

export function swapTeam(s: LiveState, id: string): LiveState {
  const r = s.race;
  if (!r || r.teams[id] === undefined) return s;
  return { ...s, race: { ...r, teams: { ...r.teams, [id]: r.teams[id] === 0 ? 1 : 0 } } };
}

/** The race's next question; a mix takes turns between hearing and seeing. */
export function raceQuestion(s: LiveState, words: string[], rnd?: Rnd): LiveState {
  const r = s.race;
  if (!r) return s;
  const kind = r.kinds === "mix" ? (r.done.length % 2 ? "see" : "hear") : r.kinds;
  const q = newQuestion(s, words, kind, rnd);
  return { ...s, rounds: q.round, race: { ...r, phase: "question", q } };
}

/** Stops the clock, or starts it again (the server keeps the time used). */
export function holdClock(s: LiveState): LiveState {
  const r = s.race;
  if (!r?.q) return s;
  return { ...s, race: { ...r, q: { ...r.q, held: r.q.held === null ? 0 : null } } };
}

/** The answer on show and the score after it. */
export function showResult(s: LiveState): LiveState {
  const r = s.race;
  if (!r?.q || r.phase !== "question") return s;
  return {
    ...s,
    race: { ...r, phase: "board", q: { ...r.q, shown: true }, done: [...r.done, { round: r.q.round, right: r.q.right }] },
  };
}

export const endRace = (s: LiveState): LiveState => (s.race ? { ...s, race: { ...s.race, phase: "podium" } } : s);
