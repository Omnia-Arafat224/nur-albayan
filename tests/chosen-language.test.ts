import { expect, test } from "vitest";

import { inChosen } from "@/modules/i18n/chosen";

const KNOWN = ["ar", "en"];

test("an address in another language opens in the one picked", () => {
  expect(inChosen("/en/cards/12", "ar", KNOWN)).toBe("/ar/cards/12");
  expect(inChosen("/en", "ar", KNOWN)).toBe("/ar");
});

test("an address is left alone when nothing was picked, it is already right, or it names no language", () => {
  expect(inChosen("/en/cards", undefined, KNOWN)).toBeNull();
  expect(inChosen("/ar/cards", "ar", KNOWN)).toBeNull();
  expect(inChosen("/api/v1/me", "ar", KNOWN)).toBeNull();
  expect(inChosen("/en/cards", "//evil.example", KNOWN)).toBeNull();
  expect(inChosen("/", "ar", KNOWN)).toBeNull();
});
