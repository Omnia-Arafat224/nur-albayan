import { describe, expect, it } from "vitest";

import { isVowelled, joinsNext, syllables } from "./syllables";

const cut = (s: string) => syllables(s).map((x) => [x.s, x.turn]);

describe("the syllables of written text", () => {
  it("gives each vowelled letter its turn, and starts each word again", () => {
    expect(cut("رَكَعَ وَ")).toEqual([
      ["رَ", 0],
      ["كَ", 1],
      ["عَ", 0],
      [" ", -1],
      ["وَ", 0],
    ]);
  });
  it("keeps a sukun and a long vowel with the letter before", () => {
    expect(cut("قَالَ")).toEqual([
      ["قَا", 0],
      ["لَ", 1],
    ]);
    expect(cut("مِنْ")).toEqual([["مِنْ", 0]]);
  });
  it("leaves other writing uncoloured and loses nothing", () => {
    expect(cut("ab 12")).toEqual([["ab 12", -1]]);
    const text = "اِقْرَأْ ١٢، ok بِسْمِ";
    expect(
      syllables(text)
        .map((x) => x.s)
        .join(""),
    ).toBe(text);
  });
  it("knows which pieces join the next letter", () => {
    expect(joinsNext("كَ")).toBe(true);
    expect(joinsNext("رَ")).toBe(false);
    expect(isVowelled("سَجَدَ")).toBe(true);
    expect(isVowelled("سجد")).toBe(false);
  });
});
