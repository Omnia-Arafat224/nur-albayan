/** The cookie holding the language someone picked with the language button; a page merely visited never sets it. */
export const CHOSEN_COOKIE = "nb-lang";

/**
 * Where an opened address belongs once a language was picked: the same page in that language, or null when it is
 * already there (or names no language). So an old bookmark or a shared link never turns the site back.
 */
export function inChosen(path: string, chosen: string | undefined, known: readonly string[]) {
  if (!chosen || !known.includes(chosen)) return null;
  const at = /^\/([^/]+)(\/.*)?$/.exec(path);
  if (!at || at[1] === chosen || !known.includes(at[1])) return null;
  return `/${chosen}${at[2] ?? ""}`;
}
