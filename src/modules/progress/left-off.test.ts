import { describe, expect, it } from "vitest";

import { currentPage } from "@/components/screens/journey";
import type { LessonListItem } from "@/modules/content/service";

import { type Draft, leftOff, type LocalProfile, withDraft } from "./local";

const at = (day: number) => new Date(2026, 11, day);
const draft = (day: number, i: number): Draft => ({
  deck: ["a", "b", "c", "d"].map((id) => ({ id, type: "normal" })),
  i,
  reads: [],
  at: at(day).toISOString(),
});
const reader = { drafts: {}, log: [], records: {} } as unknown as LocalProfile;
const lessons = [1, 2, 3, 40, 41].map((bookPage) => ({ bookPage }) as LessonListItem);
const done = (day: number, page: number) => ({ at: at(day).toISOString(), page, points: 1, right: 1, wrong: 0 });

describe("where a reader left off", () => {
  it("is the card of the newest half-read page, even when no page was ever finished", () => {
    let p = withDraft(reader, 3, draft(1, 1), at(1));
    p = withDraft(p, 40, draft(2, 2), at(2));
    expect(leftOff(p)).toEqual({ page: 40, card: 3 });
    expect(currentPage(lessons, p)?.bookPage).toBe(40);
  });

  it("gives way to the pages finished since, and is gone once the page is done", () => {
    const p = withDraft(reader, 3, draft(1, 1), at(1));
    const since = { ...p, log: [done(2, 40)], records: { "40": { completedCount: 1 } } } as unknown as LocalProfile;
    expect(leftOff(since)).toBeNull();
    expect(currentPage(lessons, since)?.bookPage).toBe(41);
    expect(leftOff(withDraft(p, 3, null, at(2)))).toBeNull();
    expect(leftOff(null)).toBeNull();
    expect(currentPage(lessons, reader)?.bookPage).toBe(1);
  });
});
