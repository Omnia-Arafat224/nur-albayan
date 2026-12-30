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
