import type { Person } from "./service";

/** The orders and the groups of the admin's people page, as they are listed there. */
export const ORDERS = ["newest", "oldest", "name", "active", "students"] as const;
export const GROUPS = ["all", "joined", "active", "never", "off"] as const;
export type Order = (typeof ORDERS)[number];
export type Group = (typeof GROUPS)[number];

/** Days that count as lately: joined, and seen on the site. */
export const JOINED_DAYS = 7;
export const ACTIVE_DAYS = 30;

const since = (now: number, days: number) => new Date(now - days * 86_400_000).toISOString();

export function inGroup(p: Person, group: Group, now: number) {
  if (group === "joined") return p.joinedAt >= since(now, JOINED_DAYS);
  if (group === "active") return p.lastActive !== null && p.lastActive >= since(now, ACTIVE_DAYS).slice(0, 10);
  // The site counts days for teachers only, so only a teacher can be said never to have come.
  if (group === "never") return p.roleKey === "teacher" && p.lastActive === null;
  if (group === "off") return p.status !== "active";
  return true;
}

/** The people in one order; those who are equal in it stay by name, as the server lists them. */
export function ordered(people: Person[], order: Order) {
  const by: Record<Order, (a: Person, b: Person) => number> = {
    newest: (a, b) => b.joinedAt.localeCompare(a.joinedAt),
    oldest: (a, b) => a.joinedAt.localeCompare(b.joinedAt),
    name: () => 0,
    active: (a, b) => (b.lastActive ?? "").localeCompare(a.lastActive ?? ""),
    students: (a, b) => b.students - a.students,
  };
  return [...people].sort(by[order]);
}
