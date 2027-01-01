import { describe, expect, it } from "vitest";

import { searchIn } from "./same-page";

describe("the same page in another language", () => {
  it("keeps the page waiting after sign-in, in the new language", () => {
    const q = new URLSearchParams(searchIn("?next=%2Far%2Fcards%2F12%3Fview%3Dcard&as=teacher", "ar", "en"));
    expect(q.get("next")).toBe("/en/cards/12?view=card");
    expect(q.get("as")).toBe("teacher");
  });
  it("leaves any other question-mark part alone", () => {
    expect(searchIn("?part=edit", "ar", "en")).toBe("?part=edit");
    expect(searchIn("?next=%2Farabic", "ar", "en")).toBe("?next=%2Farabic");
    expect(searchIn("", "ar", "en")).toBe("");
  });
});
