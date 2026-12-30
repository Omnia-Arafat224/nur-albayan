import { afterEach, describe, expect, it, vi } from "vitest";

import { seasonBoot, seasonDays, seasonOf } from "./season";

const day = (d: string) => new Date(`${d}T00:00:00Z`);

describe("the seasons", () => {
  it("follow the Hijri calendar", () => {
    expect(seasonOf(day("2027-02-07"))).toBeNull();
    expect(seasonOf(day("2027-02-08"))).toBe("ramadan");
    expect(seasonOf(day("2027-03-09"))).toBe("fitr");
    expect(seasonOf(day("2027-03-12"))).toBeNull();
    expect(seasonOf(day("2027-05-16"))).toBe("adha");
    expect(seasonOf(day("2027-05-20"))).toBeNull();
  });

  it("come as stretches of days, moved by the new moon's setting, without those switched off", () => {
    const all = seasonDays(day("2027-01-01"), {});
    expect(all.slice(0, 3)).toEqual([
      { season: "ramadan", from: "2027-02-08", to: "2027-03-08" },
      { season: "fitr", from: "2027-03-09", to: "2027-03-11" },
      { season: "adha", from: "2027-05-16", to: "2027-05-19" },
    ]);
    const later = seasonDays(day("2027-01-01"), { "season.shift": 1, "season.ramadan": false });
    expect(later[0]).toEqual({ season: "fitr", from: "2027-03-10", to: "2027-03-12" });
  });
});

describe("the script before the first paint", () => {
  afterEach(() => vi.useRealTimers());
  const run = (at: string, search = "") => {
    vi.useFakeTimers({ now: new Date(`${at}T12:00:00`) });
    const doc = { documentElement: { dataset: {} as Record<string, string> } };
    new Function("document", "location", seasonBoot(seasonDays(day("2027-01-01"), {})))(doc, { search });
    return doc.documentElement.dataset.season;
  };

  it("marks today's season, or the one asked for in the address", () => {
    expect(run("2027-02-20")).toBe("ramadan");
    expect(run("2027-01-02")).toBeUndefined();
    expect(run("2027-01-02", "?season=adha")).toBe("adha");
    expect(run("2027-01-02", "?season=other")).toBeUndefined();
  });
});
