"use client";

import { usePathname } from "next/navigation";

import { useApp, useT } from "@/components/app/app-data";
import { Clay } from "@/components/book/clay";

import { useStaffReaderName, useStaffViewer } from "./reader-chip";

/** What the teacher does on each of the student's screens, by the screen's place in the site. */
const NOTES: [RegExp, string][] = [
  [/^\/games\/?$/, "teach.note.games"],
  [/^\/words\/?$/, "teach.note.words"],
  [/^\/badges\/?$/, "teach.note.badges"],
];

/**
 * The line under the header while a teacher reads with a student (TPage, TGames, TWords and TBadges boards): whose
 * screen this is and what counts for them. The lesson's page gives its own (`note`), under its bar.
 * With nobody picked it says that the reading will not be saved.
 */
export function TeachingNote({ note }: { note?: string }) {
  const { locale } = useApp();
  const t = useT();
  const path = usePathname().replace(new RegExp(`^/${locale.code}`), "");
  const name = useStaffReaderName();
  const staff = useStaffViewer();
  const key = note ?? NOTES.find(([at]) => at.test(path))?.[1];
  // The words and the badges ask for a student themselves (NeedsReader).
  const nobody = staff && !name && (note || key === "teach.note.games");
  if (!key || (!name && !nobody)) return null;
  return (
    <div className="nb-teach-note nb-no-print" role="note">
      <p>
        <Clay name="teacher" width={36} />
        <span>{name ? t(key, { name }) : t("teach.note.nobody")}</span>
      </p>
    </div>
  );
}
