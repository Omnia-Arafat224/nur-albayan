import book from "../../../seed/try-game.json";

/** The colours of the open book (seed/try-game.json), for its drawings; its style sheets read them as `--try-*`. */
export const PAINT = book.paint;

/** A colour with some of the page showing through it. */
export const fade = (colour: string, alpha: number) =>
  colour +
  Math.round(Math.min(1, Math.max(0, alpha)) * 255)
    .toString(16)
    .padStart(2, "0");

export const PAINT_VARS = Object.fromEntries(
  Object.entries(PAINT).map(([name, value]) => [`--try-${name.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase())}`, value]),
) as React.CSSProperties;
