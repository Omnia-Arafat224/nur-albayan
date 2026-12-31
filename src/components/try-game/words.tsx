import book from "../../../seed/try-game.json";
import { PAINT } from "./paint";

/** Words of one page of the book, Arabic in every language: they are what is being learned. */
export const WORDS = book.words;
export const LESSON = book.lesson;

const COLOURS = [PAINT.letterRed, PAINT.blue, PAINT.tealDark];

/** A word as the book prints it: every letter in its own colour. */
export const ColouredWord = ({ word }: { word: string }) =>
  (word.match(/\p{L}\p{M}*/gu) ?? []).map((letter, i) => (
    <span key={i} style={{ color: COLOURS[i % 3] }}>
      {letter}
    </span>
  ));
