import data from "../../seed/people-avatars.json";

import { characterImage } from "./characters";

/**
 * The person avatars: children for learners, who wear the reading friends' faces (`childPictures`: avatar key to
 * character key), parents and teachers for the grown-ups' accounts (public/avatars). Picked instead of a photo, which the site never stores.
 */
export const PEOPLE_AVATARS = data as {
  children: string[];
  parents: string[];
  teachers: string[];
  childPictures: Record<string, string>;
};

/** The avatars a grown-up's account can pick: teachers first, then parents. */
export const ADULT_AVATARS = [
  ...PEOPLE_AVATARS.teachers,
  ...PEOPLE_AVATARS.parents,
];

export const isAdultAvatar = (key: unknown): key is string =>
  typeof key === "string" && ADULT_AVATARS.includes(key);

export const avatarImage = (key: string) => {
  const child = PEOPLE_AVATARS.childPictures[key];
  return child ? characterImage(child) : `/avatars/${key}.webp`;
};
