import { describe, expect, it, vi } from "vitest";

import book from "../../../seed/content/book.json";

vi.mock("server-only", () => ({}));

const { learnPaths, learnQuestions, learnUnits, plainTitle } = await import("./learn");

describe("the open pages about the lessons", () => {
  it("has one page for each stage of the book after its introduction", () => {
    const stages = book.stages.map((s) => s.position).filter((p) => p > 0);
    expect(learnUnits("ar").map((u) => u.stage)).toEqual(stages);
    expect(new Set(learnPaths()).size).toBe(stages.length + 1);
  });

  it("is written in both languages, with descriptions a search shows whole", () => {
    for (const locale of ["ar", "en"]) {
      for (const u of learnUnits(locale)) {
        expect(u.name && u.title && u.intro, u.slug).toBeTruthy();
        expect(u.text.length, `${locale} ${u.slug}`).toBeLessThan(230);
      }
      expect(learnQuestions(locale).every((x) => x.q && x.a)).toBe(true);
    }
  });

  it("writes the book's titles as people type them", () => {
    const [fatha] = book.topics.filter((t) => t.slug === "fatha");
    expect(plainTitle(fatha.i18n.en.title)).toBe("Letters with fatha");
    for (const t of book.topics) expect(plainTitle(t.i18n.ar.title), t.slug).toMatch(/^[^\d\u0660-\u0669\p{M}\u0640]+$/u);
  });
});
