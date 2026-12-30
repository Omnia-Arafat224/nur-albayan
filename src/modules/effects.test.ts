import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { WORD_PICTURES } from "./content/word-pictures";
import { effectOf, isStreak, keepsStill } from "./effects";

const pages = join(process.cwd(), "seed/content/pages");
const pictures = new Set(
  ["003.json", "004.json", "005.json"].flatMap((f) =>
    (
      JSON.parse(readFileSync(join(pages, f), "utf8")) as { sections: { items: { image?: string }[] }[] }
    ).sections.flatMap((s) => s.items.flatMap((i) => (i.image ? [i.image] : []))),
  ),
);

describe("the small effect of an answer", () => {
  it("follows the unit, or the card's picture", () => {
    expect(effectOf({ unit: 2, run: 1 })).toBe("stars");
    expect(effectOf({ unit: 3, run: 2 })).toBe("balloons");
    expect(effectOf({ unit: 2, picture: "fish", run: 1 })).toBe("bubbles");
    expect(effectOf({ unit: 2, picture: "camel", run: 1 })).toBe("stars");
  });

  it("gives three in a row its ring of stars, but keeps the pages of Quran words calm", () => {
    expect([1, 2, 3, 4, 6, 10, 20].filter(isStreak)).toEqual([3, 10, 20]);
    expect(effectOf({ unit: 5, run: 3 })).toBe("streak");
    expect(effectOf({ unit: 7, run: 3 })).toBe("halo");
    expect(effectOf({ unit: 8, run: 10 })).toBe("gold");
    expect(effectOf({ unit: 2, picture: "kaaba", run: 3 })).toBe("halo");
    expect(keepsStill("kaaba") && keepsStill("aqsa-mosque")).toBe(true);
  });

  it("has a clay picture with its three faces for every picture word of pages 3 to 5", () => {
    expect([...WORD_PICTURES].sort()).toEqual([...pictures].sort());
    expect(readdirSync(join(process.cwd(), "public/clay/words")).length).toBe(pictures.size);
    for (const p of pictures) {
      const file = join(process.cwd(), "public/clay/words", `${p}.svg`);
      expect(existsSync(file), p).toBe(true);
      expect(readFileSync(file, "utf8")).toContain('<g id="ok"/><g id="bad"/>');
    }
  });
});
