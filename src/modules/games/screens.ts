import { REWARD_GAMES } from "./rewards";

/** Word-wall games that share one board (components/screens/word-wall.tsx). */
export const WALL_GAMES = ["boxes", "curtain", "tiles", "honeycomb", "cards", "wheel"] as const;
export type WallGame = (typeof WALL_GAMES)[number];

/** The parts of the games page. */
export const GAME_TABS = ["word", "break", "move"] as const;
export type GameTab = (typeof GAME_TABS)[number];
/** Games shown in another part than their kind's: Word Search plays with the page's words, and two are played moving. */
const TAB_OF: Record<string, GameTab> = { wordsearch: "word", teacherSays: "move", chase: "move" };
export const gameTab = (g: { key: string; kind: string }): GameTab =>
  TAB_OF[g.key] ?? (g.kind === "break" ? "break" : "word");

/** Who plays, or how, in a word on the game's card (games.play.*). */
const PLAY: Record<string, string> = {
  ladder: "race",
  chase: "race",
  treasure: "prizes",
  fishing: "prizes",
  wordsearch: "alone",
  memory: "oneOrTwo",
  teacherSays: "teacher",
  xo: "two",
  connect4: "two",
  dots: "two",
  mancala: "two",
  rps: "two",
};
export const gamePlay = (key: string) => PLAY[key] ?? "read";

/** Game keys (seed/games.json) that have a screen; any other game shows as coming soon. */
export const PLAYABLE: ReadonlySet<string> = new Set([
  "ladder",
  "chase",
  "xo",
  "connect4",
  "memory",
  "dots",
  "wordsearch",
  "mancala",
  "teacherSays",
  "rps",
  ...WALL_GAMES,
  ...REWARD_GAMES,
]);
