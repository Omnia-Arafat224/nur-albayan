import { describe, expect, it } from "vitest";
import {
  ask,
  endRace,
  fillTeams,
  holdClock,
  keepBest,
  markCard,
  markCell,
  openLobby,
  pickSome,
  raceQuestion,
  setActivity,
  setGame,
  setPage,
  showResult,
  swapTeam,
  type RaceSetup,
} from "@/modules/live/moves";
import { freshState, liveState } from "@/modules/live/shared";

const words = ["a", "b", "c", "d", "e", "f"];
const rnd = () => 0.3;
const setup: RaceSetup = { who: "all", mode: "team", points: "right", kinds: "mix", count: 5, secs: 20 };

describe("live lesson moves", () => {
  it("picks distinct words, no more than asked", () => {
    const got = pickSome(words, 4, rnd);
    expect(got).toHaveLength(4);
    expect(new Set(got).size).toBe(4);
    expect(pickSome(["a"], 4)).toEqual(["a"]);
  });

  it("asks four choices with one of them right, and counts the round", () => {
    const s = ask(freshState(12), words, "hear", rnd);
    expect(s.activity).toBe("ask");
    expect(s.ask?.items).toHaveLength(4);
    expect(s.ask?.items).toContain(s.ask?.right);
    expect(s.rounds).toBe(1);
    expect(liveState.safeParse(s).success).toBe(true);
  });

  it("keeps an open question when the teacher comes back to it, and asks anew after another page", () => {
    const asked = ask(freshState(12), words, "hear", rnd);
    const back = setActivity({ ...asked, activity: "card" }, "ask", words);
    expect(back.ask).toEqual(asked.ask);
    const other = setActivity({ ...asked, activity: "card" }, "ask", ["x", "y", "z", "w"]);
    expect(other.ask?.items.every((i) => ["x", "y", "z", "w"].includes(i))).toBe(true);
  });

  it("a new page clears what belonged to the old one", () => {
    const s = setPage({ ...ask(freshState(12), words), card: 3, mark: { n: 1, ok: true } }, 13);
    expect(s).toMatchObject({ page: 13, card: 0, mark: null, ask: null, activity: "card" });
  });

  it("counts each mark on a card so every screen shows it once", () => {
    const s = markCard(markCard(freshState(12), true), false);
    expect(s.mark).toEqual({ n: 2, ok: false });
  });

  it("opens a game cell for good only when it was read right", () => {
    const g = setGame(freshState(12), "boxes", words, rnd);
    expect(g.game?.items).toHaveLength(6);
    const open = { ...g, game: { ...g.game!, now: "a" } };
    expect(markCell(open, true).game).toMatchObject({ open: ["a"], now: null });
    expect(markCell(open, false).game).toMatchObject({ open: [], now: null });
    expect(markCell(g, true)).toBe(g);
  });

  it("splits a team race, fills latecomers into the smaller team, and swaps on a click", () => {
    const s = openLobby(freshState(12), setup, ["p", "q", "r"]);
    expect(s.race?.phase).toBe("lobby");
    expect(Object.keys(s.race!.teams).sort()).toEqual(["p", "q", "r"]);
    const late = fillTeams(s, ["p", "q", "r", "t"]);
    const sizes = [0, 1].map((k) => Object.values(late.race!.teams).filter((v) => v === k).length);
    expect(sizes.sort()).toEqual([2, 2]);
    const swapped = swapTeam(late, "p");
    expect(swapped.race!.teams.p).not.toBe(late.race!.teams.p);
  });

  it("a race for one student is always alone", () => {
    expect(openLobby(freshState(12), { ...setup, who: "one" }, ["p"]).race?.mode).toBe("solo");
  });

  it("a mix takes turns between hearing and seeing, and the board follows the question", () => {
    let s = raceQuestion(openLobby(freshState(12), setup, ["p", "q"]), words, rnd);
    expect(s.race?.q?.kind).toBe("hear");
    expect(holdClock(s).race?.q?.held).toBe(0);
    expect(holdClock(holdClock(s)).race?.q?.held).toBeNull();
    s = showResult(s);
    expect(s.race?.phase).toBe("board");
    expect(s.race?.done).toHaveLength(1);
    expect(raceQuestion(s, words, rnd).race?.q?.kind).toBe("see");
    expect(endRace(s).race?.phase).toBe("podium");
  });

  it("keeps each racer's best score after a race alone, and nothing after a team race", () => {
    const solo = openLobby(freshState(12), { ...setup, mode: "solo" }, ["p"]);
    const board = { rows: [{ id: "p", points: 3 }] } as unknown as Parameters<typeof keepBest>[1];
    expect(keepBest(solo, board).best).toEqual({ p: 3 });
    expect(keepBest({ ...solo, best: { p: 5 } }, board).best).toEqual({ p: 5 });
    const team = openLobby(freshState(12), setup, ["p"]);
    expect(keepBest(team, board)).toBe(team);
  });
});
