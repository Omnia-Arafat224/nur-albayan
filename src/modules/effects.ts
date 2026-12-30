/**
 * Which small effect a right answer gets (EffectsMap board). The meaning never changes: a jump and a rising chime say
 * "right", the cloud says "try again", confetti says "page finished". Only the decoration changes, with the unit's
 * lesson or with the card's picture.
 */
export type EffectKind =
  | "stars"
  | "balloons"
  | "shine"
  | "rings"
  | "rays"
  | "halo"
  | "gold"
  | "bubbles"
  | "petals"
  | "trail"
  | "sparks"
  | "streak"
  | "rain";

/** By the unit's position in the book (2 is unit 1): balloons stretch like the madd, everything doubles for tanween... */
const BY_UNIT: Record<number, EffectKind> = {
  2: "stars",
  3: "balloons",
  4: "shine",
  5: "rings",
  6: "rays",
  7: "halo",
  8: "gold",
};

/** By the card's picture, on the picture-word pages. */
const BY_PICTURE: Record<string, EffectKind> = {
  fish: "bubbles",
  butterfly: "petals",
  rose: "petals",
  airplane: "trail",
  rocket: "trail",
  loaf: "sparks",
  dates: "sparks",
  lemon: "sparks",
  bananas: "sparks",
  kaaba: "halo",
  "aqsa-mosque": "halo",
};

/** Holy places keep still: a soft light in place of a jump. */
const STILL = new Set(["kaaba", "aqsa-mosque"]);
export const keepsStill = (picture: string) => STILL.has(picture);

/** The third right answer in a row, then every tenth, gets the ring of stars. */
export const isStreak = (run: number) => run === 3 || (run > 0 && run % 10 === 0);

export function effectOf({ unit, picture, run }: { unit: number; picture?: string | null; run: number }): EffectKind {
  // The pages of Quran words stay calm: their own light at every answer, no ring.
  const own = (picture && BY_PICTURE[picture]) || BY_UNIT[unit] || "stars";
  if (own === "halo" || own === "gold") return own;
  return isStreak(run) ? "streak" : own;
}
