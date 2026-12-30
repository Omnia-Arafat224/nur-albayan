import { describe, expect, it } from "vitest";

import day from "../../../seed/theme.book-light.json";
import night from "../../../seed/theme.book-night.json";
import book from "../../../public/nur-bayan/style.json";

import { AA_LARGE, AA_TEXT, contrast, readableOn } from "./contrast";

const dayTokens = new Map(day.tokens.map((t) => [t.key, t.value]));
/** The night look holds only the colours that differ. */
const looks = {
  light: dayTokens,
  night: new Map([...dayTokens, ...night.tokens.map((t) => [t.key, t.value] as const)]),
};

/** Words and what they are written on, everywhere on the site. */
const TEXT: [string, string][] = [
  ["color.ink", "color.page"],
  ["color.ink", "color.paper"],
  ["color.ink", "color.surface"],
  ["color.ink.muted", "color.page"],
  ["color.ink.muted", "color.surface"],
  ["color.red.text", "color.surface"],
  ["color.purple.deep", "color.surface"],
  ["color.highlight.ink", "color.highlight"],
];
/** Only headlines (24px and more) are written so. */
const LARGE: [string, string][] = [["color.red.text", "color.page"]];
const PILLS = [...dayTokens.keys()].filter((k) => /^color\.pill\..*\.fill$/.test(k));

describe("contrast (WCAG 2.2 AA)", () => {
  it("measures as the standard does", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21);
    expect(contrast("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
    expect(contrast("var(--x)", "#ffffff")).toBeNull();
  });

  for (const [look, tokens] of Object.entries(looks)) {
    it(`words read on their grounds in the ${look} look`, () => {
      const text = [...TEXT, ...PILLS.map((p) => ["color.ink", p] as [string, string])];
      const weak = (pairs: [string, string][], least: number) =>
        pairs
          .map(([a, b]) => ({ pair: `${a} on ${b}`, ratio: contrast(tokens.get(a)!, tokens.get(b)!) }))
          .filter((x) => x.ratio === null || x.ratio < least);
      expect(weak(text, AA_TEXT)).toEqual([]);
      expect(weak(LARGE, AA_LARGE)).toEqual([]);
    });
  }

  it("lightens every book colour until it reads on every pill at night", () => {
    const ink = looks.night.get("color.ink")!;
    const colours = Object.values((book as { colours: Record<string, string> }).colours);
    for (const pill of [...PILLS, "color.surface"])
      for (const c of colours) {
        const ground = looks.night.get(pill)!;
        expect(contrast(readableOn(c, ground, ink), ground), `${c} on ${pill}`).toBeGreaterThanOrEqual(AA_TEXT);
      }
  });

  it("leaves a colour that reads already as it is", () => {
    expect(readableOn("#1E1B1A", "#ffffff", "#000000")).toBe("#1E1B1A");
  });
});
