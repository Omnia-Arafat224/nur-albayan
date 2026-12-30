import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { loadSeed } from "@/db/seed/files";

import { avatarImage, PEOPLE_AVATARS } from "./avatars";
import { characterImage, CHARACTERS, characterOf, DEFAULT_CHARACTER } from "./characters";

const seed = loadSeed();
const MOMENTS = ["streak", "page", "level", "next"];

describe("reading friends", () => {
  it("has a small WebP picture for each friend and each person avatar", () => {
    const { children, parents, teachers } = PEOPLE_AVATARS;
    const pictures = [
      ...CHARACTERS.map((c) => characterImage(c.key)),
      ...[...children, ...parents, ...teachers].map(avatarImage),
    ];
    for (const path of pictures) {
      const file = join(process.cwd(), "public", path);
      expect(existsSync(file), path).toBe(true);
      const bytes = readFileSync(file);
      expect(bytes.toString("latin1", 8, 12), path).toBe("WEBP");
      expect(bytes.length, path).toBeLessThan(40_000);
    }
  });

  it("falls back to the default friend for an unknown pick", () => {
    expect(characterOf("nobody").key).toBe(DEFAULT_CHARACTER);
    expect(characterOf(undefined).key).toBe(DEFAULT_CHARACTER);
  });

  it("has a name, a close label and lines for every moment, in every locale and both genders", () => {
    for (const l of seed.locales.map((x) => x.code)) {
      const app = seed.uiMessages[l].app;
      const missing = [
        ...CHARACTERS.map((c) => `companion.name.${c.key}`),
        ...["f", "m"].flatMap((g) => [`companion.${g}.close`, ...MOMENTS.map((m) => `companion.${g}.${m}.1`)]),
      ].filter((k) => !app[k]);
      expect(missing, l).toEqual([]);
    }
  });
});
