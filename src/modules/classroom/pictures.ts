/** The clay pictures a class can wear (public/clay), in the order the teacher picks from. */
export const CLASS_PICTURES = ["camel", "fish", "butterfly", "dove", "sheep"] as const;
export type ClassPicture = (typeof CLASS_PICTURES)[number];

/** A class's picture: the one picked, or (a class made before pictures) always the same one for the same class. */
export function classPicture(id: string, picked?: string | null): ClassPicture {
  const known = CLASS_PICTURES.find((p) => p === picked);
  if (known) return known;
  let n = 0;
  for (const c of id) n = (n * 31 + c.charCodeAt(0)) % 9973;
  return CLASS_PICTURES[n % CLASS_PICTURES.length];
}
