import data from "../../seed/people-avatars.json";

/**
 * The person avatars (public/avatars, drawn by scripts/clay-avatars.mjs): children for learners, parents and teachers
 * for the grown-ups' accounts. Picked instead of a photo, which the site never stores.
 */
export const PEOPLE_AVATARS = data as {
  children: string[];
  parents: string[];
  teachers: string[];
};

/** The avatars a grown-up's account can pick: teachers first, then parents. */
export const ADULT_AVATARS = [
  ...PEOPLE_AVATARS.teachers,
  ...PEOPLE_AVATARS.parents,
];

export const isAdultAvatar = (key: unknown): key is string =>
  typeof key === "string" && ADULT_AVATARS.includes(key);

export const avatarImage = (key: string) => `/avatars/${key}.svg`;
