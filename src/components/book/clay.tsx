/** The clay pictures drawn for the site (public/clay). Decoration only: the text beside it says what it means. */
export type ClayName =
  | "giraffe"
  | "teacher"
  | "pencil"
  | "candle"
  | "letter"
  | "house"
  | "butterfly"
  | "camel"
  | "fish"
  | "dove"
  | "sheep"
  | "star"
  | "laurel"
  | "rosette"
  | "corner"
  | "who-student"
  | "who-teacher"
  | "who-parents"
  | "rocket"
  | "dates"
  | "look-light"
  | "look-dark";

export function Clay({
  name,
  width = 48,
  height = width,
  className,
}: {
  name: ClayName;
  width?: number;
  height?: number;
  className?: string;
}) {
  // eslint-disable-next-line @next/next/no-img-element -- a small local SVG
  return <img className={className} src={`/clay/${name}.svg`} alt="" width={width} height={height} />;
}

export type PictureMood = "wait" | "ok" | "bad";

/**
 * The clay picture of a picture word (public/clay/words, made by scripts/clay-words.mjs). One file holds its faces, the
 * address's last part picks one: waiting, smiling after a right answer, worried after a miss. Decoration only.
 */
export function WordPicture({
  name,
  mood = "wait",
  width = 230,
}: {
  name: string;
  mood?: PictureMood;
  width?: number;
}) {
  const face = mood === "wait" ? "" : `#${mood}`;
  // eslint-disable-next-line @next/next/no-img-element -- a small local SVG
  return <img src={`/clay/words/${name}.svg${face}`} alt="" width={width} height={width} />;
}
