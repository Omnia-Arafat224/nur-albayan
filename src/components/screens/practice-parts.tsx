"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";

import { useT } from "@/components/app/app-data";
import Link from "@/components/app/link";
import { Clay, type ClayName } from "@/components/book/clay";
import { pillVars } from "@/components/book/word";
import { WORDS_PER_ASK } from "@/lib/rate-limit";
import type { Word } from "@/modules/content/service";
import { active, dueWords, openMistakes } from "@/modules/progress/local";
import { useDevice } from "@/modules/progress/store";

export type WordsPart = "due" | "practice" | "learned";

const PARTS: { part: WordsPart; key: string; pic: ClayName; pal: string }[] = [
  { part: "due", key: "Due", pic: "dates", pal: "yellow" },
  { part: "practice", key: "Box", pic: "letter", pal: "pink" },
  { part: "learned", key: "Words", pic: "pencil", pal: "mint" },
];

/** The pieces the three parts of «تمريني» share: the coloured band on top, and the words drawn as the book draws them. */

/**
 * The band that opens each part, as on the Review board: the giraffe, what waits here, and one button (`children`).
 * Its tone is the part's own: gold for the day's review, red for the practice box, green for the words learned.
 */
export function PracticeBand({
  tone,
  title,
  lead,
  children,
}: {
  tone: "gold" | "red" | "green";
  title: string;
  lead: string;
  children?: ReactNode;
}) {
  return (
    <section className="nb-due-band nb-anim-rise" data-tone={tone} aria-labelledby="nb-due-title">
      <Clay name="giraffe" className="nb-due-giraffe" width={96} height={110} />
      <div className="nb-due-text">
        <h2 className="nb-due-title nb-m0" id="nb-due-title">
          {title}
        </h2>
        <p className="nb-m0">{lead}</p>
      </div>
      {children}
    </section>
  );
}

/** The three parts of the practice as cards, each with its count; `current` is the part on screen, if any; `of` when
 * a teacher or a parent reads them: they are the reader's words, not "mine". */
export function PracticeLinks({
  current,
  label,
  of = false,
}: {
  current?: WordsPart;
  label: string;
  of?: boolean;
}) {
  const t = useT();
  const me = active(useDevice());
  const count = {
    due: me ? dueWords(me).length : 0,
    practice: me ? openMistakes(me).length : 0,
    learned: Object.keys(me?.album ?? {}).length,
  };
  return (
    <nav className="nb-practice-tabs nb-anim-rise" aria-label={label}>
      {PARTS.map((p) => (
        <Link
          key={p.part}
          href={t.href(p.part === "due" ? "/words" : `/words?part=${p.part}`)}
          className="nb-practice-tab nb-tr-press"
          aria-current={p.part === current ? "page" : undefined}
          scroll={current ? false : undefined}
          style={pillVars(p.pal)}
        >
          <span className="nb-practice-tab-pic" aria-hidden="true">
            <Clay name={p.pic} width={44} />
          </span>
          <span className="nb-practice-tab-text">
            <b>{t(of && p.part === "learned" ? "words.tabWordsOf" : `words.tab${p.key}`)}</b>
            <span>{t(of && p.part === "learned" ? "words.tabWordsOfHint" : `words.tab${p.key}Hint`)}</span>
          </span>
          <span className="nb-practice-tab-n" data-part={p.part}>{t.num(count[p.part])}</span>
        </Link>
      ))}
    </nav>
  );
}

/** The album keeps only item ids: this asks the server for their words, each once, a few at a time. */
export function useAlbumWords(ids: string[]) {
  const [words, setWords] = useState<Map<string, Word>>(new Map());
  const ask = ids.filter((id) => !words.has(id)).join(",");
  useEffect(() => {
    if (!ask) return;
    let live = true;
    // The server gives at most WORDS_PER_ASK words a request, so a big album is asked for in parts.
    const all = ask.split(",");
    (async () => {
      for (let i = 0; i < all.length && live; i += WORDS_PER_ASK) {
        const r = await fetch("/api/v1/words", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ ids: all.slice(i, i + WORDS_PER_ASK) }),
        });
        if (!r.ok) return;
        const d = (await r.json()) as { words: Word[] };
        if (live) setWords((was) => new Map([...was, ...d.words.map((w) => [w.id, w] as const)]));
      }
    })().catch(() => {});
    return () => {
      live = false;
    };
  }, [ask]);
  return words;
}
