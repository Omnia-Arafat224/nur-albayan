import { describe, expect, it } from "vitest";

import { GROUPS, inGroup, ordered } from "./order";
import type { Person } from "./service";

const NOW = Date.parse("2026-12-31T10:00:00Z");
const person = (name: string, joinedAt: string, more: Partial<Person> = {}): Person => ({
  id: name,
  name,
  roleKey: "teacher",
  status: "active",
  classrooms: 0,
  students: 0,
  lastActive: null,
  joinedAt: `${joinedAt}T08:00:00.000Z`,
  ...more,
});
const people = [
  person("Amal", "2026-12-01", { lastActive: "2026-12-30", students: 4 }),
  person("Badr", "2026-12-29"),
  person("Dina", "2026-06-10", { lastActive: "2026-08-01", students: 4, status: "disabled" }),
  person("Hala", "2026-12-29", { roleKey: "parent" }),
];
const names = (list: Person[]) => list.map((p) => p.name).join(" ");

describe("the admin's people page", () => {
  it("puts people in each order, and equals by name", () => {
    expect(names(ordered(people, "newest"))).toBe("Badr Hala Amal Dina");
    expect(names(ordered(people, "oldest"))).toBe("Dina Amal Badr Hala");
    expect(names(ordered(people, "name"))).toBe("Amal Badr Dina Hala");
    expect(names(ordered(people, "active"))).toBe("Amal Dina Badr Hala");
    expect(names(ordered(people, "students"))).toBe("Amal Dina Badr Hala");
  });

  it("shows each group", () => {
    const shown = Object.fromEntries(GROUPS.map((g) => [g, names(people.filter((p) => inGroup(p, g, NOW)))]));
    expect(shown).toEqual({
      all: "Amal Badr Dina Hala",
      joined: "Badr Hala",
      active: "Amal",
      never: "Badr",
      off: "Dina",
    });
  });
});
