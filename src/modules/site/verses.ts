import fonts from "../../../seed/fonts.json";
import data from "../../../seed/verses.json";

/** The verses at the top of the front page (seed/verses.json): their words stay Arabic, the reference is translated. */
export type Verse = { text: string; ref: Record<string, string>; tone: string };
export const VERSES: Verse[] = data;

const face = fonts.find((f) => f.family === "Amiri Quran");
/** The Quran face the verses are set in, one of those listed in seed/fonts.json; only this page loads it. */
export const VERSE_FONT = { family: face?.family ?? "serif", url: face && "cssUrl" in face ? face.cssUrl : undefined };

/** The animals that greet a visitor, one picked for each visit. */
export const GREETERS = ["giraffe", "camel", "fish", "butterfly", "dove", "sheep"] as const;

/** A place in a list, picked anew for each visit (on the server, so the page arrives with it). */
export const anyOf = (list: { length: number }) => Math.floor(Math.random() * list.length);
