/**
 * Cuts text a teacher writes on the screen into its spoken syllables, so they can take turns in two colours as on the
 * book's pages. A letter with a short vowel, tanween or a shadda opens a syllable; a letter with a sukun or with no
 * mark (a long vowel, the lam of "al") stays with the one before it. Each word starts again from the first colour.
 */
const LETTER = /[\u0621-\u064A\u066E-\u06D3\u06FA-\u06FF]/;
const MARK = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08F0-\u08FF]/;
const VOWEL = /[\u064B-\u0651\u0656\u0657\u08F0-\u08F2]/;
const TATWEEL = "\u0640";
/** Letters that never join the one after them. */
const ENDS = /[\u0621-\u0625\u0627\u0629\u062F-\u0632\u0648\u0649\u0671]/;

/** A stretch of the text and its colour's turn (0 or 1), or -1 for what is not coloured (spaces, digits, Latin). */
export type Syllable = { s: string; turn: number };

export function syllables(text: string): Syllable[] {
  const out: Syllable[] = [];
  let turn = -1;
  let i = 0;
  while (i < text.length) {
    if (!LETTER.test(text[i])) {
      const last = out.at(-1);
      // A lone tatweel lengthens the letter before it.
      if (last && text[i] === TATWEEL && last.turn >= 0) last.s += text[i];
      else if (last && last.turn < 0) last.s += text[i];
      else out.push({ s: text[i], turn: -1 });
      if (text[i] !== TATWEEL) turn = -1;
      i++;
      continue;
    }
    let j = i + 1;
    while (j < text.length && (MARK.test(text[j]) || text[j] === TATWEEL)) j++;
    const cell = text.slice(i, j);
    const last = out.at(-1);
    if (turn >= 0 && last && last.turn >= 0 && !VOWEL.test(cell)) last.s += cell;
    else {
      turn = turn === 0 ? 1 : 0;
      out.push({ s: cell, turn });
    }
    i = j;
  }
  return out;
}

/** True when a stretch joins the letter after it, so a piece measured alone must keep its joined form. */
export function joinsNext(s: string): boolean {
  const base = [...s].filter((c) => !MARK.test(c)).at(-1);
  return Boolean(base && (base === TATWEEL || (LETTER.test(base) && !ENDS.test(base))));
}

/** True for text with Arabic vowel marks: the only text the two colours say something about. */
export const isVowelled = (text: string) => VOWEL.test(text);
