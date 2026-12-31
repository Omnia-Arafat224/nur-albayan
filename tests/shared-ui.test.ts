/**
 * Each piece of the interface that repeats across screens is drawn by one shared component, so a change to its look
 * is made in one place. This test fails when a screen draws such a piece by hand again: use the component named in
 * the message instead (or, for a genuinely different screen, add it to that rule's exceptions with a reason).
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

const root = join(process.cwd(), "src");
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(p) && !/\.test\.tsx?$/.test(p) ? [p] : [];
  });
const files = walk(root).map((p) => ({ path: relative(root, p).replaceAll("\\", "/"), text: readFileSync(p, "utf8") }));

const rules: { what: string; marker: string; owners: string[]; use: string }[] = [
  {
    what: "a page's title and intro",
    marker: 'className="nb-h1"',
    owners: [
      "components/book/parts.tsx",
      // Centred states with a large picture above the title, not a page head.
      "components/app/certificates.tsx",
      "components/screens/placement.tsx",
      "components/screens/letter-shapes.tsx",
      // The book page's own title, printed in the page.
      "components/screens/cards-lesson.tsx",
      "components/screens/homework-record.tsx",
    ],
    use: "PageHead from components/book/parts",
  },
  { what: "a figure tile", marker: 'className="nb-kpi"', owners: ["components/book/parts.tsx"], use: "Kpis" },
  { what: "a print button", marker: "window.print()", owners: ["components/book/parts.tsx"], use: "PrintButton" },
  {
    what: "the right/again pair",
    marker: 't("lesson.again")',
    // The lesson menu draws a picture of a card with its two buttons (hidden from screen readers), not buttons.
    owners: ["components/app/keys.tsx", "components/screens/cards-lesson.tsx"],
    use: "GradeButtons or ReadGrade",
  },
  {
    what: "a break game's end",
    marker: 't("break.again")',
    owners: ["components/screens/break-games.tsx"],
    use: "EndButtons",
  },
  { what: "a PIN box", marker: "replace(/\\D/g", owners: ["components/book/controls.tsx"], use: "PinInput" },
  { what: "the brand", marker: "nb-hd-logo", owners: ["components/app/header.tsx"], use: "Brand" },
  { what: "copying text", marker: "navigator.clipboard", owners: ["components/app/clipboard.ts"], use: "copyText" },
  {
    what: "signing out",
    marker: '"/api/v1/auth/session", { method: "DELETE" }',
    owners: ["components/app/account.tsx"],
    use: "signOut from components/app/account",
  },
  { what: "a panel's title row", marker: "nb-panel-head", owners: ["components/book/ui.tsx"], use: "Panel" },
  { what: "a setting row", marker: 'className="nb-set-row"', owners: ["components/book/ui.tsx"], use: "SettingRow" },
  { what: "a toggle chip", marker: '"nb-chip ', owners: ["components/book/ui.tsx"], use: "Chip" },
  { what: "page numbers under a list", marker: "nb-pages", owners: ["components/book/parts.tsx"], use: "Pagination and usePages" },
  { what: "an info note", marker: 'className="nb-info"', owners: ["components/book/ui.tsx"], use: "Note" },
  {
    what: "the practice band",
    marker: "nb-due-band",
    owners: ["components/screens/practice-parts.tsx"],
    use: "PracticeBand",
  },
  { what: "a link card", marker: "nb-link-card ", owners: ["components/book/ui.tsx"], use: "LinkCard" },
];

describe("shared interface pieces", () => {
  for (const r of rules)
    it(`${r.what} is drawn only by ${r.use}`, () => {
      const strays = files.filter((f) => f.text.includes(r.marker) && !r.owners.includes(f.path)).map((f) => f.path);
      expect(strays, `use ${r.use} instead`).toEqual([]);
    });
});
