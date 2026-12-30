import "server-only";

import learn from "../../../seed/learn.json";

/** The open pages about the lessons (seed/learn.json), written in Arabic and English; another language reads the Arabic. */
type Said = { name: string; title: string; text: string; intro: string };
export type LearnUnit = Said & { slug: string; stage: number; pic: string };

const code = (locale: string) => (locale === "en" ? "en" : "ar");

export const learnUnits = (locale: string): LearnUnit[] =>
  learn.units.map((u) => ({ slug: u.slug, stage: u.stage, pic: u.pic, ...u[code(locale)] }));

export const learnIndex = (locale: string) => learn.index[code(locale)];

export const learnQuestions = (locale: string) =>
  learn.questions.map((x) => ({ q: x.q[code(locale)], a: x.a[code(locale)] }));

/** The addresses of these pages after the language. */
export const learnPaths = () => ["/learn", ...learn.units.map((u) => `/learn/${u.slug}`)];

/**
 * A title of the book as a search shows it and a person types it: without its number in the unit, the vowel marks,
 * the stretched joins, and a sign shown between brackets.
 */
export const plainTitle = (title: string) =>
  title
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/\(\s*\)/g, "")
    .replace(/^\s*[\d\u0660-\u0669]+[.\s-]+/, "")
    .replace(/\s+/g, " ")
    .trim();
