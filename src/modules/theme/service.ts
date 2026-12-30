import { and, eq } from "drizzle-orm";

import motionSeed from "../../../seed/motion.json";
import iconSeed from "../../../seed/icons.json";
import themeSeed from "../../../seed/theme.book-light.json";
import nightSeed from "../../../seed/theme.book-night.json";
import type { Db } from "@/db/client";
import { designTokens, fonts, semanticRoles, themes } from "@/db/schema";

import { compileThemeCss } from "./css";
import { iconSet } from "./icons";
import { compileMotionCss, motionSet } from "./motion";

export const icons = iconSet.parse(iconSeed);
export const motion = motionSet.parse(motionSeed);

/** bookFonts: the families that draw book and Qur'anic words, which must load before those words show. */
export type Theme = { css: string; fontUrls: string[]; bookFonts: string[] };

/**
 * The database's tokens over the shipped ones. A release can use a token its database does not have yet (the seed was
 * not run before publishing): it takes the shipped value, so no colour is ever left empty. What an admin set wins.
 */
export function withShipped<T extends { key: string; value: string }>(
  rows: T[],
  shipped: { key: string; value: string }[],
): { key: string; value: string }[] {
  const have = new Set(rows.map((r) => r.key));
  return [...rows, ...shipped.filter((t) => !have.has(t.key))];
}

/** The default theme as one stylesheet (tokens, fonts, teaching roles, motion) plus the font stylesheets to load. */
export async function getTheme(db: Db): Promise<Theme> {
  const [theme] = await db.select().from(themes).where(eq(themes.isDefault, true));
  if (!theme) throw new Error("No default theme: run the seed");
  const tokens = withShipped(
    await db.select().from(designTokens).where(eq(designTokens.themeId, theme.id)),
    themeSeed.tokens,
  );
  const fontRows = await db
    .select()
    .from(fonts)
    .where(and(eq(fonts.isDefault, true)));
  const roles = await db.select().from(semanticRoles);
  const [night] = await db
    .select()
    .from(themes)
    .where(and(eq(themes.mode, "dark"), eq(themes.isDefault, false)));
  const nightTokens = night
    ? withShipped(await db.select().from(designTokens).where(eq(designTokens.themeId, night.id)), nightSeed.tokens)
    : [];
  const css = [
    compileThemeCss(tokens, fontRows, roles),
    // Night colours when the learner picks them; day colours otherwise.
    ...(nightTokens.length
      ? [
          compileThemeCss(nightTokens, [], [], ':root[data-theme="dark"]'),
          ':root[data-theme="dark"]{color-scheme:dark}',
          // A worksheet and a certificate are paper to print: they keep the day colours at night, so their words stay legible.
          compileThemeCss(tokens, [], roles, ':root[data-theme="dark"] :is(.nb-sheet[data-kind],.nb-cert)'),
          ":is(.nb-sheet[data-kind],.nb-cert){color-scheme:light;color:var(--nb-color-ink)}",
        ]
      : []),
    compileMotionCss(motion),
  ].join("\n");
  const fontUrls = [...new Set(fontRows.map((f) => f.cssUrl).filter((u): u is string => !!u))];
  const bookFonts = [...new Set(fontRows.filter((f) => f.role === "naskh" || f.role === "quran").map((f) => f.family))];
  return { css, fontUrls, bookFonts };
}

/** The default theme's token values by key, for places that cannot read the theme's CSS (icons, the manifest). */
export async function tokenValues(db: Db): Promise<Map<string, string>> {
  const [theme] = await db.select().from(themes).where(eq(themes.isDefault, true));
  if (!theme) return new Map();
  const rows = await db.select().from(designTokens).where(eq(designTokens.themeId, theme.id));
  return new Map(withShipped(rows, themeSeed.tokens).map((r) => [r.key, r.value]));
}

/** The default theme's colours as shipped, for when the database cannot be asked. */
export const seededTokens = () => new Map(themeSeed.tokens.map((t) => [t.key, t.value]));
