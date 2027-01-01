/**
 * The question-mark part of a page's address for the same page in another language. An address waiting in `next` (the
 * page to go on to after signing in) changes its language too; everything else stays as it is.
 */
export function searchIn(search: string, from: string, to: string) {
  if (!search) return "";
  const q = new URLSearchParams(search);
  const next = q.get("next");
  if (!next || !(next === `/${from}` || next.startsWith(`/${from}/`) || next.startsWith(`/${from}?`))) return search;
  q.set("next", `/${to}${next.slice(from.length + 1)}`);
  return `?${q}`;
}
