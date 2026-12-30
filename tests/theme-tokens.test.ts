import { PGlite } from "@electric-sql/pglite";
import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { expect, it } from "vitest";

import type { Db } from "@/db/client";
import * as s from "@/db/schema";
import { loadSeed } from "@/db/seed/files";
import { runSeed } from "@/db/seed/run";
import { getTheme, tokenValues } from "@/modules/theme/service";

it("draws a colour the database does not have yet as shipped, and keeps the admin's own; the seed then adds it", async () => {
  const db = drizzle(new PGlite(), { schema: s }) as unknown as Db;
  await migrate(db as never, { migrationsFolder: "db/migrations" });
  await runSeed(db as never, loadSeed());
  const whole = await getTheme(db);
  // The database of the release before: without the newer colours, and with one the admin changed.
  await db.delete(s.designTokens).where(inArray(s.designTokens.key, ["color.page", "color.action.ink"]));
  await db.update(s.designTokens).set({ value: "#123456" }).where(eq(s.designTokens.key, "color.red"));
  const css = (await getTheme(db)).css;
  expect(css).toMatch(/--nb-color-page:\s*#FBF8F1/);
  expect(css).toMatch(/--nb-color-action-ink:/);
  expect(css).toMatch(/--nb-color-red:\s*#123456/);
  expect((await tokenValues(db)).get("color.page")).toBe("#FBF8F1");
  const names = (text: string) => new Set(text.match(/--nb-[\w-]+(?=:)/g));
  expect(names(css)).toEqual(names(whole.css));
  // Running the seed again adds what is missing and leaves the admin's colour alone.
  await runSeed(db as never, loadSeed());
  const rows = new Map((await db.select().from(s.designTokens)).map((r) => [r.key, r.value]));
  expect(rows.has("color.page")).toBe(true);
  expect(rows.get("color.red")).toBe("#123456");
}, 60_000);
